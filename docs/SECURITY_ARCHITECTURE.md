# Security architecture

Status: implemented integration boundary; remote provider configuration and verification remain blocked. Stable pre-backend rollback: `316ad99`.

## Decision

Use one Supabase project per environment for PostgreSQL, Auth and private Storage, deployed behind the existing Next.js 16 App Router application on Vercel. This is the smallest coherent architecture: one identity source, transactional PostgreSQL, database-enforced RLS and storage access tied to the same identity. `@supabase/ssr` supplies PKCE and cookie session refresh. No competing auth/database provider is installed. PostgreSQL also implements shared rate-limit counters initially; a dedicated limiter is deferred until measured load requires it.

```mermaid
flowchart LR
  Visitor["Public visitor"] --> Public["Static public pages"]
  User["Authenticated user"] --> Vercel["Next.js on Vercel"]
  Vercel -->|"SSR cookie / publishable key"| Auth["Supabase Auth"]
  Vercel --> DAL["Server-only authorization and DTO layer"]
  DAL -->|"User-scoped JWT"| PG["PostgreSQL with default-deny RLS"]
  DAL -->|"Short-lived access"| Storage["Private evidence bucket"]
  PG --> Audit["Append-only audit and status events"]
  Local["Versioned browser records"] -->|"backup + explicit migration batch"| DAL
  Operator["Restricted operator"] -->|"provider console; never browser bundle"| Recovery["Backups / restore / secret rotation"]
```

## Trust boundaries

1. The browser and every submitted identifier, role, organization, status and filename are untrusted.
2. Vercel server functions verify sessions but are not the final tenant boundary.
3. Supabase Auth is the identity authority; user-editable metadata is not authorization input.
4. PostgreSQL memberships and assignments are the authority for role and scope. RLS remains active for normal server requests.
5. The service-role key bypasses RLS and is restricted to narrowly reviewed operator/background paths; it must never be bundled or used for ordinary sessions.
6. Storage objects are private and authorized through database relationships. Signed URLs are short-lived capabilities and must not be logged.
7. Browser localStorage remains a recoverable preview source, not authenticated production truth.

## Sensitive-data inventory

| Data | Sensitivity | Location | Minimum handling |
| --- | --- | --- | --- |
| Email/session | identity secret/identifier | Supabase Auth, HttpOnly-compatible SSR cookies | never log tokens/cookies; rotate refresh sessions |
| Profile and membership | personal/authorization | PostgreSQL | tenant scope, minimal DTOs, access audit |
| Work descriptions, sites, learning notes | personal/employment record | PostgreSQL/local preview | no analytics or server log content |
| Reviews and status history | material record | PostgreSQL | exact revision, authenticated actor, append-only guards |
| Evidence objects | potentially sensitive files | private Storage | allowlist, size/hash metadata, forced safe download, separate backup |
| Audit metadata | security record | PostgreSQL | safe fields only; ordinary users cannot mutate |
| Provider secrets | critical secret | Vercel encrypted environment | production-only scope, rotation, never `NEXT_PUBLIC_` |

## Roles and permission matrix

| Capability | Apprentice | Supervisor | Coordinator | Organization admin |
| --- | :---: | :---: | :---: | :---: |
| Read own apprenticeship/entries | Yes | Assigned only | Organization | Organization |
| Create/edit own draft/returned revision | Yes | No | No | No |
| Submit own current revision | Yes | No | No | No |
| Review exact submitted revision | No | Assigned only | No | No |
| Rewrite apprentice content | No | No | No | No |
| Manage supervisor assignments | No | No | Yes | Yes |
| Manage frameworks | No | No | Yes | Yes |
| Organization reports | No | No | Yes | Yes |
| Manage memberships/roles | No | No | No | Yes, same organization only |
| Create platform administrator | No | No | No | No |

No platform-administrator application role is added. Provider-console administration remains an operational responsibility and every future privileged action needs a server-only path and audit event.

## Database and authorization model

- Every organization-owned row carries `organization_id`; composite foreign keys prevent cross-organization references.
- Exposed tables enable and force RLS. Policies explicitly target `authenticated`; absence of a policy means deny.
- Membership status and supervisor assignmentsâ€”not JWT user metadataâ€”grant scope.
- Server code calls `getClaims()` and resolves active membership before returning minimal data. Route protection is defense-in-depth only.
- Entry revisions, status events, review decisions and audit events reject update/delete. This is a tested append-only control, not a claim of legal immutability.
- Review RPC locks the entry and assignment, verifies active membership/assignment, requires `submitted`, and compares `expected_revision` before one transaction writes decision, status and audit history.

## Storage model

- Bucket `evidence` is private with 10 MiB default maximum and JPEG, PNG, WebP and PDF allowlist.
- Object keys are generated as `{organization UUID}/{apprenticeship UUID}/{entry UUID}/{random UUID}-{normalized filename}`. RLS validates the linked draft/returned entry.
- Database metadata binds objects to entry revision, uploader, byte size, MIME and SHA-256. Client `Content-Type` alone is insufficient; server-side magic-byte validation remains required before enabling uploads.
- HTML, SVG, scripts, executables, archives, double-extension tricks and invalid paths are rejected at the application boundary. Unsupported files download as attachments; malware scanning is not configured and remains a launch blocker for broad file support.
- Orphan cleanup and evidence-object backup are background-job boundaries, not claimed active services.

## Local migration strategy

The local envelope and backup remain unchanged. The migration planner validates supported data, maps any approved local record back to `submitted`, counts legacy acknowledgements and marks them for authenticated re-verification. A user must sign in, select a target organization/apprenticeship, download a backup, and approve a stable batch. `migration_batches` enforces both batch UUID and source-hash idempotency. Production import must be transactional, reconcile counts, report conflicts and never delete local data automatically. Remote execution is blocked until a non-production Supabase project exists.

## Backups and failures

Database point-in-time/managed backups and Storage object replication/export are separate. Restoration must be tested in non-production before launch. See `BACKUP_AND_RECOVERY.md` and `RESTORE_RUNBOOK.md`.

Failure behavior is fail-closed for server data: missing provider configuration returns unavailable, expired sessions require sign-in, RLS denies unknown scope, revision races return conflict, and incomplete uploads leave no trusted evidence metadata. Local preview records remain usable and exportable.

## Scaling assumptions and query design

Initial target: thousands of organizations, tens of thousands of users, millions of entries and many private objects. Organization/apprenticeship, status/date, assignment queue, competency, audit and migration fingerprints have compound indexes. Timelines use `(date DESC, id DESC)` cursor keys with a hard 100-row cap. Private responses use `no-store`. Static public content remains cacheable. Region must be colocated with PostgreSQL. Email, scanning, large reports and cleanup are idempotent background-job boundaries; no microservice or queue is provisioned yet.

## Provider configuration required

1. Create separate Supabase development/preview/production projects in an approved region.
2. Apply migrations in order and run RLS/storage negative tests against development.
3. Configure Auth site/redirect URLs, email verification, recovery templates, disabled-user handling and provider rate limits.
4. Add public URL/publishable key per environment; add service role only to production operator functions that demonstrably require it.
5. Configure Vercel environment separation and Preview Deployment Protection; never share production provider credentials with previews.
6. Configure database and Storage backups, log retention, alerts and secret rotation.

## Unresolved risks / launch blockers

- No remote provider or credentials; authentication, cross-device persistence and policies are not integration-tested.
- No tested database or Storage restoration.
- No malware scanner or object-backup job.
- No active monitoring/alerts or non-production load test.
- Auth/provider abuse controls and email deliverability are not verified.
- Service-role operational paths, account deletion orchestration and retention decisions require an owner and legal review.
- Current CSP is framework-compatible but not nonce-based; tightening requires deployed production evidence.

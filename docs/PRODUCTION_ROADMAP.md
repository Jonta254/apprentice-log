# ApprenticeLog production audit and roadmap

Audit date: 14 August 2026
Audited revision: `0f237f1` (`master`)
Scope: audit, safe repository cleanup, and verification plumbing only. No interface redesign or backend implementation is included.

## Executive summary

ApprenticeLog is a focused Next.js App Router prototype with a coherent single-device workflow. Its strongest qualities are entry creation and editing, explicit withdrawal of sign-off after edits, supervisor notes, totals, honest local-storage messaging, CSV export, and self-contained print output. It is not yet an authoritative apprenticeship record, remote supervisor workflow, backup system, or audit trail.

Production blockers are browser-only persistence, silent storage failures, arbitrary same-device supervisor identity, mutable approval without history, hard-coded electrical competencies, incomplete mobile navigation/accessibility, and a dependency graph that cannot currently be installed reproducibly.

## Evidence baseline

### Repository and toolchain

- Clean `master` branch before audit edits; eight commits and no pre-existing uncommitted work.
- Declared versions: Next.js 16.2.9, React/React DOM 19.2.4, TypeScript 5, Tailwind CSS 4, ESLint 9.
- Strict TypeScript, no emit, bundler resolution, Next plugin; `allowJs` and `skipLibCheck` remain enabled.
- App Router lives under `app/`. All pages are client components. No API routes, Server Actions, database, auth, upload, notification, or backend exists.
- No lockfile or gitignore existed. Installation failed because the graph requested `electron-to-chromium@^1.5.402` while the reachable registry reported 1.5.344 as latest. No framework downgrade was made.
- Scripts originally covered dev, build, start, and lint. This stage adds strict lint, typecheck, and aggregate verify. No fake test script is added because no test suite exists.
- Git history proves `next.config.ts` was an empty create-app default from the initial commit. Commit `22126f4` deliberately added effective security headers and `poweredByHeader: false` to `next.config.mjs`. This stage preserves every effective setting in the typed file and removes the duplicate. The obsolete `X-XSS-Protection` header remains temporarily to keep consolidation behavior-preserving.

### Routes and navigation

| Route | Purpose | State used |
| --- | --- | --- |
| `/` | Product explanation and illustrative preview | menu state |
| `/log` | Create, edit, seed, and delete entries | logs, target |
| `/dashboard` | Profile, totals, target, CSV, print | logs, profile, target |
| `/supervisor` | Review, sign, note, revoke | logs, supervisor name |

Navigation markup is duplicated. Only the landing page renders the mobile menu. Shared CSS hides each route link group below 680px, so application routes leave only the brand visible on narrow screens.

### Styling and content

- Global tokens cover dark surfaces, cyan/green/amber states, typography, buttons, landing sections, breakpoints, and reduced reveal motion.
- Fonts load via render-blocking Google Fonts CSS import and require external CSP allowances.
- The blueprint identity is distinctive but uses more glow, gradients, perpetual animation, and decorative framing than a restrained professional product needs.
- Application routes rely heavily on inline styles, making focus, responsive, and component-state consistency difficult.
- Copy is generally honest about local-only storage and illustrative targets. Australian wording such as RTO, TAFE, and supervising electrician should become configurable/country-neutral.
- No fabricated organization, testimonial, backend, integration, evidence upload, notification, or compliance guarantee was found.

## Current local data model

### Storage keys

| Key | Representation | Risk |
| --- | --- | --- |
| `al_logs` | JSON `LogEntry[]` | malformed/non-array data becomes empty; writes silently fail |
| `al_profile` | JSON `Profile` | malformed data becomes an empty profile |
| `al_target_hours` | decimal string | invalid/non-positive value becomes 800 |
| `al_supervisor_name` | plain string | arbitrary identity; no versioning |

There is no schema version, migration marker, checksum, recovery copy, last-write record, validation, or transaction across keys.

### Types, IDs, dates, and relationships

```ts
type LogEntry = {
  id: string; date: string; task: string; category: string; site: string;
  hours: number; notes: string; status: "pending" | "signed";
  signedBy?: string; signedAt?: string; signNote?: string; createdAt: string;
};
type Profile = {
  name: string; trade: string; employer: string; provider: string;
  qualification: string; startDate: string;
};
```

- One browser has one implicit profile and one implicit logbook. Entries have no explicit owner/apprenticeship relationship.
- IDs combine base-36 `Date.now()` and six pseudo-random characters. Suitable only for this prototype, not cross-system identity.
- Work/start dates expect `YYYY-MM-DD`; created/sign timestamps are UTC ISO strings. Display formatting is manual English.
- `category` is a single free string and the only competency mapping. There are no codes, hierarchy, framework versions, effective dates, or many-to-many mappings.
- Total/category hours include pending and signed entries. Signed hours filter on `status === "signed"`. Category progress therefore is not approved-only progress.
- Overall target is editable; category targets are hard-coded product defaults and are not legal/training-provider standards.
- Approval mutates the entry with name/time/note. Revocation deletes those values. No authenticated reviewer, assignment, reason, immutable decision, or audit event exists.
- Signed entries can be edited; correctly, editing returns them to pending and clears approval. The removed approval is not retained in history.
- Anyone with the same browser can type any name, approve, revoke, edit, or delete.

### Entry workflow and reports

- Native constraints require date, task, category, site, and 0.5-16 hours; future dates are blocked. Data-layer validation and text bounds are absent.
- Delete is immediate, without confirmation, undo, tombstone, or backup. Example loading can be repeated and duplicate samples.
- There is no filter, search, date range, pagination, sort control, draft, or report configuration.
- CSV properly escapes commas, quotes, and newlines, but omits profile, IDs, creation times, framework version, locale/timezone, and a UTF-8 BOM.
- Print output escapes user text and includes profile, totals, entries, category totals, and declaration lines. It omits supervisor notes, stable IDs, history, evidence, and report identity.
- Print means browser print/save-as-PDF through a new tab; it is not direct PDF generation. Pop-up failure is silent.
- CSV is not a restorable backup because import is absent and internal fields are omitted.

## Findings by severity

### Critical

1. Silent data loss: corrupt logs appear empty; storage failures are swallowed; clearing site data or immediate deletion destroys the only copy. Add versioned JSON backup/import and recovery before persistence migration.
2. Supervisor identity is not authenticated or authorized. Same-device typed names and mutable revocation must not be described as verified signatures or an audit trail.
3. Dependencies are not reproducible: no lockfile and no successful clean install from the reachable registry.

### High

1. Parsed objects are cast without runtime validation or migrations; invalid values can corrupt calculations and exports.
2. Hard-coded electrical competencies cannot cover differing trade, country, employer, or provider requirements.
3. Application-route navigation disappears below 680px.
4. WCAG gaps: no global visible focus style; small touch targets; immediate destructive actions; unlabeled supervisor-note input; browser-only validation; incomplete mobile-menu focus/Escape/dialog behavior; partial status feedback.
5. No route-level `error.tsx`, `global-error.tsx`, `loading.tsx`, or `not-found.tsx`; storage/offline/pop-up failures are not surfaced.
6. CSP is broad (`unsafe-inline`, `unsafe-eval`, unrestricted HTTPS connections/images). Tighten only after asset/runtime evidence.

### Medium

- Duplicate page shell/navigation/logo/form/status styling should become shared components.
- Static landing content is hydrated because the whole page is a client component.
- External font import blocks rendering and adds availability/privacy dependency.
- Inline styles make breakpoint and accessibility contracts hard to enforce.
- The dashboard table scrolls at a 520px minimum width and lacks an explicitly labelled accessible scroll region.
- No guaranteed offline state, cross-tab sync, conflict handling, duplicate detection, or concurrency control.
- Date/locale/timezone behavior is inconsistent.
- Profile/target saves lack status/error feedback and semantic autocomplete/length constraints.
- No README, license, CI, tests, deployment runbook, or architecture documentation.

### Polish

- Keep technical typography, dark neutral surfaces, concise mono labels, and restrained cyan accent; reduce glow, multi-gradient surfaces, floating animation, and ornamental frames.
- Remove unused historic CSS only after reference and visual coverage.
- Normalize sign-off terminology and country-neutral content.
- Keep illustrative data clearly labelled and avoid preview metrics that resemble live user data.

## Proposed production schema

Use UUID/ULID identifiers, UTC timestamps, tenant scoping, optimistic versions on mutable rows, database constraints plus runtime validation, and soft deletion where recovery is required.

### Identity and tenancy

- `organizations`: id, name, slug, country_code, timezone, status, settings_json, timestamps, archived_at.
- `users`: id, auth_subject, email, verified_at, display_name, locale, timezone, status, timestamps.
- `profiles`: id, user_id, legal_name, preferred_name, optional contact and communication preferences.
- `organization_memberships`: organization_id, user_id, role, status, invited/accepted/ended timestamps. Roles: owner, coordinator, assessor, supervisor, apprentice, viewer.

### Apprenticeships and assignments

- `apprenticeships`: organization_id, apprentice_user_id, trade, qualification code/title, employer/provider, jurisdiction, dates, status, framework_version_id, optional target_minutes, version.
- `apprentice_supervisor_assignments`: apprenticeship_id, supervisor_user_id, assigned_by, effective dates, status, scope. Authorization derives from an authenticated active assignment.

### Frameworks and competencies

- `competency_frameworks`: owner organization (nullable), name, trade, jurisdiction, factual issuing body/source URL.
- `competency_framework_versions`: framework_id, version label, effective dates, publication state, supersession link; immutable after publication.
- `competencies`: framework_version_id, parent_id, code, title, description, order, optional target_minutes, active flag.

### Work and evidence

- `work_entries`: apprenticeship_id, creator, work date/times/timezone, duration_minutes, task, site, notes, status, submitted_at, current_revision, timestamps, deleted_at, version.
- `work_entry_revisions`: immutable entry payload per revision, author, reason, timestamp.
- `entry_competencies`: entry/revision/competency IDs, allocated_minutes, notes; many-to-many with explicit anti-double-counting rules.
- `evidence_attachments`: entry/revision/uploader IDs, private storage key, filename, media type, bytes, SHA-256, caption, captured time, scan state, timestamps. Do not expose until private access, limits, scanning, retention, and deletion work.

### Review, history, and reporting

- `supervisor_reviews`: entry revision, authenticated reviewer, assignment, decision, note, reviewed time, superseded/revoked references and reason.
- `status_history`: entity, previous/new status, actor, reason, request ID, timestamp; append-only application history.
- `audit_events`: organization, actor, action, subject, request ID, timestamp, minimal justified metadata and retention class. Do not claim tamper-proof legal status.
- `report_snapshots`: organization/apprenticeship/creator, report type, parameters, data version, period, private object key, SHA-256, generated/expiry times.

## Staged implementation roadmap

Each stage ends with review, verification evidence, and one focused commit. Do not start the next stage automatically.

### 1. Safe repository cleanup

- Pin a supported toolchain, produce one lockfile from a clean install, document Node/package-manager versions, and run clean CI.
- Add README, license decision, contribution/deployment notes, and environment documentation.
- Verify consolidated config headers locally and deployed before CSP tightening; remove dead CSS/dependencies only with evidence.

### 2. Data safety foundation

- Define a versioned full local document envelope.
- Add runtime validation, idempotent migrations, pre-migration backup, JSON download/import preview, and conflict choices.
- Preserve corrupt raw payloads for recovery; show quota/write errors; add delete confirmation/undo and sample de-duplication.

### 3. Design-system refinement

- Audit contrast and define semantic surface/text/border/focus/status/spacing/motion tokens.
- Extract accessible navigation, field, button, alert, status, table/list, dialog, empty/error, and page-shell components.
- Restrain decoration without discarding the recognizable engineering identity.

### 4. Information architecture

- Separate public landing and product shell; define role-aware primary navigation.
- Complete keyboard-managed mobile navigation on all routes.
- Add loading, empty, error, not-found, offline, and unavailable-storage states.

### 5. Database and authentication

- Choose managed Postgres and established OIDC only after residency, backup, recovery, cost, and ownership decisions.
- Implement tenant-scoped identity, memberships, apprenticeships, frameworks, and assignments with authorization tests.
- Migrate local data only through backup, preview, explicit consent, idempotency, and reconciliation.

### 6. Role-based access

- Enforce permissions server-side for apprentice, supervisor, assessor, coordinator, employer viewer, and owner.
- Separate review, approval, revocation, evidence access, framework administration, and reporting permissions.
- Record sensitive changes without overstating legal/audit guarantees.

### 7. Entry and evidence workflow

- Add draft, submitted, changes-requested, approved, withdrawn, and void states with immutable revisions.
- Add multi-competency allocations and validation for time, overlap, duplicates, future work, text bounds, and framework validity.
- Implement evidence only after private storage and security/retention controls exist.

### 8. Supervisor review

- Provide an authenticated queue scoped to active assignments.
- Review exact submitted revisions, competency mapping, evidence, prior decisions, and changes.
- Require reasons for changes/rejection/revocation; preserve history on resubmission. Do not promise notifications before delivery exists.

### 9. Competency tracking

- Make frameworks configurable, sourced, versioned, jurisdiction-aware, and pinned per apprenticeship.
- Report logged and approved time separately and define multi-competency counting.
- Distinguish organization/provider targets from regulatory requirements.

### 10. Reporting and exports

- Add accessible date/status/competency/site/supervisor filters.
- Keep CSV and add stable IDs, profile/framework identity, ISO timestamps, locale/timezone, and spreadsheet interoperability.
- Treat JSON backup/import separately from reporting.
- Generate deterministic authenticated snapshots before PDF; never call exports certificates without legal basis.

### 11. Testing, CI, accessibility, and deployment

- Unit test validation, migrations, calculations, CSV/HTML escaping, and transitions.
- Integration test tenancy, concurrency, review, persistence, and reports.
- Browser test core flows and overflow at 320, 360, 390, 430, 768, 1024, 1280, 1440, and 1600px.
- Add automated accessibility plus manual keyboard, screen-reader, zoom/reflow, contrast, reduced-motion, error, and touch-target review against WCAG 2.2 AA.
- Add bundle budgets, performance/error monitoring, structured logs, dependency updates, preview checks, rollback, and runbooks.

## Verification record for this stage

- Static repository, Git history, routes, data flow, calculations, exports, CSS, headers, scripts, and content: inspected.
- GitHub repository metadata and commit history: inspected.
- Deployed response: HTTP 200. CSP, HSTS, frame, content-type, referrer, permissions, DNS-prefetch, and current X-XSS headers were confirmed on the live Vercel response.
- Dependency install: blocked by the unavailable transitive version described above; no lockfile was generated.
- Lint/typecheck/build: attempted but blocked because installation did not complete. A prior commit message reports a pass, but it is not independent current evidence.
- Local run: blocked by the unresolved install.
- Browser inspection: both the prescribed CLI and in-app webview were attempted; CLI hung and the webview could not attach. Requested viewport checks therefore remain unverified rather than inferred.
- Source responsive audit completed and found missing narrow-screen app navigation and table scrolling concerns.

## Next recommended step

Stop after review of this audit commit. The next stage should be a dependency and data-safety foundation: supported pinned toolchain plus lockfile, then versioned JSON backup/import and visible storage-error handling. Those safeguards precede backend migration or visual refinement.

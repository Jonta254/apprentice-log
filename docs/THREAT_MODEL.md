# Threat model

Method: pragmatic STRIDE-style review informed by OWASP authentication, authorization, file-upload, CSRF, logging and denial-of-service guidance. This documents technical controls; it makes no compliance claim.

| Threat / actor | Asset and entry point | Likely impact | Prevention | Detection | Recovery | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| Anonymous visitor requests private API | Work/profile data via route or PostgREST | Disclosure | session check plus default-deny RLS | authorization-denial count | revoke exposed key if misconfigured; investigate | anonymous SELECT/API negative test |
| Authenticated apprentice forges user ID | Entry APIs | Cross-user access | ignore supplied owner; use `auth.uid()`/membership | denial event with correlation ID | revoke session, inspect audit | apprentice A/B read/write tests |
| Supervisor requests unassigned apprentice | Review queue/RPC | Disclosure or forged approval | active assignment table and locked review RPC | assignment-denial metric | revoke assignment/session; review decisions | unassigned review negative test |
| Coordinator crosses organization | IDs in query/body | Tenant breach | organization FK + RLS membership source | cross-tenant denial alert | incident runbook, rotate secrets if systemic | org A/B read/write tests |
| Organization admin forges role/platform admin | membership mutation | Privilege escalation | no direct membership update policy; controlled RPC only | membership audit event | revoke membership, restore expected roles | forged-role/direct UPDATE tests |
| Compromised user account | Valid session | Scoped record abuse | short sessions/refresh rotation, MFA option, assignment limits | unusual auth/action volume | sign out all sessions, reset credentials | revoked membership/session tests |
| Malicious organization member scrapes data | List/report endpoints | Bulk disclosure | bounded cursor pagination, export limits, rate limit | volume/latency/rate events | suspend membership, rotate export links | pagination/rate tests |
| Stolen evidence URL | Signed download URL | Temporary file disclosure | private bucket, short expiry, no logs, attachment response | download anomalies | revoke/delete object; reduce TTL | expired URL/unauthorized object tests |
| Tampered client request | All mutations | Invalid states | Zod + DB checks + server identity | validation counters | discard request; correct affected transaction | UUID/date/body/status negative tests |
| Replayed submission | Submit RPC | Duplicate history | expected revision/status/request ID | conflict count | return current authoritative state | duplicate submission test |
| Forged supervisor approval | Review RPC | False authoritative record | reviewer from auth, assignment lock, exact revision | review audit event | revoke approval through explicit event | self-approval/forged assignment tests |
| Concurrent reviewers | Review RPC | Double approval/lost decision | row lock, submitted-state and revision checks, uniqueness | serialization conflicts | reload queue; explicit retry | simultaneous decision test |
| Mass or oversized upload | Storage/API | Cost/DoS | 10 MiB object cap, org quota, rate/concurrency limits | upload/rate/quota events | abort, cleanup orphan, suspend actor | oversized/quota tests |
| Malicious file/double extension | Upload | Malware/XSS | magic bytes, MIME allowlist, private storage, no HTML/SVG, attachment download | rejected-upload event | delete/quarantine; rotate URL | executable/SVG/path tests |
| Automated login/signup/recovery abuse | Auth endpoints | Credential stuffing/email abuse | Supabase provider limits plus IP/account backoff; generic errors | auth failure/rate metrics | block source, force reset, tune limits | controlled 429 tests |
| Data scraping / expensive filters | Lists/reports | Disclosure/DoS | scoped indexes, maximum filters/ranges, cursor pagination | latency and result-volume metrics | disable expensive operation, add index | large-set/query-plan tests |
| Denial-of-service attempt | Public/server endpoints | Availability/cost | Vercel firewall/provider limits, bounded bodies, DB timeouts | elevated 429/5xx/latency | firewall rule, rollback/degrade reports | non-production load test |
| Leaked publishable key | Browser bundle | Direct API attempts | expected public value; RLS is boundary | anonymous/denied request spike | rotate key and audit policies | service key scan + direct API tests |
| Leaked service-role secret | Server environment | Full database/storage compromise | production-only secret, least access, no browser import/log | secret scan/provider audit logs | rotate immediately, incident review, restore | bundle/secret scans; rotation drill |
| Compromised preview deployment | Preview environment | Test data/secret loss | separate provider project and Deployment Protection | preview access/deploy audit | revoke preview credentials/deployment | environment-separation check |
| Corrupted local migration | Migration endpoint | Bad/partial records | full validation, backup, source hash, transaction, reconciliation | batch errors/count mismatch | leave local untouched, rollback transaction | malformed/partial/retry tests |
| Duplicate migration | Migration endpoint | Duplicate records | stable batch UUID, source hash and legacy ID uniqueness | duplicate-batch event | return prior batch result | repeated batch test |
| Revoked/expired session mid-migration | Migration endpoint | Partial unauthorized import | transaction and auth/membership recheck at execution | batch failure/authorization event | retry after re-auth; local remains | revoked-session/interruption tests |
| Partial database failure/timeout | Any transaction | Incomplete workflow | single database transaction and statement timeout | DB error/latency metric | safe retry using idempotency/revision | timeout/transient retry test |
| Deleted/unavailable evidence object | Download/report | Broken record/evidence gap | metadata/object reconciliation and object backup | missing-object metric | restore object or mark unavailable with audit | missing-object reconciliation test |
| Accidental deletion | Membership/evidence/admin | Lost access/data | restrict delete, soft deletion, confirmation, backup | deletion audit event | run restore procedure | restore drill |
| Malicious audit metadata | Mutation inputs | Log injection/PII leakage | action allowlist and safe metadata schema; logger redaction | log-schema failures | remove downstream copy where permitted | sensitive-field logging tests |

## Abuse and privacy principles

- Commercial open-preview access never relaxes authentication, membership, assignment, RLS, Storage or audit controls.
- Logs contain identifiers, decisions, latency and correlation IDsâ€”not passwords, tokens, cookies, evidence content, task descriptions, notes or full profiles.
- Visual CAPTCHA is not the sole abuse control. Shared database limits are implemented; provider/WAF controls remain configuration work.
- Every response containing private data must send `Cache-Control: private, no-store`.

## Review cadence

Review before enabling a new provider, MIME type, public API, organization role, payment entitlement or background worker, and after every security incident. Re-run the negative-test matrix after policy changes.

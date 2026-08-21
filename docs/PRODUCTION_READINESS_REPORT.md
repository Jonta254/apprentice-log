# Production readiness gate report

Assessment date: 2026-08-22. Stable pre-backend rollback: `316ad99`.

"Passed" means local evidence exists. Static or mock checks do not satisfy provider integration gates.

| Gate | Status | Evidence / blocker |
| --- | --- | --- |
| Clean dependency installation | Passed | `npm ci` installed 413 packages from the lockfile; zero vulnerabilities |
| ESLint | Passed | `npm run lint`, zero warnings after evidence implementation |
| TypeScript | Passed | `npm run typecheck` |
| Unit/security contract tests | Passed | 36 tests across six files |
| Production build | Passed | Next.js 16.3.2 compiled all 25 route entries and Proxy after the clean install |
| Dependency audit | Passed | `npm audit --audit-level=high`: zero known vulnerabilities |
| Source secret scan | Passed | `npm run security:check`; no populated service key/public secret/private key |
| Security headers/CSP | Passed | Local production response: CSP without `unsafe-eval`, frame deny, nosniff, HSTS, referrer and permissions policies |
| Browser console | Passed | No warning/error entries during security-stage regression |
| Responsive verification | Passed | 14 routes x nine required widths = 126 checks; no horizontal overflow |
| Accessibility verification | Blocked | Landmarks/labels/focus behavior preserved, but no automated axe or manual screen-reader/zoom audit this stage |
| Database migration execution | Blocked | No Supabase CLI/PostgreSQL/test project available |
| RLS/authorization tests | Blocked | Runnable pgTAP suite added; not executed against provider |
| Storage-policy tests | Blocked | No private bucket/provider; source policies and file inspection unit tests only |
| Authentication end-to-end | Blocked | Supabase Auth URLs, email and credentials unavailable |
| Local-to-server migration integration | Blocked | Planner/unit and transactional SQL exist; no authenticated target project |
| Evidence upload/download integration | Blocked | Two-phase RPC/API exists; no private Storage project or malware scanner |
| Backup restoration | Blocked | Provider backups/object copy not configured or restored |
| Rollback test | Blocked | No backend deployment; exact procedure documented |
| Non-production load test | Blocked | No authorized non-production target |
| Post-deployment smoke test | Blocked | No linked Vercel/Supabase environment |

## Launch decision

Not production-ready. Authentication, RLS, Storage, restoration, migration, accessibility, rollback, load and post-deployment gates remain blocked. The open-preview local product remains operational and must continue to be described as local/device-based until those gates pass.

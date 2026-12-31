# Apprentice Log

Apprentice Log is an open-preview, device-local apprenticeship record workspace. Apprentices can maintain a profile, record and edit work, track competency hours, collect local supervisor acknowledgements, export CSV, and prepare a print/PDF-ready report.

> Current limitation: records are stored in this browser. There is no account, remote synchronization, authenticated supervisor identity, cloud evidence storage, or payment implementation. Export regular backups as the data controls are expanded.

## Development baseline

- Node.js 20.9 or newer
- npm 11.13.0 (the repository uses npm only)
- Next.js 16.5.3
- React 19.2.4

Install exactly from the lockfile:

```bash
npm ci
```

Run the complete available verification suite:

```bash
npm run verify
```

Individual commands are `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build`. The current suite covers access policy, storage migration and recovery, approval transitions, and progress calculations.

## Dependency decision

The original manifest used Next.js and `eslint-config-next` 16.2.9 without a lockfile. The first audit install was blocked through this transitive chain:

`eslint-config-next` -> `eslint-plugin-react-hooks` -> `@babel/core` -> `@babel/helper-compilation-targets` -> `browserslist` -> `electron-to-chromium@^1.5.402`.

The registry later published a compatible `electron-to-chromium`, so no override or downgrade was needed. Next.js and its matched ESLint config were then patched together to 16.3.2 because npm reported high-severity advisories affecting 16.2.9 and its bundled PostCSS/Sharp versions. The resulting npm lockfile installs cleanly and reports no known vulnerabilities.

A repository-local flat ESLint configuration prevents accidental inheritance from the parent workspace. Next.js-generated TypeScript settings are committed because they are mandatory for the installed framework version. ESLint 10 was evaluated but is incompatible with the React plugin bundled by this Next.js release, so the verified ESLint 9.39.5 toolchain is pinned until the upstream config supports ESLint 10.

December 2026 maintenance: Next.js and its ESLint config were updated together to 16.5.3, Vitest to 4.1.12, and Zod to the patched 4.6 series; npm's compatible lockfile remediation resolved the remaining transitive findings. CI now enforces a high-severity audit gate. A clean audit is a point-in-time result, not a claim of production security certification.

## Current routes

- `/` - public product presentation
- `/dashboard` - progress overview
- `/entries`, `/entries/new`, `/entries/[id]` - list, create, edit and history
- `/competencies` - configurable framework evidence coverage
- `/reviews` - clearly labelled device-local supervisor review preview
- `/reports` - CSV, backup and printable reporting
- `/profile` and `/settings` - report identity, target and data controls
- `/log` and `/supervisor` - preserved redirects to the current flows
- `/api/live` - lightweight application liveness; HTTP 200 when this route can respond
- `/api/health` - optional server persistence readiness; HTTP 503 until Supabase configuration is available. A local-first workspace can still operate when this check is degraded.

## Architecture and roadmap

The current application uses the Next.js App Router and browser `localStorage`; it has no server API or provider credentials. The authoritative audit, risks, proposed production schema, and staged roadmap are documented in [`docs/PRODUCTION_ROADMAP.md`](docs/PRODUCTION_ROADMAP.md).

Do not add a license until the repository owner selects one.

## Optional server-backed foundation

The verified local open preview remains the default. An additive Supabase/PostgreSQL security boundary is available for provider-backed environments; it fails closed when credentials are absent. Copy `.env.example` to an untracked `.env.local` and follow [provider setup](docs/PROVIDER_SETUP.md). Never expose the service-role key to the browser.

Security architecture, threat model, RLS migrations, backup/restore procedures, abuse limits, operations, deployment and honest launch gates are under `docs/` and `supabase/`. Remote authentication, RLS, private Storage, restoration and load gates remain blocked until an authorized non-production provider is configured.

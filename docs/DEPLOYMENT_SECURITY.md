# Secure deployment and rollback

## Environment topology

Use separate Supabase projects for development, preview and production. Preview deployments must never receive production URL, publishable key, service role, database connection or Storage credentials. Configure Vercel variables by environment and protect preview/deployment URLs with Vercel Authentication. Limit Vercel/Supabase team roles to operational need and require MFA.

## First non-production deployment

1. Create a development Supabase project in the approved region and record ownership/backup capabilities.
2. Apply `supabase/migrations` in filename order. Capture output. Never use schema push against production.
3. Configure Auth site URL and allow only exact callback origins: `/auth/callback`; configure verification/recovery templates and provider abuse limits.
4. Set the private `evidence` bucket and confirm policies/mime/size settings from migrations.
5. Configure Vercel development/preview values from `.env.example`; keep `SUPABASE_SERVICE_ROLE_KEY` absent unless a reviewed operator job needs it.
6. Set `APP_ORIGIN` to the exact deployment origin. Enable Preview Deployment Protection.
7. Run `npm ci && npm run verify`, SQL/RLS/storage integration tests, migration tests and authenticated browser smoke tests.
8. Test database and evidence-object restoration into a second isolated project.
9. Run a controlled non-production load test and inspect database connections, p50/p95/p99, errors and slow queries.

## Production release

1. Confirm every gate in `PRODUCTION_READINESS_REPORT.md` and obtain change approval.
2. Capture provider backups and current migration version. Verify the last healthy Vercel deployment is promotable.
3. Apply expand-only, backward-compatible migrations first. Do not drop/rename columns or tighten constraints that the deployed version needs.
4. Deploy the application. Run health, public-page, sign-in/refresh/sign-out, tenant-denial, entry, assigned-review, evidence-denial and migration smoke tests.
5. Monitor authorization denials, auth failures, database/storage errors, 429s and critical latency. Enable alerts only after a provider is configured; do not claim them active beforehand.
6. Contract/remove old schema only in a later release after usage evidence confirms it is safe.

## Exact rollback

1. Stop further deployments/migrations and declare incident ownership.
2. Promote the immediately previous healthy Vercel deployment.
3. Leave additive schema in place so the previous release continues operating. Apply a new forward corrective migration if needed; never destructively down-migrate during rollback.
4. If data corruption occurred, isolate writes and follow `RESTORE_RUNBOOK.md`; do not overwrite the only backup.
5. Re-run public, auth, RLS, review conflict and evidence access smoke tests.
6. `316ad99` remains the stable pre-backend code rollback. It preserves the device-local product but cannot read server data; communicate that limitation before using it.

## Secret rotation

Rotate at the provider, update only the affected Vercel environments, redeploy, invalidate sessions if required, verify old credentials fail, inspect provider audit logs, and record the event without storing secret values.

# Supabase provider setup

No remote service is configured by this repository. These steps must be performed by an authorized owner in development before production.

1. Create separate Supabase projects for development, preview and production. Choose region/data residency after organizational review.
2. Install/link the Supabase CLI through the organizationâ€™s approved workflow. Apply every file in `supabase/migrations` in filename order to development.
3. Run database advisor and migration lint. Review every `SECURITY DEFINER` function and confirm its fixed empty `search_path` and grants.
4. Configure Auth exact site URL and callback URL (`https://HOST/auth/callback`), email verification, recovery templates, SMTP ownership, password policy, session duration, refresh rotation and account-disabled procedure.
5. Verify `evidence` is private. Confirm 10 MiB and allowed MIME settings. Do not enable uploads until server magic-byte checks, signed download route, object cleanup, scanning decision and backup are integration-tested.
6. Copy `.env.example` to `.env.local` without committing values. Use the current publishable key (not a legacy service key). Service-role is optional and must remain absent unless a reviewed operator job requires it.
7. Set `APP_ORIGIN` exactly. In Vercel, scope development/preview/production variables to their corresponding Supabase project. Re-pull development values locally after changes.
8. Generate database types from the applied schema and commit them only after provider execution. Do not fabricate generated types from unapplied SQL.
9. Run RLS, Storage, Auth, migration, restore and load gates documented in `PRODUCTION_READINESS_REPORT.md`.

Required values are listed in `.env.example`. Never place `SUPABASE_SERVICE_ROLE_KEY` under a `NEXT_PUBLIC_` name. The publishable key is not secret; RLS is the data boundary.

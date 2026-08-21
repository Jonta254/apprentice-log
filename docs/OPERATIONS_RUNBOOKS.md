# Operations runbooks

All incidents: create an incident ID, preserve safe structured logs, avoid copying record content, assign owner/severity, and record every privileged action.

## Elevated errors or database outage

Check Vercel/Supabase status and recent deployments/migrations; stop schema changes; degrade server features to explicit unavailable responses while preserving local preview/export; inspect correlation IDs and connection/timeout metrics; rollback application if causal; never bypass RLS with service role to restore normal traffic.

## Authentication outage

Keep public pages available, return generic unavailable messaging for server records, disable migrations and sensitive mutations, check redirect/cookie/provider status, and do not create alternative insecure sessions. On recovery, verify refresh, sign-in, sign-out and revoked-user behavior.

## Storage outage or malicious upload

Disable new upload tokens, preserve evidence metadata, mark downloads unavailable, identify orphaned/quarantined objects, block the actor/path as appropriate, and reconcile storage after recovery. Never announce malware-free status without a scanner result.

## Suspected cross-tenant access

Treat as critical: disable affected APIs/deployment, preserve logs, rotate service secrets, identify policy change and exposed subjects, test all RLS policies in isolation, notify authorized incident/legal owners, and restore only after negative tests pass.

## Leaked secret

Revoke/rotate in the provider first, redeploy every environment that used it, search Git/build/log artifacts without printing values, invalidate sessions if relevant, review provider audit logs, and document scope. Production secrets must not be copied to preview.

## Failed migration or accidental deletion

Stop retries, leave local data untouched, preserve batch ID/source hash/error report, inspect transaction outcome and counts, restore to isolation if data loss is possible, and resume only through the idempotent path. Follow `RESTORE_RUNBOOK.md` for recovery.

## Rollback

Promote the previous healthy Vercel deployment, leave backward-compatible schema expansions in place, and apply a forward fix. Never run a destructive down migration during an incident. Verify public page, auth, tenant denial, entry list, review conflict and private evidence denial after rollback.

# Restore runbook

Use only in a non-production recovery project first. Preserve source systems and logs; do not overwrite production while diagnosing.

1. Declare the incident, assign incident lead, record correlation/time window, freeze destructive deployments and rotate any exposed secret.
2. Select a recovery point before the event. Record expected RPO gap and notify authorized stakeholders factually.
3. Create an isolated Supabase project in the same approved region. Restrict network/team access.
4. Apply the repository migrations through the target release. Never apply unreviewed destructive SQL.
5. Restore the provider backup or encrypted logical export. Validate migration versions and database constraints.
6. Restore evidence objects into a private recovery bucket. Do not make objects public.
7. Reconcile organizations, memberships, apprenticeships, entries, latest revisions, reviews, audit events, evidence metadata, object counts and SHA-256 samples.
8. Run RLS negative tests using anonymous, apprentice, supervisor and organization fixtures. Run authenticated smoke tests without production credentials.
9. Measure restore duration and data gap. If checks fail, discard the recovery target and retry from the preserved source/earlier point.
10. Prepare environment-specific secrets, redirect URLs and domain configuration. Require two-person review before traffic changes.
11. Put writes into maintenance mode, capture a final delta if possible, promote recovery, and execute post-deployment smoke tests.
12. Monitor authorization denials, 5xx rate, database/storage failures and latency. Roll back traffic if thresholds fail.
13. After stabilization, rotate temporary credentials, preserve incident evidence, document gaps and schedule corrective work.

## Rollback

Application rollback: promote the last healthy Vercel deployment. Schema rollback uses forward-compatible corrective migrations; do not drop columns/tables during ordinary rollback. `316ad99` is the stable pre-backend code rollback, but it cannot read production records; local records remain available only on their original devices.

## Verification record template

- Restore source/time:
- Recovery project:
- Database/object counts:
- Hash samples:
- RLS test run:
- Smoke-test run:
- RPO measured:
- RTO measured:
- Approvers:
- Result: Passed / Failed

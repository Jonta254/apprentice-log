# Backup and recovery strategy

Status: designed, not proven. Provider access is absent, so restoration testing is a launch blocker.

| Asset | Proposed backup | Frequency / retention | Owner | Verification |
| --- | --- | --- | --- | --- |
| PostgreSQL | Supabase managed backups plus scheduled encrypted logical export to separately controlled storage | provider PITR where purchased; daily export 35 days; monthly 12 months | designated platform operator | quarterly isolated restore and tenant/count/hash checks |
| Evidence objects | versioned inventory plus encrypted object copy to a separate bucket/account | daily incremental; deleted-object retention 35 days | platform operator | quarterly sampled and full-manifest restore |
| Audit events | included in PostgreSQL and logical export; restricted append-only access | same as database; retention decision required | security owner | event count/time-range reconciliation |
| Configuration | migrations, `.env.example`, runbooks in Git; encrypted secret values in provider only | every change; Git retention | repository owner | clean environment reconstruction drill |
| Local preview | user-initiated JSON backup and last-valid snapshot | user controlled | user/organization | import preview and existing automated tests |

Target objectives proposed for initial launch: RPO 24 hours and RTO 8 hours. These are targets, not achieved guarantees, until provider plans, responsible operators and restoration timings are verified.

Database backups do not restore Storage objects. Both inventories must use a shared recovery timestamp and the evidence metadata/object reconciliation report must identify missing or extra objects. Encryption at rest is provider responsibility; exported copies must be encrypted in transit and at rest with separately controlled keys.

Organization export includes profile, apprenticeship, framework identity, entries/revisions, competency mappings, reviews, status events, evidence metadata and report manifests. Evidence binaries are exported separately. Account deletion, organization retention, legal hold and jurisdictional periods require owner/legal decisions; no legal-hold feature is claimed.

Launch blockers: purchase/confirm backup features, name the operator, configure separate object backup, complete and record a non-production restoration, validate RPO/RTO, and test rollback against the previous application release.

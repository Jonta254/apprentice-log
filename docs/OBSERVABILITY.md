# Observability boundary

`securityLog` emits provider-neutral JSON with timestamp, severity, event and safe identifiers. It rejects field names associated with passwords, tokens, cookies, secrets, evidence and record content. Migration endpoints emit begin/failure/completion signals with request IDs. API responses carry correlation IDs where material.

Recommended metrics: authentication failures, authorization denials, RLS/direct-API denials, 429s, database/storage/migration/report failures, critical-operation latency, function duration, connection use and missing evidence objects. Do not attach task descriptions, notes, profiles, files, tokens, cookies or signed URLs.

No monitoring vendor, log drain, dashboard, alert or on-call integration is configured. Before launch, configure environment-scoped log retention and alerts for sustained 5xx, cross-tenant denial anomalies, database/storage errors, migration failure and latency. Test alert delivery in non-production. Operational response is in `OPERATIONS_RUNBOOKS.md`.

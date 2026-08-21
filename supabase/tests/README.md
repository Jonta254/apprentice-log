# Database security tests

`security_rls.sql` is intended for `supabase test db` against a disposable local or development database after all migrations apply. It creates synthetic `.invalid` identities inside a transaction and rolls back.

These tests have not been executed in this repository because Supabase CLI/PostgreSQL is not configured. They must not be marked passed based on source inspection. Extend the suite with Storage object operations, revoked membership, stale revisions, simultaneous decisions and direct PostgREST requests in the provisioned non-production environment.

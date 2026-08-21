# Privacy and data lifecycle

This describes implemented or proposed technical behavior and is not a GDPR, Kenya Data Protection Act, HIPAA, FERPA or other legal-compliance claim. Qualified legal review must determine jurisdiction, lawful basis, notices and retention.

Collect only identity/contact data needed for access, organization membership, apprenticeship records, reviews and evidence. Do not send entry content, evidence, profile fields or search terms to analytics. Structured logs exclude descriptions, notes, files, tokens and cookies.

| Event | Technical behavior |
| --- | --- |
| Member removed/revoked | membership becomes revoked; RLS immediately removes organization access; authored records retain stable actor references |
| Supervisor unassigned | assignment is revoked/ended; pending review RPC rechecks it and denies completion |
| User export | organization-scoped structured export plus separately authorized evidence archive; bounded ranges and rate limits |
| Account deletion request | disable access first; export if authorized; detach/delete personal fields according to approved retention; retain pseudonymous material/audit references only where policy permits |
| Evidence deletion | soft-delete metadata, delete private object through controlled job, record audit event, reconcile backup retention |
| Organization closure | suspend writes, create authorized export, apply approved retention/deletion schedule, preserve recovery record |

Retention is configurable policy work and has no default legal claim. Proposed operational defaults are 35-day deleted-object/database export retention and separately approved audit retention. Legal hold is not implemented. Local browser copies are controlled by the user and are never remotely deleted by account actions.

Before launch: publish reviewed privacy content, establish data-controller/operator responsibilities, define request-verification procedures, approve retention by data class, test account/member deletion in non-production, and ensure monitoring never captures record content.

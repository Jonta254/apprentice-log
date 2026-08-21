# Rate limits, quotas and query bounds

Initial application defaults; tune with non-production measurements and provider limits.

| Operation | Limit window | Additional bound |
| --- | --- | --- |
| Sign-in/sign-up | 10 per IP+normalized account hash / 10 min | generic errors; provider Auth limits also required |
| Recovery/resend | 5 / hour | generic account response |
| Evidence upload | 30 / user+organization / hour | 10 MiB/file; 1 GiB/org default quota; allowlisted types |
| Migration | 3 / user+organization / hour | 2 MiB request; stable batch/source hash |
| Export/report | 10 / user+organization / hour | 10,000 entries; report period 366 days |
| Lists/search | endpoint-specific | default 25, hard maximum 100; cursor pagination |

The shared limiter uses PostgreSQL atomic upsert counters, not process memory. Keys are SHA-256 hashes of the endpoint and appropriate user/organization/IP subject. Responses use 429 and `Retry-After`. Provider/WAF controls are still required for traffic rejected before the application. A scheduled cleanup must remove expired counter rows; that job is not configured.

Avoid relying only on IP address because workplaces share networks. Authenticated operations combine user and organization; anonymous identity endpoints combine IP and normalized account hash. Expensive reports/uploads require concurrency controls when background execution is enabled.

# Public update • 19 December 2026 10:49 Dublin

Verified anonymous HTTP 200 on the production homepage, public feed and SEC snapshot, each data source containing 72 companies. The owner endpoint returned 401 without a session. Production team sign-in was removed at the owner’s request. Non-production remains protected. All 11 automated tests and four local browser configurations passed, including anonymous dashboard access and the owner transition. The report below describes the earlier private release.

# Verification report • 19 December 2026

## Deployment

- The earlier release was private and required team sign-in.
- A live post-login read and write, the scheduled hourly refresh, next 07:00 report, real browser notification delivery and external keyed services remain unverified. No paid services were enabled.

## Executed locally

- TypeScript check and Vite production build succeeded with bundled dependencies. The bundler warned about ignoring React client directives in Lucide. The client application does not use React Server Components.
- Ten Node tests passed with no failures. See tests/results.txt and tests/core.mjs. They cover SEC sample integrity, CIK mismatch, missing numbers, invalid denominators, loss-making P/E, reproducibility, leverage, high growth, stale exclusion, scenarios, discussion duplicates, unsafe filing links, mocked 429 fallback, owner authentication and logout, origins, failed-attempt rate limiting, settings validation, storage replay, Dublin summer and winter briefings, headers, first-observation forward tracking and Form 4 decoding.
- The local Netlify Blobs emulator was used for API persistence tests. SEC submissions, company facts, filings, ownership XML and HN data were retrieved for the initial sample. A source request returned 403 during collection. Missing or unsupported companies were omitted. The sample is not a census.
- Browser tests used a local HTTPS origin and the actual production JS bundle and function handler backed by isolated storage. WebKit at 393 px, Chromium at 1440 and 820 px, and Firefox at 390 px passed the scripted flows. They opened every navigation section, checked the company report, chart hover, scenario input changes, search, a screener filter, comparison, watchlist actions, forward tracking, decoded disclosure availability, calendar filter, weights, theme switching and logout. The test visits every page but does not exhaustively assert every control, filter combination or financial field. A preliminary HTTP-only WebKit test failed with secure cookies. The test environment was changed to HTTPS and the application security settings were retained.
- Inspected sign-in and dashboard screenshots at desktop and mobile widths. The included screenshots use private local test sessions with real SEC inputs. Local test weights and favourites can differ from production. No credentials or private notes appear in the screenshots.

## Outstanding quality work

Run an authenticated production smoke test and verify session persistence, cold starts, storage writes, scheduled function execution and API quotas. Test an actual iPhone installation, check accessibility with a screen reader and perform a security review. Verify SEC tags against individual financial statements, confirm provider entitlements, reconcile corporate actions and delistings, and validate any predictive claims on independent point-in-time data before relying on them.

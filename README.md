# Unicorn Hunter AI

Public research release • 19 December 2026
[Live dashboard](https://unicorn-hunter-ai.netlify.app/)

## Contributing

Create a feature branch, make a focused change and open a pull request against main. Include test results and screenshots for visible changes. Use Node.js 24.

```sh
npm ci
npm test
npm run build
npx vite preview
```

The Vite preview uses the fallback public snapshot. The local HTTPS test harness in tests/ui.sh also runs the private API with isolated storage. Keep owner keys, personal notes and provider secrets outside Git. Do not point development or preview code at production storage.

## Using the application

1. Open production in Safari or a desktop browser. Read-only research opens directly. For the private workspace choose Owner or open /?owner=1.
2. Only the owner needs a key. Contributors should use the local test environment and never request production credentials.
3. Choose a ticker to inspect the filings. Under Evidence ledger expand a period for the precise XBRL tag, filing date and original SEC record. A star creates a private watchlist item. Save edits before leaving Watchlist.
4. Open Data Sources after a refresh. The displayed count is the last successful batch. A stale record can remain visible during an outage. A ranking timestamp does not imply a new market quote.
5. On iPhone, use Safari’s Share menu and Add to Home Screen where available. This is a connected web app. Authenticated research is not cached for offline use.

## Scope of this release

| Milestone | Available | Still needed |
|---|---|---|
| 1 · Platform | Responsive React and TypeScript app, Vite, 17 sections, separate functions and durable Netlify Blobs, theme switch, PWA manifest, SVG brand | Production load testing and a physical iPhone test |
| 2 · Discovery | SEC directory, submissions, annual and comparable quarterly facts, score breakdown, risk gates, speculative list, configurable weights | Full market coverage, exchange status and suspension feed, corporate actions, fraud screening, full historical peer sets |
| 3 · Research | Linked SEC evidence, financial mini charts, annual metrics, sortable screens, five-stock comparisons, scenario lab | Forward estimates, complete price histories, logos, customer and competitor extraction, dividend and horizon screening |
| 4 · Intelligence | HN title sample and counts, theme search, three company-sourced AI infrastructure links, 13F and 13D/G filing links, Form 4 sample decoding | Cross-platform monitoring, verified manipulation detection, holdings and ownership deltas, new autonomous supply chains and broad sector forecasts |
| 5 · IPO | S-1 and F-1 registrations and amendments, 424B4 feed, seven-day and monthly filing filters, personal private list | Confirmed listing calendar, terms, underwriters, lock-ups, structured private financials, direct listings, verified IPO score |
| 6 · Tracking | Notes, thresholds, in-app signals, on-demand browser count, scheduled Dublin report, analyst templates, optional AI, archived rankings, forward price observations | Email or background push, earnings and IPO event notifications, calibrated probabilities, independent validation, total return benchmarks and historical backtesting |
| 7 · Release | US release on a separate Free project, tests and instructions | International licensing and adapters, live owner-session verification, long-running operational checks |

The initial issuer selection is a purposive technology and industrial sample, not a random draw or a comprehensive investable universe. The score is a sorting tool. It cannot identify a guaranteed winner. Missing data can substantially change rankings. Check unscreened risks independently, including liquidity. No trading integration exists.

## Architecture and data lineage

The website serves only dist. The build writes a filtered snapshot.json for public fallback. The published endpoint reads the latest SEC records for the original sample and is cached for up to 30 minutes at the CDN. The production build excludes the private seed and the local test server. The same deterministic engine in src/engine.ts computes the server archive and dashboard ordering. The server loads server/initial.json on first use. This contains retrieved, normalised evidence, not preset recommendations. The seed includes 72 qualifying issuers with SEC financials, 20 registration and amendment records, 3 prospectuses, 23 manager reports, 80 schedule records, 30 decoded Form 4 filings and 30 sampled Hacker News stories. Record counts are not counts of distinct companies or confirmed IPOs.

- server/sec.ts matches listing and issuer on CIK and ticker, checks filing type, period length and USD units, retains accession references and groups by SIC. Annual periods must be approximately one year. Quarter comparisons use matching periods about one year apart. A standalone fourth quarter is not reconstructed. Historical comparatives may include later restatements already published by the retrieval date. The reported business address can differ from legal domicile.
- server/providers.ts checks the SEC directory, rotates three older companies and up to three directory entries per run within a time budget. Maximum 200 retained issuers. A targeted refresh can request another supported symbol while space remains. Multiple share classes are collapsed by CIK. A large directory disappearance rejects the batch. Some inactive issues may be missed. The seed is selected from a wider retrieval, with unavailable data omitted. Provider data is not independently audited.
- News, discussions, filings and quotes have separate timestamps and polling logic. All are currently persisted together in a gzip-compressed latest snapshot. Filings use source URLs as keys, HN stories use item URLs, and Finnhub uses exact headlines. Semantic syndication detection is incomplete. HN samples up to 18 top stories about every three hours, retains up to 1,000 for 90 days and classifies title words only. It does not read comment threads or rank companies from mentions. Titles and links are untrusted.
- netlify/functions/research.ts is the owner-only POST endpoint. pulse.ts runs hourly at minute zero UTC, including weekends, checking Europe/Dublin for the 07:00 report before collection. It uses the latest completed data. Daily briefings are private in-app records with no external delivery. Registration, prospectus, manager and schedule feeds rotate by run, roughly every six hours when reachable. Delays are possible. A report missed during downtime is not backfilled. The 07:00 schedule follows the Dublin clock through DST.
- deploy-succeeded.ts initialises storage on a production deployment and compares stored rankings with recomputed values. A first authenticated load or scheduled run also initialises empty storage. server/store.ts writes unique, create-only archive objects containing inputs, timestamp, model version, weights, picks, closing observations and benchmark references. It refreshes the latest view when observations change and records at least daily when the job succeeds. No backdated results. Snapshot keys are in the history index. The UI shows the latest 400 entries. Historical objects are never deleted by the app. Blobs do not guarantee multi-object transactions. Concurrent writes or interrupted jobs may require index recovery. For a larger universe use a transactional database, durable queue and independent backups.
- src/chain.tsx contains a small, manually sourced map. It distinguishes historical engineering collaborations from future economics. The three source links open the issuer releases.

## API setup and operating costs

SEC-based research requires no paid API. Netlify metering applies to production deployments, scheduled jobs and traffic. Check team usage before adding services.

Use project environment variables in Netlify. Add values for Production, Functions scope where available, and mark as secret where supported. If your plan only allows all scopes, keep the names server-only. Never prefix credentials with VITE_, add them to netlify.toml or paste them into chat. Rebuild and deploy this same project after changes. Check Data Sources after one successful refresh. A key alone cannot confer an entitlement.

| Name | Purpose and official registration |
|---|---|
| OWNER_HASH | Configured password verifier. A 192-bit random URL-safe owner key was generated and its SHA-256 digest configured. Never put the actual owner key here. |
| SEC_CONTACT | Optional contact email for the declared SEC user agent. The default identifies the application and its production URL. No SEC API key. Use a valid monitored address for continuing collection. |
| MASSIVE_KEY | Optional [Massive signup](https://massive.com/dashboard/signup) for US grouped daily closes, volume, SPY and QQQ. Confirm [endpoint access](https://massive.com/docs/rest/stocks/aggregates/daily-market-summary) and personal-use rights first. Basic advertises five calls per minute. The adapter checks previous weekdays within five calendar days, at most one batch per weekday per refresh. Quotes older than six days at ranking are withheld. No intraday feed. |
| FINNHUB_KEY | Optional [Finnhub signup](https://finnhub.io/register) for company headlines. A rotating issuer per cycle, seven-day lookback, up to ten results. Free individual use is subject to plan terms and provider limits. |
| OPENAI_API_KEY | Optional [OpenAI Platform](https://platform.openai.com/api-keys). Separate API billing. Leave unset unless charges are approved. Only explicit analyst requests send selected numerical fields and your question. No posts, raw filings or private notes are sent automatically. |
| AI_MODEL and AI_CALL_CAP | Model defaults to gpt-4.1-mini. The remote monthly allowance is the lower of this server call cap and Settings, both zero by default. Up to 100 attempts per UTC month and 500 output tokens per call. This is a request limit, not a currency cap. Failed attempts can consume a slot. Use separate provider controls. |

Optional adapters are implemented but lack keys and have not been tested with customer accounts. API providers can change pricing, terms, rate limits and coverage. The app does not fetch restricted paid content. Brokerage, Reuters, Bloomberg, Reddit, X, YouTube, Stocktwits and international exchanges are not connected. Data is for private research. Do not redistribute it.

## Security and operations

Production is publicly readable. Team authentication remains on non-production deploys. The published endpoint and fallback snapshot include only public SEC evidence from the original sample, with default weights. No notes, session data, market quotes, private lists, or owner-specific settings are included. The application adds its own high-entropy key and uses a random opaque, Secure, HttpOnly, SameSite Strict host cookie with a seven-day expiry. The server stores hashed session handles. Logout deletes the active session. Rotating OWNER_HASH invalidates all sessions. The verifier is a Netlify environment value and is excluded from client assets. Protect team access. Notes are access-controlled server data, not end-to-end encrypted.

The handler validates origin and JSON requests, restricts operations, uses Zod for owner settings and imposes an eight-failure limit per ten-minute IP bucket. A function-level 45 requests per minute IP rule is declared, and manual and scheduled refresh share a five-minute storage lock bucket. These are fixed windows. CSP, framing, MIME, referrer, permissions, HSTS and crawler policies are in netlify.toml. No SPA redirects are needed because the app uses a single document and the native Netlify function path. External fetches use fixed provider hosts and no redirects. AI output is isolated text and has no path to modify scores. No production credentials are in the archive.

For owner-key recovery, locally run the following in a private terminal with Node 24. Save the first line in your password manager and set only the second line as OWNER_HASH. Redeploy. Do not share the output.

```sh
node -e "const c=require('node:crypto'),k=c.randomBytes(24).toString('base64url');console.log(k);console.log(c.createHash('sha256').update(k).digest('hex'))"
```

## Maintenance

1. Clone the repository and use Node 24. Run npm ci, npm test and npm run build from its root. The build performs TypeScript checking followed by Vite. The optional Python Playwright tests use bash tests/ui.sh, OpenSSL, installed WebKit and Firefox browsers and a CHROME path to a Chromium executable. Local test keys are valid only on the loopback emulator.
2. Review modified sources and any provider terms. Keep the original ranking model for replay before changing formulas, and increment the model version. Back up the hunter-v1 blob store through authorised Netlify tools before migrations. Preserve private preferences and the complete archive.
3. Use netlify.toml for deployment. The owner can link the existing site to the main branch in Netlify. Deploy the full project so server functions are included.
4. Verify the production deploy, four functions, access controls, archive log, owner sign-in, Data Sources, next scheduled run and a watchlist save. Roll back via Netlify Deploys if needed. A site rollback does not roll back shared Blobs. Old seed data is ignored once latest exists.

## Primary references

[EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces) · [Fair access, maximum 10 requests/second](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data) · [SEC developer resources](https://www.sec.gov/about/developer-resources) · [13F timing](https://www.sec.gov/rules-regulations/staff-guidance/frequently-asked-questions-about-form-13f) · [HN API](https://github.com/HackerNews/API) · [Finnhub pricing](https://finnhub.io/pricing) · [Massive pricing](https://massive.com/pricing?product=stocks) · [Netlify credits](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/how-credits-work/) · [Function configuration](https://docs.netlify.com/build/functions/environment-variables/) · [Schedules](https://docs.netlify.com/build/functions/scheduled-functions/) · [Deployment events](https://docs.netlify.com/build/functions/trigger-on-events/).

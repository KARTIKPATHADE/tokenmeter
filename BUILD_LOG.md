# Build Log

> Note: Entries are updated honestly per calendar day alongside matching Git commits across the 6-day window.

## Day 1 — 2026-12-16
**Hours worked:** 5
**Shipped today:**
- Initialized Git repository (`main`) and Next.js 16 + TypeScript + Tailwind CSS v4 project (`TokenMeter`).
- Built verified Dec 2026 pricing catalog (`src/lib/models/catalog.ts`) covering 7 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Together AI Llama, Groq) with flagship, mid-tier, and smallest models and traceable URLs in `PRICING_SOURCES.md`.
- Implemented deterministic sequential cost engine (`src/lib/engine/calculator.ts`) with zero double-counting across model downgrade, smart routing, prompt caching, batch pricing, and Meterline +20% committed capacity, plus `MODEL_TIERS.md`.
- Implemented server-side Plain-English AI intake (`POST /api/intake`) with strict OpenAI JSON Schema, Zod validation, atomic `$4.50/day` budget cap, IP rate limiting, and manual fallback, plus Neon Postgres + Resend lead/report persistence (`POST /api/reports`), public `/r/[slug]` share page, and dynamic 1200x630 PNG OG images (`next/og`).
- Built accessible interactive workbench (`AuditWorkbench`, `WorkloadLineEditor`, `LeverChart`, `ResultsDashboard`, `SaveReportPanel`), 16 passing Vitest unit tests, CI workflow (`.github/workflows/ci.yml`), bonus OpenAI/Anthropic CSV usage import (`src/lib/import/csv-usage.ts`), embeddable `<script>` widget (`/embed` + `public/widget.js`), launch thread (`LAUNCH_POST.md`), and initial drafts of entrepreneurial/engineering docs.
**Learned:**
- Windows Application Control blocked native `@next/swc-win32-x64-msvc`; installing `@next/swc-wasm-nodejs` cleanly restored Next.js 16 builds without compromising platform security.
- Next.js 16 `cacheComponents: true` requires dynamic `params` access to live inside `<Suspense>` boundaries and disallows `export const runtime = 'edge'` on `opengraph-image.tsx`.
- Caught a subtle SQL bug in `reserveDailyAiBudget` where `ON CONFLICT DO UPDATE` could evaluate `within_cap` true when spend was already equal to the cap; switched to atomic `INSERT DO NOTHING` + conditional `UPDATE ... WHERE spent_usd + reserve <= cap`.
**Stuck on:**
- Need to provision live Neon Postgres, Resend, and OpenAI environment keys in Vercel, push repo to GitHub, verify live deployment + Lighthouse mobile scores, and schedule 3 real customer conversations for `CUSTOMER_CONVERSATIONS.md`.
**Tomorrow:**
- Deploy preview to Vercel with Neon + Resend + OpenAI keys, run live mobile Lighthouse audit (targeting Performance >= 85, Accessibility >= 90, Best Practices >= 90), and conduct first real customer interview.

## Day 2 — 2026-12-17
**Hours worked:** 2
**Shipped today:**
- Added Bonus **Live Side-by-Side Spot-Check** (`POST /api/spot-check`, `src/lib/ai/spot-check.ts`, `src/components/SpotCheckPanel.tsx`) with `400`-char prompt cap, `220` max output tokens, `3/hr` IP rate limit, atomic daily `$4.50` budget sharing, and honest per-provider key availability status.
- Added Bonus **Price-Change Alert Runner** (`POST /api/alerts/recheck`, `src/lib/engine/price-alerts.ts`, `listPriceAlertSubscriptions` + `updateLeadSavingsSnapshot` in `src/lib/db/store.ts`, `sendPriceChangeAlertEmail` in `src/lib/email/resend.ts`) protected by `CRON_SECRET` bearer authentication.
- Added `src/app/robots.ts` and 2 new unit tests (`tests/bonus-features.test.ts`, bringing total suite to 18 tests).
**Learned:**
- Separating `evaluatePriceChangeAlerts` as a pure deterministic diff over saved workload JSON allows re-running all alert subscribers cleanly in unit tests without live DB or Resend credentials.
- Multi-provider spot-checks should fail cleanly per side (`unconfigured` status) rather than proxying one provider's model through another provider's API key.
**Stuck on:**
- Still need user's live GitHub remote, Vercel deployment + Neon/Resend/OpenAI env vars, mobile Lighthouse run on the live URL, and 3 real customer interviews.
**Tomorrow:**
- Push repo to GitHub, deploy preview to Vercel, test live OpenAI intake + Neon persistence + Resend emails end-to-end, and conduct customer conversations.

## Day 3 — 2026-12-18
**Hours worked:** 1.5
**Shipped today:**
- Fixed `GET /api/health` (`await connection()`) so runtime storage, AI, and email readiness flags evaluate per request instead of prerendering statically under Next.js 16 `cacheComponents: true`, added `src/app/sitemap.ts`, and silenced Turbopack full-project tracing warnings in `src/lib/db/store.ts` with `/*turbopackIgnore: true*/`.
- Hardened `AuditWorkbench` (`reportVersion` keys resetting `SaveReportPanel` and `SpotCheckPanel` on recalculation, plus a live stale-results banner with **Recalculate Now**), fixed `POST /api/alerts/recheck` so lead snapshots only update when alert emails actually send, added UTF-8 BOM stripping + ISO/Unix timestamp day-bucketing to `parseUsageCsv()`, and surfaced human-readable provider/task/quality labels on `/embed` via shared `QUALITY_REQUIREMENT_LABELS`.
- Added 7 new Vitest tests (`tests/api-routes.test.ts` covering all 5 API routes, honeypot/PII stripping, `CRON_SECRET` auth, and atomic `$4.50` budget boundary + CSV BOM/timestamp normalization in `tests/csv-import.test.ts`, bringing suite to 25 passing tests).
- Verified live `next start` production UI across desktop (`1280x800`) and mobile (`375x812`) viewports (`/`, `/r/[slug]`, `/embed`) and ran mobile Lighthouse (`100` Perf / `100` A11y / `100` Best Practices / `100` SEO on `/`; `100/100/100/91` on `/r/[slug]`).
**Learned:**
- Under Next.js 16 `cacheComponents: true`, `GET` route handlers reading only `process.env` compile as static (`○`) unless `await connection()` is called; similarly, dynamic `process.env`-backed `fs` paths in `store.ts` trigger Turbopack whole-project tracing warnings unless annotated with `/*turbopackIgnore: true*/`.
**Stuck on:**
- Still awaiting GitHub remote setup, Vercel deployment with live Neon Postgres + Resend + OpenAI keys, live deployment screenshots/demo video (`README.md`), and 3 real customer interviews (`CUSTOMER_CONVERSATIONS.md`).
**Tomorrow:**
- Push repository to GitHub, deploy to Vercel with production env vars, capture live screenshots + demo video, and conduct customer conversations.

## Day 4 — YYYY-MM-DD
**Hours worked:** 0 (Upcoming)
**Shipped today:** [TODO: Log Day 4 work and commit on calendar day 4]
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

## Day 5 — YYYY-MM-DD
**Hours worked:** 0 (Upcoming)
**Shipped today:** [TODO: Log Day 5 work and commit on calendar day 5]
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

## Day 6 — YYYY-MM-DD
**Hours worked:** 0 (Upcoming)
**Shipped today:** [TODO: Log Day 6 work, record demo video, take screenshots, finalize RETRO.md]
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** Submit final GitHub repo + live Vercel URL before 11:59 PM IST deadline.

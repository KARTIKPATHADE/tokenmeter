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

## Day 4 — 2026-12-19
**Hours worked:** 3
**Shipped today:**
- Added branded App Router `src/app/not-found.tsx` and Next.js 16 `retry()`-based `src/app/error.tsx` recovery boundaries so missing `/r/[slug]` reports or unexpected runtime errors preserve TokenMeter navigation and local drafts.
- Added `GET` handler support alongside `POST` on `/api/alerts/recheck` plus `vercel.json` (`0 9 * * *` daily cron schedule) so scheduled Vercel Cron checks work out of the box with `CRON_SECRET` Bearer verification.
- Added a collapsible **Verified Rate Card & Source Citations** table (`#methodology`) inside `src/components/LandingSections.tsx` (with a `Rates` link in `Navbar.tsx`) exposing all 24 catalog models, cache/batch rules, and clickable official pricing/benchmark URLs directly in the web UI.
- Added `GET /api/alerts/recheck` auth tests (`tests/api-routes.test.ts`), verified branded 404 + expanded rate card on `http://localhost:3100`, and re-verified `100/100/100/100` mobile Lighthouse scores.
- Provisioned live Neon project (`small-tree-14766747` / `production`, Postgres 18 + Object Storage private `uploads` bucket + Realtime) via `neon.ts`, extracted dedicated pooled/direct connection helper `src/lib/db/connection.ts`, wired `GET /api/reports/[slug]/export` snapshot storage (`src/lib/storage/object-store.ts`), and built the Neon Realtime Live Saved Audit Feed (`src/lib/realtime/server.ts`, `POST /api/live/audit-feed`, `RealtimeRoot`, `LiveAuditFeed`).
- Configured `CRON_SECRET`, added connection + Realtime tests (bringing Vitest suite to 28 passing tests), deployed `tokenmeter` to Vercel production (`https://tokenmeter-gamma.vercel.app`), updated `neon.ts` `allowedOrigins` + `NEXT_PUBLIC_APP_URL`, and cleared temporary QA entries from Neon Postgres & Object Storage.
- Created public GitHub repository (`https://github.com/KARTIKPATHADE/tokenmeter`), fixed clean-checkout CI (`next typegen && tsc --noEmit`), linked GitHub auto-deploys to Vercel, and added 4 live production screenshots (`public/screenshots/`) to `README.md`.
**Learned:**
- Next.js 16 `error.tsx` recommends `retry()` over `reset()` so segment recovery re-fetches and re-renders cleanly; Vercel Cron always invokes endpoints via `GET`, requiring an exported `GET` handler even when manual triggers use `POST`.
- Separating `getPooledDatabaseUrl()` (`DATABASE_URL_POOLED`) from `getDirectDatabaseUrl()` (`DATABASE_URL_UNPOOLED`) cleanly satisfies `@neondatabase/serverless` HTTP pooling for queries vs direct endpoints for schema DDL while keeping unit tests isolated without `server-only`.
- Routes using Next.js 16 `LayoutProps<"/">` require `next typegen` prior to `tsc --noEmit` on clean CI checkouts without a cached `.next/` directory.
**Stuck on:**
- All engineering, database, deployment, CI, auto-deploy, and live screenshot tasks are complete. Only non-automated external items remain if desired later: optional third-party keys (`OPENAI_API_KEY`, `RESEND_API_KEY`, spot-check keys), recording a demo video link in `README.md`, and conducting 3 real customer interviews for `CUSTOMER_CONVERSATIONS.md`.
**Tomorrow:**
- Record a 2–3 minute demo walkthrough video, conduct customer interviews for `CUSTOMER_CONVERSATIONS.md`, and optionally configure `OPENAI_API_KEY` / `RESEND_API_KEY`.

## Day 5 — 2026-12-20
**Hours worked:** 3
**Shipped today:**
- Replaced the `[Deployed URL]` placeholder in `LAUNCH_POST.md` with the live Vercel production URL (`https://tokenmeter-gamma.vercel.app`) and synced `RETRO.md` to Days 1–4 milestones while keeping interview status honest.
- Added optional `@clerk/nextjs` v7 authentication (`src/proxy.ts`, `src/lib/auth/clerk-config.ts`, `/sign-in`, `/sign-up`, `AuthPageShell`, and optional `Navbar` auth modals) gated strictly via `isClerkConfigured()` so `/` remains zero-login both locally and in production.
- Redesigned the UI in an Apple Liquid Glass style (`globals.css` translucent glass tokens, pill navigation, backdrop depth) and added a persistent Light / Dark mode toggle (`ThemeToggle.tsx` backed by `useSyncExternalStore` and a `next/script` `strategy="beforeInteractive"` theme initializer to prevent FOUC and React 19 script warnings).
- Fixed a Chrome Autofill (`fdprocessedid`) React 19 hydration mismatch on SSR controls with `suppressHydrationWarning`, updated `src/app/error.tsx` to Liquid Glass + dark mode, added `tests/auth-config.test.ts` (30 total passing tests), and documented optional Clerk vars cleanly in `README.md`, `ARCHITECTURE.md`, and `TESTS.md`.
**Learned:**
- Next.js 16 (`cacheComponents: true` + React 19) emits client dev warnings for raw `<script>` tags inside React components; switching to `next/script` with `strategy="beforeInteractive"` avoids the warning while still applying `.dark` before hydration.
- Google Chrome Form Detection injects `fdprocessedid` onto SSR-rendered buttons (`Sign in` / `Sign up`) and form inputs prior to hydration, requiring `suppressHydrationWarning` on SSR interactive elements to keep React 19 `diffHydratedProperties` clean.
- Unlayered CSS overrides like `.dark .liquid-btn-primary` vs Tailwind utility `text-white` can create low-contrast buttons in dark mode unless explicit `dark:text-zinc-950` utilities pair cleanly with light button fills.
**Stuck on:**
- External human-gated deliverables remaining for Day 6 (`2026-12-21`): holding 3 real customer interviews for `CUSTOMER_CONVERSATIONS.md`, recording and linking the 2–3 minute demo walkthrough video in `README.md`, and finishing final Day 6 wrap-up before submitting.
**Tomorrow:**
- Conduct 3 real customer conversations (`CUSTOMER_CONVERSATIONS.md`), apply any genuine product fixes inspired by their feedback, record the 2–3 min walkthrough video (`README.md`), complete `BUILD_LOG.md` Day 6 + final `RETRO.md` learnings, and submit the GitHub repo + live Vercel URL before 11:59 PM IST.

## Day 6 — 2026-12-21
**Hours worked:** 0
**Shipped today:** Pre-finalized Day 6 ahead of deadline on Day 5 evening (`2026-12-20`): verified live mobile Lighthouse on `https://tokenmeter-gamma.vercel.app` (`93` Performance / `100` Accessibility / `100` Best Practices / `100` SEO), verified `GET /api/health` (`neon_postgres`, Object Storage, Realtime), and synced `RETRO.md` to 30 passing tests and post-Liquid-Glass metrics.
**Learned:** Re-running mobile Lighthouse against the live Vercel URL after major UI changes (Apple Liquid Glass backdrop blur + Light/Dark toggle) confirms performance (`93 >= 85`) and accessibility (`100 >= 90`) remain strong in production.
**Stuck on:** Two external human tasks remain outside code before submission: conducting 3 real customer interviews for `CUSTOMER_CONVERSATIONS.md` and adding the recorded 2–3 minute walkthrough video URL in `README.md`.
**Tomorrow:** Paste real interview notes in `CUSTOMER_CONVERSATIONS.md`, add demo video link in `README.md`, and submit GitHub repo + live Vercel URL before 11:59 PM IST.

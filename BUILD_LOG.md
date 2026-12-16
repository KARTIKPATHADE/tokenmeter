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

## Day 2 — YYYY-MM-DD
**Hours worked:** 0 (Upcoming)
**Shipped today:** [TODO: Log Day 2 work and commit on calendar day 2]
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

## Day 3 — YYYY-MM-DD
**Hours worked:** 0 (Upcoming)
**Shipped today:** [TODO: Log Day 3 work and commit on calendar day 3]
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...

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

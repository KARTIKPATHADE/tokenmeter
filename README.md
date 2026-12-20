# TokenMeter (by Meterline) — LLM Cost Optimizer

**TokenMeter** is a free, zero-login LLM cost audit web app built for founding engineers, CTOs, and AI leads who want to stop overpaying frontier models for routine API workloads. Describe your workload in plain English (or enter it manually), review AI-inferred assumptions, and get an instant, deterministic breakdown across model downgrades, smart routing, prompt caching, async batch pricing, and Meterline committed capacity—complete with a privacy-stripped public share URL (`/r/[slug]`) and dynamic Open Graph savings card.

- **Live Deployed URL:** https://tokenmeter-gamma.vercel.app
- **Demo Video:** `[TODO: Add 2–3 minute Loom/MP4 walkthrough link]`

## Screenshots

Captured from the live Vercel deployment (`https://tokenmeter-gamma.vercel.app`):

### 1. Plain-English Workload Intake & Benchmark Presets
![TokenMeter Plain-English Intake Workbench](public/screenshots/01-intake-workbench.png)

### 2. Cost Audit Summary & Sequential Optimization Lever Waterfall
![TokenMeter Results Dashboard and Lever Waterfall](public/screenshots/02-results-dashboard.png)

### 3. PII-Stripped Public Share Report (`/r/[slug]`) & JSON Export
![TokenMeter Public Share Report](public/screenshots/03-public-report.png)

### 4. Dynamic 1200×630 Open Graph Savings Card (`/r/[slug]/opengraph-image`)
![TokenMeter Dynamic Open Graph Card](public/screenshots/04-og-preview.png)

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your credentials (note: **all features except live OpenAI parsing, Postgres persistence, and Resend email delivery also run locally via safe fallbacks when keys are omitted**):

| Variable | Required? | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | Optional locally | Server-side key for Plain-English intake (`POST /api/intake`). Falls back gracefully to manual mode if unset. |
| `OPENAI_INTAKE_MODEL` | Optional | Defaults to `gpt-6-luna` (ultra-low-cost structured JSON model). |
| `AI_DAILY_BUDGET_USD` | Optional | Hard daily cap in USD (clamped to max `5.00`; defaults to `4.50`). |
| `AI_INTAKE_DISABLED` | Optional | Set `true` to turn off AI intake entirely and verify deterministic manual mode. |
| `DATABASE_URL` | Optional locally | Primary Neon Postgres connection string (validated via `@neon/env`). Falls back to `.data/store.json` locally if unset. |
| `DATABASE_URL_POOLED` | Optional | Neon PgBouncer `-pooler` connection string preferred for serverless query traffic in `src/lib/db/connection.ts`. |
| `DATABASE_URL_UNPOOLED` | Optional | Direct (non-pooled) Neon Postgres URL used for schema initialization and DDL. |
| `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `S3_BUCKET` | Optional | Neon Object Storage (`uploads` private bucket) credentials for public report JSON snapshots (`GET /api/reports/[slug]/export`). |
| `NEON_REALTIME_URL`, `NEON_REALTIME_SECRET`, `NEXT_PUBLIC_NEON_REALTIME_URL` | Optional | Neon Realtime endpoints & HMAC secret enabling the sealed **Live Saved Audit Feed** on `/`. |
| `RESEND_API_KEY` | Optional locally | Resend API key for transactional report emails (`POST /api/reports`). |
| `RESEND_FROM_EMAIL` | Optional | Verified sender address (defaults to `TokenMeter <onboarding@resend.dev>`). |
| `NEXT_PUBLIC_APP_URL` | Recommended | Canonical production URL used for Open Graph tags and emailed report links. |
| `CRON_SECRET` | Optional | Bearer token protecting `POST /api/alerts/recheck` for scheduled price-change alert runs. |
| `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, etc. | Optional | Provider keys used only if visitors run optional side-by-side live spot-checks (`/api/spot-check`). |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Optional | Enables optional Clerk auth UI (`/sign-in`, `/sign-up`, navbar auth controls). `/` stays zero-login either way. |

### 3. Run locally & verify tests

```bash
npm run dev
```

Run automated verification (same checks enforced by `.github/workflows/ci.yml`):

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### 4. Deploy to Vercel

1. Push this repository to GitHub (`main` branch).
2. Configure `neon.ts` (`preview.realtime.allowedOrigins` for your deployed domain), run `neon deploy`, and add the Neon Postgres, Object Storage, Realtime, `OPENAI_API_KEY`, `RESEND_API_KEY`, `NEXT_PUBLIC_APP_URL`, and `CRON_SECRET` environment variables in Vercel Project Settings -> Environment Variables.
3. Deploy — `reports`, `leads`, `rate_limits`, `daily_ai_usage`, and `audit_feed` tables initialize automatically on first request.

## Decisions (5 Key Trade-Offs)

1. **Sequential lever waterfall ranked by list price first (no double-counting):** We apply `Model Downgrade -> Request Routing -> Prompt Caching -> Batch Pricing` strictly sequentially, ranking Step 1 downgrade candidates by uncached list cost with post-optimization cost as tie-breaker. *Trade-off:* A model with slightly higher output cost but huge cache discounts won't outrank a cheaper uncached small model unless list rates tie—which prevents negative downgrade numbers and keeps every lever bar additive and intuitive.
2. **Explicit user review gate after AI extraction:** Rather than auto-calculating results immediately after calling `POST /api/intake`, TokenMeter populates Step 2 with amber `AI inferred` badges and waits for user confirmation. *Trade-off:* Adds one extra click, in exchange for preventing false savings caused by guessed token lengths.
3. **Strict `gpt-6-luna` JSON Schema + atomic `$4.50/day` Postgres budget gate:** Using OpenAI's cheapest structured model with atomic `UPDATE ... WHERE spent_usd + 0.006 <= 4.50` pre-reservation keeps worst-case spend strictly under `$5/day` without relying on slow external billing webhooks. *Trade-off:* Under heavy concurrent abuse, the intake endpoint degrades to manual mode slightly early (`$4.50` vs `$5.00`), prioritizing cost safety over marginal AI availability.
4. **Custom Tailwind + CSS/HTML bar visualization instead of Recharts/Chart.js:** Shipping bespoke accessible bars and semantic `<table>` comparisons eliminates ~150KB+ of client bundle JS and avoids SVG hydration glitches on mobile Lighthouse checks. *Trade-off:* Less visual animation flair, in exchange for faster TTI and native screen-reader clarity.
5. **Zero-login Neon Postgres + Resend with local `.data/store.json` fallback:** Production uses serverless Neon Postgres and Resend, while omitting env keys locally drops cleanly to disk JSON storage and skipped email dispatch. *Trade-off:* Local fallback isn't multi-region safe (never used in production when `DATABASE_URL` is set), in exchange for zero-friction evaluation by reviewers running `npm run dev` without third-party secrets.

## Required Repository Documentation Index

- Architecture & scaling: [ARCHITECTURE.md](ARCHITECTURE.md)
- Pricing citations: [PRICING_SOURCES.md](PRICING_SOURCES.md)
- Quality tiers & benchmarks: [MODEL_TIERS.md](MODEL_TIERS.md)
- AI intake prompts & schema: [PROMPTS.md](PROMPTS.md)
- Automated test guide: [TESTS.md](TESTS.md)
- Build log: [BUILD_LOG.md](BUILD_LOG.md)
- Retrospective: [RETRO.md](RETRO.md)
- Go-to-market plan: [GTM.md](GTM.md)
- Unit economics: [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md)
- Customer conversations: [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md)
- Landing page copy: [LANDING_COPY.md](LANDING_COPY.md)
- Product metrics: [METRICS.md](METRICS.md)
- Bonus launch post & X thread: [LAUNCH_POST.md](LAUNCH_POST.md)

# System Architecture

## Overview Diagram

```mermaid
flowchart TD
  U["Visitor (Cold from X / HN / Newsletter)"] --> UI["Next.js App Router UI (Client Workbench + localStorage)"]
  UI -->|"Optional plain text (<=1,500 chars)"| IntakeAPI["POST /api/intake"]
  IntakeAPI --> RL1["IP Rate Limiter (10/hr, 20/day)"]
  RL1 --> Cap["Atomic Daily Budget Gate ($4.50/day <= $5 cap)"]
  Cap -->|"Budget OK + Key present"| OpenAI["OpenAI Structured Output (12s timeout, <=900 out tokens)"]
  OpenAI --> Zod["Zod Schema + Catalog Validator"]
  Cap -->|"Cap hit / disabled / timeout / invalid JSON"| Fallback["Graceful Fallback -> Manual Form"]
  Zod -->|"Marked with AI inferred badges"| Review["User Review & Edit Step (before calculation)"]
  UI -->|"Confirmed lines (or Manual Mode)"| Engine["Deterministic Cost Engine (TS, zero AI)"]
  Engine --> Results["Results Dashboard + Waterfall Chart + Top 3 Table"]
  Results -->|"Post-results Lead Form"| ReportsAPI["POST /api/reports"]
  ReportsAPI --> RL2["IP Rate Limiter (5/hr) + Honeypot + Recompute"]
  RL2 --> DB[("Neon Serverless Postgres (reports, leads, rate_limits, daily_ai_usage, audit_feed)")]
  RL2 --> S3[("Neon Object Storage (uploads/reports/*.json)")]
  RL2 --> Realtime["Neon Realtime Sealed Live Feed (/api/live/audit-feed)"]
  RL2 --> Email["Resend Transactional Email"]
  ReportsAPI --> ShareURL["Public Share Page /r/[slug] (email & company stripped)"]
  ShareURL --> Export["JSON Export (/api/reports/[slug]/export)"]
  ShareURL --> OG["Dynamic 1200x630 OG PNG (/r/[slug]/opengraph-image)"]
```

## Data Flow: Plain-English Input to Final Report

1. **Plain-English Intake (Optional AI):** Visitor types up to 1,500 characters (or skips directly to Step 2 with AI turned off). `POST /api/intake` checks per-IP limits (`10/hr`, `20/day`), reserves `$0.006` against the UTC daily `$4.50` ceiling in Postgres, and calls OpenAI with a strict JSON Schema (`max_completion_tokens: 900`, `12s` timeout).
2. **Validation & Explicit Review Gate:** Server parses and validates JSON against `LlmIntakeResponseSchema` and cross-checks every `providerId`/`modelId` against `MODEL_CATALOG`. On any error, timeout, cap hit, or disabled state, the client displays a clear notice and keeps the manual form ready. On success, extracted lines populate Step 2 with amber `AI inferred` tags — **no cost math runs until the user reviews and clicks Confirm**.
3. **Deterministic Cost Waterfall:** `calculateWorkloadReport()` computes baseline spend and applies optimization levers strictly in order so savings never double-count:
   `Current Baseline` -> `1. Model Downgrade` -> `2. Smart Request Routing` -> `3. Prompt Caching` -> `4. Async Batch Pricing` -> `5. Meterline +20% Committed Capacity`.
4. **Results & Conditional Lead Capture:** Results display headline monthly/annual figures, a sequential lever chart, per-line Top 3 model tables, and conditional CTAs (`>$1,000/mo` surfaces Meterline architecture calls; `<$50/mo` avoids inventing fake savings and offers price-drop alerts).
5. **Persistence, Object Snapshots & Live Feed:** Submitting `POST /api/reports` validates fields + honeypot, recomputes the report deterministically on the server, persists `reports`, optional `leads`, and anonymized `audit_feed` summaries in Neon Postgres via `src/lib/db/connection.ts` (routing runtime queries to `DATABASE_URL_POOLED` and DDL to `DATABASE_URL_UNPOOLED`, with local `.data/store.json` dev fallback if Postgres env vars are unset), uploads a sanitized JSON snapshot to Neon Object Storage (`uploads` bucket, downloadable via `GET /api/reports/[slug]/export`), emails the link via Resend, and returns `/r/[slug]` alongside `txid` so Neon Realtime subscribers update the home page live audit feed cleanly. `getPublicReportBySlug()` and public snapshots exclude `email` and `companyName` completely.

## Why We Chose This Stack

- **Next.js 16 (App Router) + TypeScript:** Gives us server-side Route Handlers (`OPENAI_API_KEY`, `RESEND_API_KEY`, and `DATABASE_URL` stay strictly off the client bundle), dynamic metadata + `next/og` (`ImageResponse`) PNG generation out of the box, and static-shell streaming with Cache Components for fast mobile Lighthouse scores. An Apple Liquid Glass visual system with a FOUC-safe Light/Dark mode toggle (`ThemeToggle` + `next/script` `beforeInteractive`) keeps desktop and mobile views crisp, while `src/proxy.ts` gates optional `@clerk/nextjs` routes behind `isClerkConfigured()` so `/` remains zero-login.
- **Tailwind CSS + custom SVG/HTML charts:** Eliminates heavy client charting libraries (~150KB+ JS) so mobile Performance stays high while maintaining full ARIA/table accessibility.
- **Neon Serverless Postgres, Object Storage, Realtime & Resend:** Stateless HTTP Postgres (`@neondatabase/serverless`) routed through `src/lib/db/connection.ts` avoids cold-start TCP pool exhaustion, S3-compatible Neon Object Storage (`uploads`) backs immutable JSON exports, Neon Realtime streams anonymized saved audits over sealed WebSocket queries, and Resend sends crisp transactional links cleanly.
- **OpenAI Structured Outputs (`gpt-6-luna` default) + Zod:** Keeps per-intake cost around `$0.0006` while guaranteeing schema compliance or clean fallback.

## How We Keep LLM Cost and Latency Bounded

1. **Hard Daily Spend Ceiling (`$4.50/day`, strictly below `$5.00`):** Before every OpenAI request, `reserveDailyAiBudget()` performs an atomic conditional `UPDATE` in Postgres (`WHERE spent_usd + 0.006 <= 4.50 AND request_count + 1 <= 750`). Even under concurrent bursts, total daily spend cannot cross `$4.50`. Once OpenAI replies, `reconcileDailyAiBudget()` adjusts the reservation to exact token usage.
2. **Input/Output Token Bounds & Timeouts:** Inputs are capped at `1,500` chars (`IntakeRequestSchema`), completions at `900` tokens, and requests abort at `12,000 ms`.
3. **Two-Window IP Rate Limiting:** `/api/intake` enforces `10/hr` and `20/day` per IP; `/api/reports` enforces `5/hr` per IP plus an invisible honeypot field (`website`).
4. **Graceful Degradation:** When the cap is reached (`503`), rate limit trips (`429`), or OpenAI fails/times out, the API returns `{ fallback: true, reason, message }` and the UI seamlessly guides the user into the deterministic manual builder.

## Scaling to 10,000 Reports a Day

- **Move Rate Limits & Daily Budget Counters to Upstash Redis:** At 10k reports/day (~7 req/min average, ~10x bursts), hot-row updates on `daily_ai_usage` in Postgres become lock-contended; atomic `INCRBYFLOAT` + TTL keys in Redis handle 10k+ ops/sec with sub-5ms overhead.
- **Cache Common Plain-English Intakes & Presets:** Hash normalized descriptions (`SHA-256`) in Redis (`24h` TTL) so repeated examples/viral tweet copy-pastes skip OpenAI entirely.
- **Async Email Queue + Pre-generated OG Caching:** Offload Resend delivery to a background queue (e.g. Upstash QStash / Vercel Queues) so `POST /api/reports` returns `<100ms`, and add `Cache-Control: public, immutable, max-age=31536000` on `/r/[slug]/opengraph-image` since report snapshots are immutable by `slug`.
- **Database Partitioning & Read Replicas:** Add an index on `leads(created_at, monthly_savings_usd)` for sales routing and archive stale anonymous reports after 180 days.

# Go-To-Market Plan (`TokenMeter`)

## Target User

**Founding Engineers, CTOs, or Staff ML/Platform Engineers at Seed to Series B B2B SaaS startups** (10–80 employees) spending **$2,500–$30,000/month** on LLM APIs. At this stage, there is no dedicated FinOps team yet, and one senior engineer owns both feature shipping and cloud/API bills.

## Trigger Moment

They need TokenMeter immediately after one of three moments:
1. A monthly OpenAI or Anthropic invoice jumps 2–4x following a feature launch or enterprise pilot, triggering a Slack ping from the founder or finance controller.
2. They ship a high-volume background workflow (ticket tagging, lead enrichment, evals, PDF extraction) onto the same frontier flagship model they already wired into their chatbot at day one.
3. Board prep or runway planning forces them to explain AI gross margins (`COGS` per customer).

They search Google/X for phrases like `"reduce OpenAI API bill"`, `"prompt caching calculator"`, `"LLM model routing savings"`, or `"GPT vs Claude vs Gemini cost comparison"`.

## Where They Spend Time Online

- **Communities & Forums:** Hacker News (`Show HN`, FinOps/LLM threads), r/LocalLLaMA, r/SaaS, Latent Space Discord, AI Engineer Discord, and MLOps Community Slack.
- **Newsletters:** *Ben's Bites*, *TLDR AI*, *Latent Space*, *Pragmatic Engineer* (Gergely Orosz), and *Simon Willison's Weblog*.
- **X / Twitter Lists:** AI infrastructure builders, indie SaaS founders sharing real Stripe/OpenAI spend screenshots, and FinOps/devtools accounts.

## Getting the First 100 Users in 30 Days ($0 Paid Budget)

1. **Launch a "Show HN" & X Tear-Down Thread (Days 1–7 — Target: 45 users):** Publish a concrete case study auditing three realistic SaaS patterns (support bot, nightly ticket tagger, RAG copilot) using TokenMeter's live share URLs (`/r/[slug]`) and OG savings cards. Link directly to `MODEL_TIERS.md` and `PRICING_SOURCES.md` so skeptical engineers can verify every number.
2. **20 Cold Audits for Visible Builders (Days 7–21 — Target: 30 users):** Identify 20 startups posting about high API bills or AI feature launches in AI Engineer Discord, r/SaaS, and X. Run their approximate stack through TokenMeter, send a private `/r/[slug]` breakdown link without pitching Meterline aggressively, and ask what felt accurate or off.
3. **Founder Newsletter & Guest Tool Mentions (Days 14–30 — Target: 25 users):** Pitch *TLDR AI* and *Ben's Bites* "Tool of the Day" with a crisp one-liner ("Free deterministic calculator that audits LLM downgrade, caching, batch, and routing savings without double-counting"), plus embed TokenMeter in a companion blog post comparing non-stacking cache vs. batch pricing rules.

## Unfair Distribution Channel Only Meterline Can Use

**Anonymized Gateway Benchmark Reports & Customer Telemetry:** Because Meterline operates a production routing gateway and committed-capacity pool, only Meterline has live empirical distribution data on what percentage of real production chat/RAG traffic routes safely to small models without quality complaints, and which API spend bands correlate with committed-capacity ROI. Publishing quarterly *"State of LLM API Waste"* benchmarks—linking directly into TokenMeter so teams can benchmark their own workload against real anonymized peer percentiles—creates a high-trust acquisition flywheel no generic spreadsheet calculator can replicate.

## What Good Week-1 Numbers Look Like

- **250+ unique visitors** from Show HN / X / Discord referrals
- **100+ completed calculations** (`>=40%` intake-to-calculation completion)
- **25+ saved or shared reports** (`>=25%` of calculated reports generate a `/r/[slug]` link)
- **4+ high-savings leads (`>$1,000/mo` savings)** requesting a Meterline architecture call

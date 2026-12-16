# Landing Page Copy (`TokenMeter`)

## Hero Headline (8 words — limit: 10 words or fewer)
Stop overpaying frontier models for routine API calls.

## Subheadline (20 words — limit: 25 words or fewer)
Paste your LLM workload in plain English. Get instant model downgrade, caching, batch, and routing savings backed by real pricing.

## Primary CTA Copy
Audit My LLM Spend

## Social Proof Block *(Mocked for pre-launch preview)*

> **[Mocked — Pre-Launch Sample Testimonials]**
>
> 1. *"We thought prompt caching was our only lever, then saw our nightly classification job was burning $1,900/mo on a frontier model."* — **Engineering Lead, B2B SaaS (Series A)** *(Mocked)*
> 2. *"Having an honest 'don't bother migrating for $18/mo' warning on our small webhook made us trust the $2,400/mo savings on our support bot."* — **Founder, DevTools Startup (Seed)** *(Mocked)*
> 3. *"Dropped the shareable link straight into our Monday sprint review—everyone immediately agreed on the routing split."* — **Staff ML Engineer, Fintech (Series B)** *(Mocked)*

## FAQ (5 Questions)

1. **Is my data stored?**
   Your workload form stays in your browser's `localStorage` while you edit. If you use Plain-English intake, your short description is sent over HTTPS to extract structured fields and is not persisted. We only save a report to Postgres when you click **Email & Create Shareable URL**, and your email and company name are automatically stripped from the public `/r/[slug]` link.

2. **How accurate is this?**
   Every token rate, prompt-cache multiplier, and 50% async batch discount traces directly to official provider pricing pages verified on December 16, 2026 (documented in `PRICING_SOURCES.md`). Quality tier placements trace to public benchmarks such as Artificial Analysis, GPQA Diamond, and SWE-bench (`MODEL_TIERS.md`). Real bills can still vary slightly with exact tokenizer ratios and cache TTL hit rates.

3. **Why don't you double-count prompt caching and model downgrades?**
   Many calculators add caching savings on your old flagship model on top of switching to a cheaper model. TokenMeter runs a strict sequential waterfall: Model Downgrade -> Smart Request Routing -> Prompt Caching (at the recommended target models' real rates) -> Batch Pricing, so the lever breakdown always equals your actual net savings.

4. **Do I have to connect my OpenAI or Anthropic API keys?**
   No. TokenMeter never asks for your production API keys, billing credentials, or login. You can describe your workload in plain English or fill the manual form in under 30 seconds.

5. **What happens if the AI parser is turned off or hits its daily limit?**
   AI is strictly optional and used only to pre-fill form fields from plain English. All cost math, quality tier filtering, charts, and recommendations run deterministically in TypeScript, so the manual calculator works 100% identically with AI turned off.

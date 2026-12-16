# Unit Economics (`TokenMeter` -> `Meterline`)

## What a Converted Customer Is Worth

Meterline sells two monetizable layers to teams graduating from TokenMeter:
1. **Committed-Use API Capacity Resale:** Meterline buys bulk reserved throughput from upstream providers at wholesale discounts (assumed ~30%–35% below standard list) and passes a flat **20% discount off list price** to customers, capturing a **10%–15% net gross margin spread** (midpoint **12.5%**).
2. **Managed Routing Gateway Fee:** Optional **$199/month** platform fee for automated semantic routing, prompt caching headers, and fallback reliability.

Consider a typical qualified TokenMeter high-savings lead spending **$6,000/month** before optimization:
- TokenMeter self-serve optimizations cut their list spend by ~60% to **$2,400/month** (`optimisedMonthlySpend`).
- Meterline's 20% committed discount brings their bill down to **$1,920/month**.
- Meterline earns: `12.5% * $2,400 = $300/month` spread + `$199/month` gateway fee = **$499/month gross profit** (**$5,988/year**).
- Assuming an **18-month average customer lifetime** (gross retention ~94.5%/month) with `$150` onboarding support cost:
  - **Gross LTV per converted customer:** `($499 * 18) - $150 = $8,832`.

*(Conservative blended target: if 50% of customers take capacity-only at $300/mo gross profit and 50% take capacity + gateway at $499/mo, blended gross profit is **$400/month** and blended LTV is **$7,050**.)*

## Customer Acquisition Cost (CAC) by GTM Channel

- **Organic Content / Show HN / Newsletter Mentions:** Founder/engineer time (~15 hrs/month valued at `$100/hr` = `$1,500`) + OpenAI intake & hosting (`~$40/month`). Generating 150 calculations and 3 paying customers/month yields **$513 CAC**.
- **20 Targeted Outbound Audits / Month:** ~10 hrs/month (`$1,000`) + 3 sales engineering calls (`$450`) -> 2 paying customers/month = **$725 CAC**.
- **Meterline Telemetry Benchmark Reports (Proprietary Channel):** ~8 hrs/quarter (`$267/month` amortized) driving 4 paying customers/month = **$67–$150 effective CAC** once live.
- **Blended Target CAC (including sales-assist call time):** **~$650 per paying customer**, giving an **LTV:CAC ratio of ~10.8x** (`$7,050 / $650`) and **<2-month payback**.

## Conversion Funnel Needed to Break Even / Stay Profitable

Working from **1,000 completed TokenMeter reports/month**:
- Assume **30%** (`300`) have `>$1,000/mo` savings (qualified ICP).
- **Email/Report Save Rate:** **25%** of all reports save -> `75` qualified high-savings leads saved.
- **Report -> Call Booked Rate:** **15%** of qualified saved leads book a 15-min review = **11 calls/month**.
- **Call -> Paying Customer Rate:** **35%** close rate = **~4 new paying customers/month** (`0.4%` end-to-end report-to-customer conversion).
- At `$400/mo` blended gross profit, 4 new customers add `$1,600/mo` gross profit against `~$2,500` total acquisition/sales effort — **profitable within 6 weeks**. Even if funnel rates drop by half (`7.5%` report-to-call and `20%` close = `0.15%` overall), LTV (`$7,050`) still exceeds CAC (`~$1,700`) by **4.1x**.

## Path to $1M ARR in 18 Months

Target: **$1,000,000 ARR = $83,333 MRR**.
At **$480/month average revenue per customer** (blended `$300` capacity margin + `$180` gateway fee equivalent, or `$640/mo` billed gross margin/ARR depending on accounting — using net revenue recognition of `$480/mo` per account):
- **Accounts required:** `$83,333 / $480 ≈ 174 active paying customers` (accounting for ~5%/month logo churn, we need ~220 cumulative closed deals over 18 months, averaging **~12 new customers/month**).
- **What must be true:**
  1. **Traffic scale:** ~3,000–4,000 completed reports/month (driven by viral `/r/[slug]` OG sharing on X/Slack + Meterline quarterly waste benchmarks + SEO on `"<model> vs <model> cost"` pages).
  2. **High-savings share:** At least 25%–30% of reports uncover `>$1,000/mo` savings so the Meterline CTA hits an urgent budget problem.
  3. **Seamless onboarding:** Moving from a saved TokenMeter report to Meterline's gateway takes `<15 minutes` (single base-URL swap) so the `35%` call-to-close rate holds as volume scales.

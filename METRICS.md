# Product Metrics (`TokenMeter`)

TokenMeter is a lead-generation and diagnostic product that most teams use a few times a year (after launches, pricing changes, or bill spikes)—not a daily habit app. Therefore, DAU/MAU is the wrong metric to optimize.

## North Star Metric

**Qualified High-Savings Reports Shared or Saved per Week (`QSR/wk`)**
*Definition:* Count of weekly reports identifying `>=$500/month` in verified optimization savings where the visitor either saves the report (capturing an email lead) or shares the public `/r/[slug]` URL.

**Why this metric:** It captures both sides of TokenMeter's dual mission simultaneously. If we inflate traffic with students running `$2/mo` tests, raw report volume rises without helping Meterline. If we capture emails before showing value, user trust drops. `QSR/wk` only grows when real teams with meaningful LLM spend trust the deterministic math enough to email it to their CFO or paste the `/r/[slug]` link into Slack.

## Three Input Metrics That Drive the North Star

1. **Intake-to-Calculation Completion Rate (`target >= 65%`):** Percentage of visitors who interact with the plain-English box or manual editor and click **Calculate Savings**. Measures whether AI extraction + review + manual fallback creates zero friction.
2. **Qualified Workload Share (`target >= 30%`):** Percentage of calculated reports whose baseline spend is `>=$1,000/month` and identified savings exceed `$500/month`. Measures whether our GTM channels attract actual engineering buyers rather than hobby traffic.
3. **Result-to-Save/Share Rate (`target >= 22%`):** Percentage of completed calculations that convert into a persisted `/r/[slug]` report (with email capture or share link copy). Directly measures trust in the output and the viral loop coefficient.

## What We Would Instrument First

On Day 1 after launch (via lightweight privacy-safe server events + PostHog/Vercel Analytics without capturing prompt secrets):
1. `intake_submitted` (`mode: ai | manual`, `fallback_reason` if any)
2. `report_calculated` (`line_count`, `current_spend_band`, `savings_band: high | moderate | minimal`, `is_already_efficient`)
3. `report_saved` (`has_email`, `wants_call`, `wants_price_alerts`, `savings_band`)
4. `public_report_viewed` (`slug`, `referrer_domain` — tracks viral loop expansion per shared link!)

## What Number Would Make Us Change Direction

1. **If Result-to-Save/Share Rate falls below `8%` across 200+ high-savings reports:** Users don't trust our numbers enough to put their name behind a link in Slack. *Action:* Add inline benchmark breakdowns, CSV console import (so users don't guess token counts), and side-by-side live prompt spot-checks.
2. **If `wants_call` rate on `>$1,000/mo` saved leads drops below `5%`:** Teams want the free downgrade/caching advice but see no reason to talk to Meterline. *Action:* Shift Meterline's pitch inside the high-savings card from "20% capacity discount" to "Zero-code automatic routing SDK — capture these savings in 5 minutes without rewriting prompts."
3. **If AI intake fallback rate exceeds `25%` due to schema failures or latency:** Users are hitting friction before seeing results. *Action:* Replace free-text LLM extraction with guided template chips + regex heuristic pre-parser backed by an optional AI polish pass.

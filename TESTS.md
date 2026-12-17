# Automated Tests (`TESTS.md`)

All automated tests run via **Vitest** (`vitest.config.mts`) in Node with zero external API keys or network calls required.

## How to Run

```bash
npm test
```

Full CI verification (lint + TypeScript + tests):

```bash
npm run lint && npm run typecheck && npm test
```

## Test Inventory (18 Tests Total)

### 1. Deterministic Cost Engine — `tests/cost-engine.test.ts` (8 tests)

1. **`calculates exact baseline monthly spend from published per-token rates`**
   Verifies raw monthly token math on `gpt-6.3-astra` (40k requests × 3,200 input tokens × $8/1M + 40k × 450 output tokens × $40/1M = `$1,744.00`).
2. **`never double-counts savings across downgrade, routing, caching, and batch`**
   Proves the strict additive invariant `downgradeSavings + routingSavings + cachingSavings + batchSavings === currentMonthlyCost - optimisedMonthlyCost` and verifies caching savings are computed on the post-downgrade target model rather than the replaced flagship rate.
3. **`enforces quality tier guardrails for frontier and complex code tasks`**
   Ensures `must_stay_frontier` keeps `recommendedModel` in Tier 1, and `cheapest_that_works` refuses to assign Tier 3 tiny models to `code_generation`.
4. **`skips prompt caching when prefix is below minimum cache block or model lacks cache support`**
   Verifies a 250-token prefix on `gpt-6.2-sol` (below 1,024 minimum) and a model without a cache tier (`llama-3.2-3b-instruct`) both return `$0` caching savings with clear diagnostic notes.
5. **`does not stack batch and caching on non-stacking Groq models`**
   Verifies Groq's non-stacking rule (`supportsBatchAndCacheStacking = false`) prevents simultaneously claiming 50% batch and 50% cache discounts on the same tokens while preserving exact additive decomposition.
6. **`suppresses routing savings when line already runs on a Tier 3 small model`**
   Ensures a workload already on `gpt-6-luna` (Tier 3) produces `$0` routing savings and `routerCompanionModel = null`.
7. **`flags minimal (<$50/mo) and high (>$1,000/mo) savings bands honestly and applies Meterline 20% only on optimized spend`**
   Tests both `<$50/mo` honest reporting (`isAlreadyEfficient: true`, `savingsBand: "minimal"`) and `>$1,000/mo` high-savings Meterline callout (`meterlineAdditionalMonthlySavings === 0.20 * optimisedMonthlySpend`).
8. **`includes at least 6 providers with flagship, mid_tier, and smallest models in each`**
   Audits `MODEL_CATALOG` across all 7 configured providers to guarantee full flagship/mid-tier/smallest coverage.

### 2. LLM Output Validation & Abuse Guards — `tests/llm-intake.test.ts` (5 tests)

9. **`accepts valid structured JSON from LLM and preserves inferredFields`**
   Exercises `validateAndNormalizeIntakeOutput()` on a multi-line payload and confirms `inferredFields` and share normalization pass cleanly.
10. **`rejects malformed non-JSON LLM output cleanly`**
    Confirms prose/broken JSON returns `{ ok: false }` instead of throwing or crashing the intake route.
11. **`rejects unknown modelId or mismatched providerId/modelId pair`**
    Verifies hallucinated model IDs (`"gpt-99-hallucinated"`) and cross-provider mismatches (`anthropic` + `gpt-6.3-astra`) fail validation deterministically.
12. **`rejects out-of-range numbers and invalid taskType enum values`**
    Verifies negative `requestsPerMonth` and `repeatedPrefixShare > 1` are blocked by Zod schema validation.
13. **`enforces intake length limits and lead honeypot abuse guard`**
    Verifies `IntakeRequestSchema` rejects inputs > 1,500 chars and `SaveReportRequestSchema` rejects bot submissions with a non-empty `website` honeypot field.

### 3. Console CSV Usage Import — `tests/csv-import.test.ts` (3 tests)

14. **`parses an OpenAI-style multi-day CSV export and scales to a 30-day monthly run rate`**
    Verifies CSV aggregation across models and automatic 30-day normalization from partial multi-day exports.
15. **`parses an Anthropic-style CSV export including cache_read_input_tokens`**
    Verifies Anthropic token/cache column mapping and accurate `repeatedPrefixShare` inference.
16. **`rejects empty or invalid CSV missing required columns`**
    Confirms graceful error feedback when uploaded CSV files lack model or token columns.

### 4. Live Spot-Check & Price-Change Alerts — `tests/bonus-features.test.ts` (2 tests)

17. **`enforces 400-char prompt limit and valid catalog model IDs on SpotCheckRequestSchema`**
    Verifies tight character bounds (`<= 400`) and strict catalog validation on live spot-check requests.
18. **`flags price-alert subscribers when monthly savings shift by >= $5 and skips unchanged stacks`**
    Exercises `evaluatePriceChangeAlerts()` to ensure price-drop re-evaluation detects `>= $5/mo` deltas without spamming unchanged subscribers.

# Model Quality Tiers by Task Type

TokenMeter groups models into three deterministic capability tiers per task type (`Tier 1 = Frontier`, `Tier 2 = Balanced / Workhorse`, `Tier 3 = Fast / Small`) in `src/lib/models/catalog.ts` and `src/lib/models/tiers.ts`.

## Eligibility Rules (Quality Requirement -> Max Allowed Tier)

| User Quality Requirement | `chat`, `classification`, `summarisation`, `rag_qa` | `code_generation`, `agentic` |
| --- | --- | --- |
| `must_stay_frontier` | Tier 1 only | Tier 1 only |
| `good_enough` | Tier 1 or Tier 2 | Tier 1 or Tier 2 |
| `cheapest_that_works` | Tier 1, 2, or 3 | **Tier 1 or Tier 2 floor** |

**Judgment call #1 (Tier 2 floor for complex coding/agentic):** Even when a user chooses `"cheapest that works"`, `code_generation` and `agentic` workloads require at least Tier 2 reliability. In multi-file patches and multi-step tool-use loops, 3B–20B Tier 3 models exhibit much higher retry/hallucinated-tool rates, which erases per-token savings in production.

**Judgment call #2 (DeepSeek V4 Pro placement):** DeepSeek V4 Pro scores ~77–80% on SWE-bench Verified and ~90.1% on GPQA Diamond, putting it in Tier 1 parity for `classification` and `summarisation`. On `agentic` and `code_generation`, however, Artificial Analysis Intelligence Index (~50–53) trails GPT-6.3 Astra (~64), Claude Fable 5.2 (~65), and Gemini 4 Neon (~62), so we place DeepSeek V4 Pro in **Tier 2** for coding/agentic/chat/RAG rather than claiming blind Tier 1 equivalence on the hardest frontier loops.

**Judgment call #3 (Off-peak scheduling constraint):** `deepseek-flash-offpeak` offers identical weights at 50% off peak rates, but is only marked eligible when `batchEligibleShare >= 0.99` (traffic can tolerate scheduling outside Mon–Fri peak UTC windows).

## Tier Matrix & Benchmark Citations

| Model | Chat | Classif. | Summ. | Code Gen | RAG/Q&A | Agentic | Primary Benchmark / Evidence Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Claude Fable 5.2** | T1 | T1 | T1 | T1 | T1 | T1 | Artificial Analysis Index ~65 (#1 tier); top Terminal-Bench & visual coding — https://artificialanalysis.ai/leaderboards/models |
| **GPT-6.3 Astra** | T1 | T1 | T1 | T1 | T1 | T1 | Artificial Analysis Index ~64; GPQA Diamond ~96.6%; Terminal-Bench 71–85% — https://artificialanalysis.ai/leaderboards/models |
| **Claude Opus 5.5** | T1 | T1 | T1 | T1 | T1 | T1 | Artificial Analysis Index ~57–59; frontier long-horizon enterprise reasoning — https://claude.com/pricing |
| **Gemini 4 Carbon** | T1 | T1 | T1 | T1 | T1 | T1 | Artificial Analysis Index ~60; GPQA Diamond ~96.5%–97% — https://ai.google.dev/gemini-api/docs/pricing |
| **Gemini 4 Neon** | T1 | T1 | T1 | T1 | T1 | T1 | Artificial Analysis Index ~62; SWE-bench Verified subset ~86–88% — https://artificialanalysis.ai/leaderboards/models |
| **GPT-6.2 Sol** | T1 | T1 | T1 | T2 | T1 | T2 | Artificial Analysis Index ~57; >90% frontier retention on chat/RAG, slight step below Astra on deep repos — https://openai.com/api/pricing/ |
| **Claude Sonnet 5.5** | T1 | T1 | T1 | T2 | T1 | T2 | Terminal-Bench 4.0 ~70.6%; high-throughput everyday coding & support workhorse — https://claude.com/pricing |
| **DeepSeek V4 Pro** | T2 | T1 | T1 | T2 | T2 | T2 | AA Index ~50–53; SWE-bench Verified 77.4–80.6%; GPQA ~90.1% — https://api-docs.deepseek.com/quick_start/pricing |
| **Gemini 4 Hydrogen** | T2 | T1 | T2 | T2 | T2 | T2 | AA Index ~51–54; GPQA ~96.8%; 180+ tok/s daily driver — https://ai.google.dev/gemini-api/docs/pricing |
| **GPT-6.1 Terra** | T2 | T2 | T2 | T2 | T2 | T2 | AA Index ~51 (Max effort); structured document & visual workflows — https://openai.com/api/pricing/ |
| **Mistral Large 4** | T2 | T1 | T2 | T2 | T2 | T2 | AA Index ~26; 1.05T/52B-active MoE tuned for coding & legal/finance RAG — https://docs.mistral.ai/platform/pricing |
| **DeepSeek V4.1 Flash** | T2 | T2 | T2 | T2 | T2 | T3 | DeepSWE v1.1 ~74.2; strong mid-tier 1M-context reasoning/coding; less reliable for deep multi-step agents — https://api-docs.deepseek.com/quick_start/pricing |
| **Llama 4 Maverick (FP8)** | T2 | T2 | T2 | T2 | T2 | T2 | 400B/17B-active MoE; 1M context open-weight balanced workhorse — https://www.together.ai/pricing |
| **Qwen 3.8 27B (Groq)** | T2 | T2 | T2 | T2 | T2 | T2 | Balanced open-weight reasoning/coding on Groq LPU — https://console.groq.com/docs/models |
| **GPT-OSS 120B (Groq)** | T2 | T2 | T2 | T2 | T2 | T3 | High-speed 120B open-weight for RAG, chat, and single-shot code; T3 on long agent loops — https://console.groq.com/docs/models |
| **Mistral Small 4** | T2 | T2 | T2 | T3 | T2 | T3 | Unified hybrid instruction & routine chat model; T3 on multi-file coding — https://docs.mistral.ai/platform/pricing |
| **Llama 3.3 70B Turbo** | T2 | T2 | T2 | T3 | T2 | T3 | Dense 70B open-weight baseline for chat/RAG/summarisation — https://www.together.ai/pricing |
| **Gemini 3.5 Flash-Lite** | T3 | T3 | T3 | T3 | T3 | T3 | High-volume classification, routing, and short-answer budget model — https://ai.google.dev/gemini-api/docs/pricing |
| **Claude Haiku 5.5** | T3 | T3 | T3 | T3 | T3 | T3 | Lowest-latency Claude tier for routing, tagging, and fast extraction — https://claude.com/pricing |
| **GPT-6 Luna** | T3 | T3 | T3 | T3 | T3 | T3 | AA Index ~28–38 (~134 tok/s); built for classification, formatting, and routing — https://openai.com/api/pricing/ |
| **DeepSeek Flash Off-Peak** | T3 | T3 | T3 | T3 | T3 | T3 | Off-peak budget slot for async batch classification/summarisation — https://api-docs.deepseek.com/quick_start/pricing |
| **GPT-OSS 20B (Groq)** | T3 | T3 | T3 | T3 | T3 | T3 | Sub-second 20B open-weight utility classifier — https://console.groq.com/docs/models |
| **Ministral 3 (3B)** | T3 | T3 | T3 | T3 | T3 | T3 | AA TTFT ~1.38s; ultra-fast edge classification & extraction — https://docs.mistral.ai/platform/pricing |
| **Llama 3.2 3B Instruct** | T3 | T3 | T3 | T3 | T3 | T3 | $0.06/M open-weight classifier for simple deterministic tagging — https://www.together.ai/pricing |

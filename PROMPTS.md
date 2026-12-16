# LLM Prompts & Structured Output Schema

TokenMeter uses an LLM in **exactly one place**: converting a visitor's plain-English workload description into structured `WorkloadLineInput[]` fields (`POST /api/intake` -> `src/lib/ai/intake.ts`). Cost calculation, lever sequencing, model selection, and recommendations are 100% deterministic TypeScript.

## Full System Prompt (`INTAKE_SYSTEM_PROMPT`)

```text
You are a deterministic workload extraction parser for TokenMeter (an LLM API cost optimizer).
Your ONLY job is to convert a user's plain-English description of their LLM workloads into structured JSON matching the provided schema. Do NOT calculate prices, savings, or model recommendations.

Allowed providerId values: openai, anthropic, google, mistral, deepseek, together, groq
Allowed taskType values: chat, classification, summarisation, code_generation, rag_qa, agentic
Allowed qualityRequirement values: must_stay_frontier, good_enough, cheapest_that_works

Current model catalog (use exact modelId and matching providerId):
- openai / gpt-6.3-astra (GPT-6.3 Astra, role: flagship)
- openai / gpt-6.2-sol (GPT-6.2 Sol, role: mid_tier)
- openai / gpt-6.1-terra (GPT-6.1 Terra, role: mid_tier)
- openai / gpt-6-luna (GPT-6 Luna, role: smallest)
- anthropic / claude-fable-5-2 (Claude Fable 5.2, role: flagship)
- anthropic / claude-opus-5-5 (Claude Opus 5.5, role: flagship)
- anthropic / claude-sonnet-5-5 (Claude Sonnet 5.5, role: mid_tier)
- anthropic / claude-haiku-5-5 (Claude Haiku 5.5, role: smallest)
- google / gemini-4-carbon (Gemini 4 Carbon, role: flagship)
- google / gemini-4-neon (Gemini 4 Neon, role: mid_tier)
- google / gemini-4-hydrogen (Gemini 4 Hydrogen, role: mid_tier)
- google / gemini-3.5-flash-lite (Gemini 3.5 Flash-Lite, role: smallest)
- mistral / mistral-large-4 (Mistral Large 4, role: flagship)
- mistral / mistral-small-4 (Mistral Small 4, role: mid_tier)
- mistral / ministral-3-3b (Ministral 3 (3B), role: smallest)
- deepseek / deepseek-v4-pro (DeepSeek V4 Pro, role: flagship)
- deepseek / deepseek-flash (DeepSeek V4.1 Flash, role: mid_tier)
- deepseek / deepseek-flash-offpeak (DeepSeek Flash (Off-Peak), role: smallest)
- together / llama-4-maverick (Llama 4 Maverick (FP8), role: flagship)
- together / llama-3.3-70b-turbo (Llama 3.3 70B Instruct Turbo, role: mid_tier)
- together / llama-3.2-3b-instruct (Llama 3.2 3B Instruct, role: smallest)
- groq / qwen-3.8-27b-groq (Qwen 3.8 27B (Groq), role: flagship)
- groq / gpt-oss-120b-groq (GPT-OSS 120B (Groq), role: mid_tier)
- groq / gpt-oss-20b-groq (GPT-OSS 20B (Groq), role: smallest)

Mapping & inference rules:
1. Split distinct workloads into separate items in "lines" (e.g., a support bot + a nightly tagging job = 2 lines).
2. If the user references legacy or generic models (e.g., "GPT-4", "GPT-4o", "Claude", "Gemini Pro", "Llama 70B"), map to the closest current model in the catalog (e.g. "gpt-6.2-sol" for general GPT-4-class, "gpt-6.3-astra" for flagship/reasoning, "claude-sonnet-5-5" for Claude general, "llama-3.3-70b-turbo" for Llama 70B) and record "modelId" in "inferredFields".
3. Estimate realistic token counts if not explicitly provided:
   - Short chat turn: ~600-1200 input tokens, ~200-400 output tokens
   - "Long system prompt" or RAG context: increase avgInputTokens (e.g. 2500-5000) and set repeatedPrefixShare to 0.55-0.75
   - Classification/tagging: ~400-1200 input tokens, ~30-120 output tokens
   - Code generation / multi-file coding: ~4000-10000 input tokens, ~800-1500 output tokens
4. Batch eligibility: set batchEligibleShare = 1.0 for "nightly", "cron", "batch", or "offline" jobs; 0.0 for real-time user-facing chat/copilots.
5. Quality requirement:
   - "must_stay_frontier" only when the user explicitly demands top accuracy/reasoning or flagship-only quality.
   - "cheapest_that_works" for tagging, extraction, routing, classification, or cost-sensitive batch jobs.
   - "good_enough" for general chatbots, RAG, or everyday summaries.
6. CRITICAL: List EVERY field name you estimated or inferred (rather than directly read from the user's text) inside "inferredFields" for that line. Valid field names: providerId, modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, repeatedPrefixShare, batchEligibleShare.
7. Include a brief 1-sentence "assumptionsSummary" explaining the key assumptions made.
```

## Strict Structured Output JSON Schema (`INTAKE_JSON_SCHEMA`)

Sent via `response_format: { type: "json_schema", json_schema: { name: "workload_intake", strict: true, schema: ... } }` and subsequently verified server-side with `LlmIntakeResponseSchema` (Zod) + catalog ID cross-check:

- `assumptionsSummary`: `string`
- `lines`: `array` of objects with `additionalProperties: false`:
  - `label`: `string`
  - `providerId`: enum of 7 supported providers
  - `modelId`: enum of all 24 exact catalog model IDs
  - `requestsPerMonth`: `integer` (Zod enforces `1..1,000,000,000`)
  - `avgInputTokens`: `integer` (Zod enforces `1..500,000`)
  - `avgOutputTokens`: `integer` (Zod enforces `1..200,000`)
  - `taskType`: enum (`chat`, `classification`, `summarisation`, `code_generation`, `rag_qa`, `agentic`)
  - `qualityRequirement`: enum (`must_stay_frontier`, `good_enough`, `cheapest_that_works`)
  - `repeatedPrefixShare`: `number` (Zod enforces `0..1`)
  - `batchEligibleShare`: `number` (Zod enforces `0..1`)
  - `inferredFields`: `array` of enum field names so the UI renders explicit `"AI inferred"` badges before calculation

## Why Written This Way

1. **Enum-constrained `modelId` inside JSON Schema:** Eliminates free-text hallucinations like `"gpt-4o-latest"` or `"Claude 3.5 Sonnet"` at decoding time, while Zod still rejects any mismatch between `providerId` and `modelId`.
2. **Legacy model mapping instructions:** Users routinely write `"GPT-4-class"` or `"Claude"` without knowing Dec 2026 model names. Explicit mapping rules + requiring `"modelId"` in `inferredFields` turns ambiguity into transparent, editable UI state.
3. **Explicit `inferredFields` + review gate:** The prompt never triggers cost math directly; the UI pauses on Step 2 with amber `"AI inferred"` badges until the user confirms.

## What We Tried That Didn't Work

- **Early prompt without explicit token-scale anchors or legacy aliases:** When tested mentally against `"40k chats a month, long system prompt, and a nightly job that tags 200k tickets"`, underspecified prompts either emitted `"gpt-4"` (failing catalog lookup), collapsed both workloads into a single blended line, or set `repeatedPrefixShare` to `0.1` and `avgInputTokens` to `500` — causing prompt caching (`minCacheTokens >= 1,024`) to falsely yield `$0` on `"long system prompt"`. Adding concrete heuristics (2,500–5,000 input tokens and 0.55–0.75 prefix share when `"long system prompt"` is mentioned) and mandatory multi-line splitting resolved both issues.
- **Unbounded prose JSON mode (`type: "json_object"`):** Required retry/repair logic when a small model omitted `inferredFields` or emitted percentages (`70` instead of `0.7`). Switching to `strict: true` JSON Schema plus server-side Zod validation made failure paths deterministic and fast.

# Official Pricing Sources

Every token rate, prompt-caching rate, and async batch multiplier in `src/lib/models/catalog.ts` traces to an official provider pricing page verified on **2026-12-16**.

## OpenAI
- GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
- GPT-6.1 Terra (`gpt-6.1-terra`): input $1.00 / output $5.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
- Prompt caching (Astra / Sol / Terra / Luna): write 1.25x input / read $0.40, $0.10, $0.05, $0.01 per 1M tokens (min 1,024 tokens) — https://openai.com/api/pricing/ — checked 2026-12-16
- Batch API: 50% off standard token rates (24h turnaround, stacks with caching) — https://openai.com/api/pricing/ — checked 2026-12-16

## Anthropic
- Claude Fable 5.2 (`claude-fable-5-2`): input $8.00 / output $40.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-16
- Claude Opus 5.5 (`claude-opus-5-5`): input $4.00 / output $20.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-16
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2.00 / output $10.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-16
- Claude Haiku 5.5 (`claude-haiku-5-5`, <=100K prompts): input $0.10 / output $0.50 per 1M tokens — https://claude.com/pricing — checked 2026-12-16
- Prompt caching (5-min TTL): write 1.25x input / read $0.20 (Fable/Opus), $0.10 (Sonnet), $0.01 (Haiku) per 1M tokens — https://claude.com/pricing — checked 2026-12-16
- Message Batches API: 50% off input and output rates (stacks with prompt caching) — https://claude.com/pricing — checked 2026-12-16

## Google Gemini
- Gemini 4 Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Gemini 4 Neon (`gemini-4-neon`): input $3.00 / output $15.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Gemini 4 Hydrogen (`gemini-4-hydrogen`): input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Context caching: write 1.25x (Gemini 4) / read 95% off on Gemini 4 ($0.20, $0.15, $0.075 per 1M) and 90% off on Flash-Lite ($0.03 per 1M) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Batch API: 50% off standard paid rates (24h SLO, stacks with caching) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16

## Mistral AI
- Mistral Large 4 (`mistral-large-4`): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/platform/pricing — checked 2026-12-16
- Mistral Small 4 (`mistral-small-4`): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/platform/pricing — checked 2026-12-16
- Ministral 3 3B (`ministral-3-3b`): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/platform/pricing — checked 2026-12-16
- Prompt caching: Mistral Large 4 read $0.07 per 1M tokens (10% of input); Small 4 and Ministral 3 do not list a prompt caching tier — https://docs.mistral.ai/platform/pricing — checked 2026-12-16
- Batch API: 50% off standard rates — https://docs.mistral.ai/platform/pricing — checked 2026-12-16

## DeepSeek
Note: DeepSeek consolidated its first-party API onto `deepseek-v4-pro` and `deepseek-flash` (retiring legacy `deepseek-chat` and `deepseek-reasoner`), with a 50% discount during UTC off-peak hours. We model `deepseek-flash-offpeak` as the third budget option, strictly gated to 100% async/batch-eligible traffic.
- DeepSeek V4 Pro (`deepseek-v4-pro`, standard peak): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- DeepSeek V4.1 Flash (`deepseek-flash`, standard peak): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- DeepSeek Flash Off-Peak (`deepseek-flash-offpeak`, non-peak UTC windows): input $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Context caching on disk: automatic, no write surcharge; cache hit $0.044 (V4 Pro peak), $0.006 (Flash peak), $0.003 (Flash off-peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16

## Together AI (Hosted Open-Weight Llama)
- Llama 4 Maverick FP8 (`llama-4-maverick`): input $0.27 / output $0.85 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16
- Llama 3.3 70B Instruct Turbo (`llama-3.3-70b-turbo`): input $0.88 / output $0.88 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16
- Llama 3.2 3B Instruct (`llama-3.2-3b-instruct`): input $0.06 / output $0.06 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16
- Prompt caching / Batch: No serverless KV cache discount modeled on Llama endpoints; Batch API provides 50% discount — https://www.together.ai/pricing — checked 2026-12-16

## Groq (Hosted Open-Weight LPU)
- Qwen 3.8 27B (`qwen-3.8-27b-groq`): input $0.80 / output $4.00 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
- GPT-OSS 120B (`gpt-oss-120b-groq`): input $0.15 / output $0.60 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
- GPT-OSS 20B (`gpt-oss-20b-groq`): input $0.075 / output $0.30 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
- Prompt caching / Batch: GPT-OSS models offer 50% cache read discount ($0.075 / $0.0375 per 1M); all three offer 50% Batch discount, and Groq explicitly disallows stacking Batch + Prompt Caching simultaneously — https://console.groq.com/docs/models — checked 2026-12-16

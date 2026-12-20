# Launch Post & X Thread (`TokenMeter` by Meterline)

## X / Twitter Launch Thread

**1/5**
Most startups pick one frontier LLM at launch and never revisit it.
They send nightly ticket tagging, JSON extraction, and basic FAQ turns to flagship models at $8/$40 per million tokens—and ignore prompt caching & 50% batch discounts.

We built **TokenMeter** (free, zero login) to fix that in 30 seconds:

**2/5**
Paste your workload in plain English (or upload your OpenAI / Anthropic usage CSV).
Instead of guessing raw tokens silently, TokenMeter highlights every AI-inferred field so you can review and tweak assumptions *before* any math runs.

**3/5**
The biggest trap in LLM cost calculators? Double-counting.
You can't claim $800/mo of prompt caching savings on a flagship model you just recommended replacing.
TokenMeter runs a deterministic sequential waterfall:
1. Model downgrade (task-specific quality tiers)
2. Confidence-gated request routing
3. Prompt caching on remaining models
4. Async batch pricing (non-stacking aware)

**4/5**
Every rate links to official Dec 2026 pricing across 7 providers (OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Together Llama, Groq), and every tier placement links to public benchmarks.
If your stack is already under $50/mo savings, it says so honestly instead of inventing fake ROI.

**5/5**
Try it free (no API keys or signup required) and share your public `/r/[slug]` audit card with your team:
https://tokenmeter-gamma.vercel.app

---

## Short Launch Blog Post (Show HN / Dev Newsletter Format)

### Show HN: TokenMeter — Audit your LLM API bill without double-counting levers

Every engineering team I talk to has the same LLM bill story: they wired a frontier flagship model into v1 to move fast, added two background cron jobs six months later, and watched their monthly token spend triple.

I built **TokenMeter** (for Meterline) as a free diagnostic tool that answers one practical question: *"Given my tasks and quality bar, what does my stack cost today vs. properly routed, cached, and batched—and is it actually worth migrating?"*

**Three engineering details I cared about:**
1. **AI only extracts; code does 100% of the math:** Plain-English intake parses descriptions into structured JSON validated by Zod, flags every inferred assumption in amber for manual review, and degrades smoothly to the manual form if AI is disabled or hits its daily budget cap.
2. **Sequential lever waterfall:** Model downgrade runs first, then smart routing (suppressed automatically if you're already on a small model), then prompt caching using each target model's real cache thresholds, then batch discounts (handling providers where batch and cache don't stack).
3. **Honest low-savings guard:** If your workload only saves `$15/mo`, TokenMeter tells you not to waste a sprint migrating and offers optional price-drop alerts instead.

Bloggers and newsletter writers can even embed the mini calculator via one `<script>` tag pointing to `/widget.js`. Feedback from anyone running production OpenAI, Anthropic, Gemini, DeepSeek, Mistral, or Llama workloads is very welcome.

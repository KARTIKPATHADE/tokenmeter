import OpenAI from "openai";
import {
  reconcileDailyAiBudget,
  reserveDailyAiBudget,
} from "../db/store";
import { MODEL_BY_ID, MODEL_CATALOG } from "../models/catalog";
import { WorkloadLineInput } from "../models/types";
import {
  LlmIntakeResponse,
  LlmIntakeResponseSchema,
  PROVIDER_IDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
} from "../schemas/workload";

const MAX_DAILY_BUDGET_USD = Math.min(
  5.0,
  Number(process.env.AI_DAILY_BUDGET_USD || "4.50") || 4.5
);
const RESERVATION_PER_CALL_USD = 0.006;
const MAX_DAILY_AI_REQUESTS = 750;
const OPENAI_TIMEOUT_MS = 12_000;
const MAX_OUTPUT_TOKENS = 900;

export const INTAKE_SYSTEM_PROMPT = `You are a deterministic workload extraction parser for TokenMeter (an LLM API cost optimizer).
Your ONLY job is to convert a user's plain-English description of their LLM workloads into structured JSON matching the provided schema. Do NOT calculate prices, savings, or model recommendations.

Allowed providerId values: ${PROVIDER_IDS.join(", ")}
Allowed taskType values: ${TASK_TYPES.join(", ")}
Allowed qualityRequirement values: ${QUALITY_REQUIREMENTS.join(", ")}

Current model catalog (use exact modelId and matching providerId):
${MODEL_CATALOG.map(
  (m) => `- ${m.providerId} / ${m.id} (${m.name}, role: ${m.role})`
).join("\n")}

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
7. Include a brief 1-sentence "assumptionsSummary" explaining the key assumptions made.`;

export const INTAKE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["lines", "assumptionsSummary"],
  properties: {
    assumptionsSummary: { type: "string" },
    lines: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "label",
          "providerId",
          "modelId",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixShare",
          "batchEligibleShare",
          "inferredFields",
        ],
        properties: {
          label: { type: "string" },
          providerId: { type: "string", enum: [...PROVIDER_IDS] },
          modelId: {
            type: "string",
            enum: MODEL_CATALOG.map((m) => m.id),
          },
          requestsPerMonth: { type: "integer" },
          avgInputTokens: { type: "integer" },
          avgOutputTokens: { type: "integer" },
          taskType: { type: "string", enum: [...TASK_TYPES] },
          qualityRequirement: {
            type: "string",
            enum: [...QUALITY_REQUIREMENTS],
          },
          repeatedPrefixShare: { type: "number" },
          batchEligibleShare: { type: "number" },
          inferredFields: {
            type: "array",
            items: {
              type: "string",
              enum: [
                "providerId",
                "modelId",
                "requestsPerMonth",
                "avgInputTokens",
                "avgOutputTokens",
                "taskType",
                "qualityRequirement",
                "repeatedPrefixShare",
                "batchEligibleShare",
              ],
            },
          },
        },
      },
    },
  },
} as const;

export type IntakeParseValidationResult =
  | {
      ok: true;
      lines: WorkloadLineInput[];
      assumptionsSummary: string;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Validates raw JSON text returned by an LLM against our strict Zod schema
 * AND verifies every modelId/providerId pair exists in our catalog.
 */
export function validateAndNormalizeIntakeOutput(
  rawJsonText: string
): IntakeParseValidationResult {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJsonText);
  } catch {
    return { ok: false, error: "LLM output was not valid JSON." };
  }

  const schemaResult = LlmIntakeResponseSchema.safeParse(parsedJson);
  if (!schemaResult.success) {
    const issue = schemaResult.error.issues[0];
    return {
      ok: false,
      error: `LLM output failed schema validation: ${issue?.path.join(".") || "root"} — ${issue?.message ?? "invalid structure"}`,
    };
  }

  const data: LlmIntakeResponse = schemaResult.data;
  const normalizedLines: WorkloadLineInput[] = [];

  for (let i = 0; i < data.lines.length; i += 1) {
    const line = data.lines[i];
    const catalogModel = MODEL_BY_ID[line.modelId];
    if (!catalogModel) {
      return {
        ok: false,
        error: `LLM output referenced unknown modelId "${line.modelId}".`,
      };
    }
    if (catalogModel.providerId !== line.providerId) {
      return {
        ok: false,
        error: `LLM output paired modelId "${line.modelId}" with wrong providerId "${line.providerId}".`,
      };
    }

    normalizedLines.push({
      id: `ai-line-${i + 1}`,
      label: line.label.trim(),
      providerId: line.providerId,
      modelId: line.modelId,
      requestsPerMonth: line.requestsPerMonth,
      avgInputTokens: line.avgInputTokens,
      avgOutputTokens: line.avgOutputTokens,
      taskType: line.taskType,
      qualityRequirement: line.qualityRequirement,
      repeatedPrefixShare: Math.round(line.repeatedPrefixShare * 100) / 100,
      batchEligibleShare: Math.round(line.batchEligibleShare * 100) / 100,
      inferredFields: Array.from(new Set(line.inferredFields)),
    });
  }

  return {
    ok: true,
    lines: normalizedLines,
    assumptionsSummary: data.assumptionsSummary,
  };
}

export type IntakeExecutionResult =
  | {
      fallback: false;
      lines: WorkloadLineInput[];
      assumptionsSummary: string;
      modelUsed: string;
    }
  | {
      fallback: true;
      reason:
        | "ai_disabled"
        | "daily_cap_reached"
        | "timeout"
        | "invalid_output"
        | "upstream_error";
      message: string;
    };

function estimateCallUsd(
  modelId: string,
  promptTokens: number,
  completionTokens: number
): number {
  const catalogEntry = MODEL_BY_ID[modelId];
  const inputRate = catalogEntry?.inputPer1M ?? 1.0;
  const outputRate = catalogEntry?.outputPer1M ?? 5.0;
  return (
    (promptTokens / 1_000_000) * inputRate +
    (completionTokens / 1_000_000) * outputRate
  );
}

export async function parsePlainEnglishWorkload(
  description: string
): Promise<IntakeExecutionResult> {
  if (process.env.AI_INTAKE_DISABLED === "true") {
    return {
      fallback: true,
      reason: "ai_disabled",
      message:
        "AI intake is currently turned off. Please enter or adjust your workload fields manually below.",
    };
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return {
      fallback: true,
      reason: "ai_disabled",
      message:
        "AI intake is not configured on this server (missing OPENAI_API_KEY). Use the manual workload builder below — all calculations work identically without AI.",
    };
  }

  const budget = await reserveDailyAiBudget(
    RESERVATION_PER_CALL_USD,
    MAX_DAILY_BUDGET_USD,
    MAX_DAILY_AI_REQUESTS
  );
  if (!budget.allowed) {
    return {
      fallback: true,
      reason: "daily_cap_reached",
      message:
        "Today's AI intake safety budget has been reached. Switched to manual entry — you can still calculate full savings immediately.",
    };
  }

  const intakeModel = process.env.OPENAI_INTAKE_MODEL?.trim() || "gpt-6-luna";
  const client = new OpenAI({ apiKey });
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), OPENAI_TIMEOUT_MS);

  try {
    const completion = await client.chat.completions.create(
      {
        model: intakeModel,
        temperature: 0.1,
        max_completion_tokens: MAX_OUTPUT_TOKENS,
        messages: [
          { role: "system", content: INTAKE_SYSTEM_PROMPT },
          { role: "user", content: description },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "workload_intake",
            strict: true,
            schema: INTAKE_JSON_SCHEMA as unknown as Record<string, unknown>,
          },
        },
      },
      { signal: controller.signal }
    );

    const promptTokens = completion.usage?.prompt_tokens ?? 1200;
    const completionTokens = completion.usage?.completion_tokens ?? 400;
    const actualUsd = estimateCallUsd(
      intakeModel,
      promptTokens,
      completionTokens
    );
    await reconcileDailyAiBudget(RESERVATION_PER_CALL_USD, actualUsd);

    const rawText = completion.choices[0]?.message?.content ?? "";
    const validated = validateAndNormalizeIntakeOutput(rawText);

    if (!validated.ok) {
      return {
        fallback: true,
        reason: "invalid_output",
        message:
          "The AI parser returned an unexpected structure and was rejected by schema validation. Please fill or edit your workload fields manually below.",
      };
    }

    return {
      fallback: false,
      lines: validated.lines,
      assumptionsSummary: validated.assumptionsSummary,
      modelUsed: intakeModel,
    };
  } catch (err) {
    await reconcileDailyAiBudget(RESERVATION_PER_CALL_USD, 0);
    const isAbort =
      err instanceof Error &&
      (err.name === "AbortError" ||
        err.message.toLowerCase().includes("abort"));
    if (isAbort) {
      return {
        fallback: true,
        reason: "timeout",
        message:
          "AI extraction timed out after 12 seconds. Switched to the manual workload form so you can continue immediately.",
      };
    }
    return {
      fallback: true,
      reason: "upstream_error",
      message:
        "AI intake is temporarily unavailable. Use the manual workload builder below — all cost calculations run deterministically.",
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
}

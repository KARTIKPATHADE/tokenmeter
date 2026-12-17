import OpenAI from "openai";
import {
  reconcileDailyAiBudget,
  reserveDailyAiBudget,
} from "../db/store";
import { MODEL_BY_ID } from "../models/catalog";
import { LlmModel, ProviderId } from "../models/types";

const MAX_DAILY_BUDGET_USD = Math.min(
  5.0,
  Number(process.env.AI_DAILY_BUDGET_USD || "4.50") || 4.5
);
const SPOT_CHECK_RESERVE_USD = 0.025;
const MAX_DAILY_AI_REQUESTS = 750;
const SPOT_CHECK_MAX_TOKENS = 220;
const SPOT_CHECK_TIMEOUT_MS = 10_000;

export interface SpotCheckModelOutcome {
  modelId: string;
  modelName: string;
  providerName: string;
  status: "ok" | "unconfigured" | "budget_capped" | "error";
  outputText?: string;
  latencyMs?: number;
  inputTokens?: number;
  outputTokens?: number;
  estimatedCallCostUsd?: number;
  message?: string;
}

export interface SpotCheckComparisonResult {
  current: SpotCheckModelOutcome;
  recommended: SpotCheckModelOutcome;
}

const PROVIDER_ENV_KEYS: Record<ProviderId, string> = {
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  google: "GEMINI_API_KEY",
  mistral: "MISTRAL_API_KEY",
  deepseek: "DEEPSEEK_API_KEY",
  together: "TOGETHER_API_KEY",
  groq: "GROQ_API_KEY",
};

const OPENAI_COMPAT_ENDPOINTS: Partial<Record<ProviderId, string>> = {
  mistral: "https://api.mistral.ai/v1/chat/completions",
  deepseek: "https://api.deepseek.com/v1/chat/completions",
  together: "https://api.together.xyz/v1/chat/completions",
  groq: "https://api.groq.com/openai/v1/chat/completions",
};

export function isProviderKeyConfigured(providerId: ProviderId): boolean {
  const envName = PROVIDER_ENV_KEYS[providerId];
  return Boolean(process.env[envName]?.trim());
}

function estimateSingleCallCostUsd(
  model: LlmModel,
  inputTokens: number,
  outputTokens: number
): number {
  return (
    (inputTokens / 1_000_000) * model.inputPer1M +
    (outputTokens / 1_000_000) * model.outputPer1M
  );
}

async function callSingleModel(
  model: LlmModel,
  prompt: string
): Promise<SpotCheckModelOutcome> {
  const envName = PROVIDER_ENV_KEYS[model.providerId];
  const apiKey = process.env[envName]?.trim();

  if (!apiKey) {
    return {
      modelId: model.id,
      modelName: model.name,
      providerName: model.providerName,
      status: "unconfigured",
      message: `${model.providerName} live API key (${envName}) is not configured on this server.`,
    };
  }

  const budget = await reserveDailyAiBudget(
    SPOT_CHECK_RESERVE_USD,
    MAX_DAILY_BUDGET_USD,
    MAX_DAILY_AI_REQUESTS
  );
  if (!budget.allowed) {
    return {
      modelId: model.id,
      modelName: model.name,
      providerName: model.providerName,
      status: "budget_capped",
      message: "Daily AI safety budget reached ($4.50/day cap).",
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SPOT_CHECK_TIMEOUT_MS);
  const startedAt = Date.now();

  try {
    if (model.providerId === "openai") {
      const client = new OpenAI({ apiKey });
      const completion = await client.chat.completions.create(
        {
          model: model.id,
          max_completion_tokens: SPOT_CHECK_MAX_TOKENS,
          temperature: 0.2,
          messages: [{ role: "user", content: prompt }],
        },
        { signal: controller.signal }
      );
      const inputTokens = completion.usage?.prompt_tokens ?? 80;
      const outputTokens = completion.usage?.completion_tokens ?? 120;
      const costUsd = estimateSingleCallCostUsd(model, inputTokens, outputTokens);
      await reconcileDailyAiBudget(SPOT_CHECK_RESERVE_USD, costUsd);

      return {
        modelId: model.id,
        modelName: model.name,
        providerName: model.providerName,
        status: "ok",
        outputText: completion.choices[0]?.message?.content?.trim() || "(empty response)",
        latencyMs: Date.now() - startedAt,
        inputTokens,
        outputTokens,
        estimatedCallCostUsd: costUsd,
      };
    }

    if (model.providerId === "anthropic") {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: model.id,
          max_tokens: SPOT_CHECK_MAX_TOKENS,
          messages: [{ role: "user", content: prompt }],
        }),
        signal: controller.signal,
      });
      if (!resp.ok) {
        throw new Error(`Anthropic HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as {
        content?: Array<{ text?: string }>;
        usage?: { input_tokens?: number; output_tokens?: number };
      };
      const inputTokens = data.usage?.input_tokens ?? 80;
      const outputTokens = data.usage?.output_tokens ?? 120;
      const costUsd = estimateSingleCallCostUsd(model, inputTokens, outputTokens);
      await reconcileDailyAiBudget(SPOT_CHECK_RESERVE_USD, costUsd);

      return {
        modelId: model.id,
        modelName: model.name,
        providerName: model.providerName,
        status: "ok",
        outputText: data.content?.[0]?.text?.trim() || "(empty response)",
        latencyMs: Date.now() - startedAt,
        inputTokens,
        outputTokens,
        estimatedCallCostUsd: costUsd,
      };
    }

    if (model.providerId === "google") {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model.id)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { maxOutputTokens: SPOT_CHECK_MAX_TOKENS, temperature: 0.2 },
          }),
          signal: controller.signal,
        }
      );
      if (!resp.ok) {
        throw new Error(`Gemini HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      const inputTokens = data.usageMetadata?.promptTokenCount ?? 80;
      const outputTokens = data.usageMetadata?.candidatesTokenCount ?? 120;
      const costUsd = estimateSingleCallCostUsd(model, inputTokens, outputTokens);
      await reconcileDailyAiBudget(SPOT_CHECK_RESERVE_USD, costUsd);

      return {
        modelId: model.id,
        modelName: model.name,
        providerName: model.providerName,
        status: "ok",
        outputText:
          data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "(empty response)",
        latencyMs: Date.now() - startedAt,
        inputTokens,
        outputTokens,
        estimatedCallCostUsd: costUsd,
      };
    }

    const compatEndpoint = OPENAI_COMPAT_ENDPOINTS[model.providerId];
    if (!compatEndpoint) {
      await reconcileDailyAiBudget(SPOT_CHECK_RESERVE_USD, 0);
      return {
        modelId: model.id,
        modelName: model.name,
        providerName: model.providerName,
        status: "unconfigured",
        message: "Live spot-check endpoint is not configured for this provider.",
      };
    }

    const resp = await fetch(compatEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model.id,
        max_tokens: SPOT_CHECK_MAX_TOKENS,
        temperature: 0.2,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: controller.signal,
    });
    if (!resp.ok) {
      throw new Error(`${model.providerName} HTTP ${resp.status}`);
    }
    const data = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const inputTokens = data.usage?.prompt_tokens ?? 80;
    const outputTokens = data.usage?.completion_tokens ?? 120;
    const costUsd = estimateSingleCallCostUsd(model, inputTokens, outputTokens);
    await reconcileDailyAiBudget(SPOT_CHECK_RESERVE_USD, costUsd);

    return {
      modelId: model.id,
      modelName: model.name,
      providerName: model.providerName,
      status: "ok",
      outputText: data.choices?.[0]?.message?.content?.trim() || "(empty response)",
      latencyMs: Date.now() - startedAt,
      inputTokens,
      outputTokens,
      estimatedCallCostUsd: costUsd,
    };
  } catch (err) {
    await reconcileDailyAiBudget(SPOT_CHECK_RESERVE_USD, 0);
    return {
      modelId: model.id,
      modelName: model.name,
      providerName: model.providerName,
      status: "error",
      message:
        err instanceof Error
          ? `Live API call failed (${err.message}).`
          : "Live API call timed out or failed.",
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function runLiveSpotCheck(params: {
  prompt: string;
  currentModelId: string;
  recommendedModelId: string;
}): Promise<SpotCheckComparisonResult> {
  const currentModel = MODEL_BY_ID[params.currentModelId];
  const recommendedModel = MODEL_BY_ID[params.recommendedModelId];

  const [current, recommended] = await Promise.all([
    callSingleModel(currentModel, params.prompt),
    callSingleModel(recommendedModel, params.prompt),
  ]);

  return { current, recommended };
}

import { getModelOrFallback, MODEL_BY_ID } from "../models/catalog";
import { getEligibleModelsForTask, getTierLabel } from "../models/tiers";
import {
  LineOptimizationResult,
  LlmModel,
  ModelComparisonOption,
  ProviderId,
  QualityRequirement,
  SavingsBand,
  TaskType,
  WorkloadLineInput,
  WorkloadReportResult,
} from "../models/types";

const METERLINE_COMMITTED_DISCOUNT = 0.2;
const CACHE_HIT_RATE = 0.95;
const CACHE_WRITE_RATE = 0.05;

const COMPANION_SMALL_BY_PROVIDER: Record<ProviderId, string> = {
  openai: "gpt-6-luna",
  anthropic: "claude-haiku-5-5",
  google: "gemini-3.5-flash-lite",
  mistral: "ministral-3-3b",
  deepseek: "deepseek-flash",
  together: "llama-3.2-3b-instruct",
  groq: "gpt-oss-20b-groq",
};

const ROUTING_SPLITS_STANDARD: Record<TaskType, number> = {
  chat: 0.4,
  rag_qa: 0.35,
  summarisation: 0.3,
  classification: 0.5,
  code_generation: 0.2,
  agentic: 0.25,
};

const ROUTING_SPLITS_FRONTIER: Record<TaskType, number> = {
  chat: 0.25,
  rag_qa: 0.2,
  summarisation: 0.15,
  classification: 0.3,
  code_generation: 0.15,
  agentic: 0.15,
};

const ROUTING_RATIONALE: Record<TaskType, string> = {
  chat: "Greetings, FAQ turns, and short acknowledgments route safely to a small model via a semantic intent gate.",
  rag_qa: "Single-chunk factual lookups with high retrieval similarity route to a small model while synthesis stays on the primary model.",
  summarisation: "Short, single-document summaries route to a small model; dense multi-doc digests stay on the primary model.",
  classification: "High-confidence taxonomy labels route to a small model; ambiguous edge cases escalate to the primary model.",
  code_generation: "Docstrings, explanations, and boilerplate snippets route to a small model; multi-file patches stay on the primary model.",
  agentic: "Intermediate status checks, formatting, and tool-output parsing route to a small model; planning steps stay on the primary model.",
};

export function roundUsd(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateStandardMonthlyCost(
  model: LlmModel,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const inputM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputM * model.inputPer1M + outputM * model.outputPer1M;
}

interface CachingCalcResult {
  savings: number;
  note: string | null;
}

function calculateBucketCachingSavings(
  model: LlmModel,
  requestsPerMonth: number,
  avgInputTokens: number,
  repeatedPrefixShare: number,
  trafficShare: number
): CachingCalcResult {
  if (trafficShare <= 0 || repeatedPrefixShare <= 0) {
    return { savings: 0, note: null };
  }

  if (model.cacheReadPer1M === null) {
    return {
      savings: 0,
      note: `${model.name} does not expose a cached-input discount tier on its public rate card.`,
    };
  }

  const prefixTokens = avgInputTokens * repeatedPrefixShare;
  if (prefixTokens < model.minCacheTokens) {
    return {
      savings: 0,
      note: `Repeated prefix (~${Math.round(prefixTokens).toLocaleString()} tokens) is under ${model.name}'s ${model.minCacheTokens.toLocaleString()}-token minimum cache block.`,
    };
  }

  const effectivePrefixRate =
    CACHE_HIT_RATE * model.cacheReadPer1M +
    CACHE_WRITE_RATE * (model.cacheWriteMultiplier * model.inputPer1M);

  const per1MSavings = Math.max(0, model.inputPer1M - effectivePrefixRate);
  if (per1MSavings <= 0) {
    return { savings: 0, note: null };
  }

  const inputM = ((requestsPerMonth * avgInputTokens) / 1_000_000) * trafficShare;
  return {
    savings: inputM * repeatedPrefixShare * per1MSavings,
    note: null,
  };
}

function calculateBucketBatchSavings(
  model: LlmModel,
  bucketListCost: number,
  bucketAfterCacheCost: number,
  batchEligibleShare: number
): number {
  if (batchEligibleShare <= 0 || model.batchDiscount <= 0) {
    return 0;
  }

  if (model.supportsBatchAndCacheStacking) {
    return batchEligibleShare * bucketAfterCacheCost * model.batchDiscount;
  }

  // Non-stacking providers (e.g., Groq): batch applies only if it beats the already-cached rate
  const batchOnlyBucketCost = bucketListCost * (1 - model.batchDiscount);
  const incrementalPerUnit = Math.max(0, bucketAfterCacheCost - batchOnlyBucketCost);
  return batchEligibleShare * incrementalPerUnit;
}

function getRoutingSplit(
  taskType: TaskType,
  qualityRequirement: QualityRequirement
): number {
  if (qualityRequirement === "must_stay_frontier") {
    return ROUTING_SPLITS_FRONTIER[taskType];
  }
  return ROUTING_SPLITS_STANDARD[taskType];
}

function selectCompanionSmallModel(primary: LlmModel): LlmModel {
  const preferredId = COMPANION_SMALL_BY_PROVIDER[primary.providerId];
  const preferred = MODEL_BY_ID[preferredId];
  if (preferred && preferred.id !== primary.id) {
    return preferred;
  }
  return MODEL_BY_ID["gpt-6-luna"];
}

function buildTradeOffText(
  candidate: LlmModel,
  current: LlmModel,
  taskType: TaskType
): string {
  const tier = candidate.tiersByTask[taskType];
  if (candidate.id === current.id) {
    return "Your current model; zero migration effort required.";
  }
  if (tier === 1) {
    return candidate.providerId === current.providerId
      ? "Same provider ecosystem, frontier tier at lower per-token rate."
      : `Cross-provider Tier 1 frontier alternative (${candidate.benchmarkSummary.split(";")[0]}).`;
  }
  if (tier === 2) {
    return "Balanced Tier 2 workhorse; modest drop on hardest edge reasoning for major token savings.";
  }
  return "Fast Tier 3 model optimized for high-volume structured tasks; not ideal for complex multi-step reasoning.";
}

function buildOneSentenceReason(
  current: LlmModel,
  recommended: LlmModel,
  downgradeSavings: number,
  routingSavings: number,
  cachingSavings: number,
  batchSavings: number,
  taskType: TaskType
): string {
  const taskLabel = taskType.replace("_", " ");
  if (recommended.id !== current.id && downgradeSavings >= Math.max(routingSavings, cachingSavings, batchSavings)) {
    return `Switching ${taskLabel} from ${current.name} to ${recommended.name} cuts token rates while meeting your quality bar (${recommended.benchmarkSummary.split(";")[0]}).`;
  }
  if (cachingSavings >= Math.max(routingSavings, batchSavings) && cachingSavings > 0.5) {
    return `Keeping ${recommended.name} and enabling prompt caching on your repeated prefix eliminates redundant input token charges.`;
  }
  if (batchSavings >= routingSavings && batchSavings > 0.5) {
    return `Moving your deferred ${taskLabel} traffic to async batch endpoints captures a 50% token discount without losing quality.`;
  }
  if (routingSavings > 0.5) {
    return `Routing routine ${taskLabel} traffic to a small companion model reserves ${recommended.name} only for harder turns.`;
  }
  return `${current.name} is already near the cost floor for your ${taskLabel} quality and latency constraints.`;
}

function evaluateCandidateStandalone(
  candidate: LlmModel,
  line: WorkloadLineInput
): { uncachedCost: number; optimisedCost: number } {
  const uncachedCost = calculateStandardMonthlyCost(
    candidate,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const { savings: cacheSav } = calculateBucketCachingSavings(
    candidate,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.repeatedPrefixShare,
    1
  );
  const afterCache = uncachedCost - cacheSav;
  const batchSav = calculateBucketBatchSavings(
    candidate,
    uncachedCost,
    afterCache,
    line.batchEligibleShare
  );
  return {
    uncachedCost,
    optimisedCost: Math.max(0, afterCache - batchSav),
  };
}

export function calculateLineOptimization(
  line: WorkloadLineInput
): LineOptimizationResult {
  const currentModel = getModelOrFallback(line.modelId);
  const currentMonthlyCost = calculateStandardMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // Step 1: Model downgrade (choose cheapest eligible model <= currentMonthlyCost)
  const eligible = getEligibleModelsForTask(
    line.taskType,
    line.qualityRequirement,
    line.batchEligibleShare
  );

  const rankedEligible = eligible
    .map((model) => {
      const listCost = calculateStandardMonthlyCost(
        model,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      );
      const standalone = evaluateCandidateStandalone(model, line);
      return { model, listCost, ...standalone };
    })
    .sort((a, b) => {
      if (Math.abs(a.listCost - b.listCost) > 0.01) {
        return a.listCost - b.listCost;
      }
      // Tie-breaker: prefer lower post-optimization cost, then higher quality tier
      if (Math.abs(a.optimisedCost - b.optimisedCost) > 0.01) {
        return a.optimisedCost - b.optimisedCost;
      }
      return a.model.tiersByTask[line.taskType] - b.model.tiersByTask[line.taskType];
    });

  // Never recommend a more expensive list-price model than what they already run
  const cheaperOrEqual = rankedEligible.filter(
    (item) => item.listCost <= currentMonthlyCost + 1e-9
  );
  const bestCandidate = cheaperOrEqual[0];
  const recommendedModel = bestCandidate ? bestCandidate.model : currentModel;

  const afterDowngradeCost = calculateStandardMonthlyCost(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

  // Step 2: Smart request routing (only when recommendedModel is Tier 1 or Tier 2)
  let routerCompanionModel: LlmModel | null = null;
  let routingEasyShare = 0;
  let routingSavings = 0;
  let routingReason =
    "Line already runs on a Tier 3 fast/small model; routing split not applicable.";

  const recommendedTier = recommendedModel.tiersByTask[line.taskType];
  if (recommendedTier < 3) {
    const companion = selectCompanionSmallModel(recommendedModel);
    const companionFullCost = calculateStandardMonthlyCost(
      companion,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    if (companionFullCost < afterDowngradeCost) {
      routerCompanionModel = companion;
      routingEasyShare = getRoutingSplit(line.taskType, line.qualityRequirement);
      const keptShare = 1 - routingEasyShare;
      const afterRoutingCost =
        keptShare * afterDowngradeCost + routingEasyShare * companionFullCost;
      routingSavings = Math.max(0, afterDowngradeCost - afterRoutingCost);
      routingReason = `Assumed ${Math.round(routingEasyShare * 100)}%/${Math.round(keptShare * 100)}% split (${companion.name} / ${recommendedModel.name}): ${ROUTING_RATIONALE[line.taskType]}`;
    } else {
      routingReason = `${recommendedModel.name} is already cheaper than or equal to companion small models on this token ratio.`;
    }
  }

  const keptShare = 1 - routingEasyShare;
  const primaryBucketListCost = keptShare * afterDowngradeCost;
  const companionBucketListCost =
    routerCompanionModel && routingEasyShare > 0
      ? routingEasyShare *
        calculateStandardMonthlyCost(
          routerCompanionModel,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens
        )
      : 0;

  // Step 3: Prompt caching on post-downgrade, post-routing traffic
  const primaryCache = calculateBucketCachingSavings(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.repeatedPrefixShare,
    keptShare
  );
  const companionCache =
    routerCompanionModel && routingEasyShare > 0
      ? calculateBucketCachingSavings(
          routerCompanionModel,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.repeatedPrefixShare,
          routingEasyShare
        )
      : { savings: 0, note: null };

  const cachingSavings = primaryCache.savings + companionCache.savings;
  const cachingNote = primaryCache.note;

  const primaryAfterCacheCost = primaryBucketListCost - primaryCache.savings;
  const companionAfterCacheCost = companionBucketListCost - companionCache.savings;

  // Step 4: Async batch pricing on post-caching traffic
  const primaryBatchSavings = calculateBucketBatchSavings(
    recommendedModel,
    primaryBucketListCost,
    primaryAfterCacheCost,
    line.batchEligibleShare
  );
  const companionBatchSavings =
    routerCompanionModel && routingEasyShare > 0
      ? calculateBucketBatchSavings(
          routerCompanionModel,
          companionBucketListCost,
          companionAfterCacheCost,
          line.batchEligibleShare
        )
      : 0;

  const batchSavings = primaryBatchSavings + companionBatchSavings;

  // Exact additive decomposition
  const totalMonthlySavings =
    downgradeSavings + routingSavings + cachingSavings + batchSavings;
  const optimisedMonthlyCost = Math.max(0, currentMonthlyCost - totalMonthlySavings);

  // Step 5: Meterline flat 20% committed capacity discount on top of optimized spend
  const meterlineAdditionalSavings =
    optimisedMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const meterlineMonthlyCost =
    optimisedMonthlyCost * (1 - METERLINE_COMMITTED_DISCOUNT);

  // Top 3 model options for comparison table (ensure currentModel included if helpful or top 3 eligible)
  const topCandidates = rankedEligible.slice(0, 3);
  const topThreeOptions: ModelComparisonOption[] = topCandidates.map((item) => ({
    modelId: item.model.id,
    modelName: item.model.name,
    providerId: item.model.providerId,
    providerName: item.model.providerName,
    tierForTask: item.model.tiersByTask[line.taskType],
    uncachedMonthlyCost: roundUsd(item.uncachedCost),
    optimisedMonthlyCost: roundUsd(item.optimisedCost),
    monthlySavingsVsCurrent: roundUsd(
      Math.max(0, currentMonthlyCost - item.optimisedCost)
    ),
    tradeOff: `${getTierLabel(item.model.tiersByTask[line.taskType])} · ${buildTradeOffText(item.model, currentModel, line.taskType)}`,
  }));

  return {
    lineId: line.id,
    label: line.label,
    currentModel,
    recommendedModel,
    routerCompanionModel,
    routingEasyShare,
    routingReason,
    currentMonthlyCost: roundUsd(currentMonthlyCost),
    downgradeSavings: roundUsd(downgradeSavings),
    routingSavings: roundUsd(routingSavings),
    cachingSavings: roundUsd(cachingSavings),
    cachingNote,
    batchSavings: roundUsd(batchSavings),
    optimisedMonthlyCost: roundUsd(optimisedMonthlyCost),
    totalMonthlySavings: roundUsd(totalMonthlySavings),
    meterlineAdditionalSavings: roundUsd(meterlineAdditionalSavings),
    meterlineMonthlyCost: roundUsd(meterlineMonthlyCost),
    oneSentenceReason: buildOneSentenceReason(
      currentModel,
      recommendedModel,
      downgradeSavings,
      routingSavings,
      cachingSavings,
      batchSavings,
      line.taskType
    ),
    topThreeOptions,
  };
}

export function calculateWorkloadReport(
  lines: WorkloadLineInput[],
  generatedAt = new Date().toISOString()
): WorkloadReportResult {
  // Compute unrounded sums first to avoid multi-line rounding drift, then round display totals
  const lineResults = lines.map(calculateLineOptimization);

  const currentMonthlySpend = roundUsd(
    lineResults.reduce((sum, l) => sum + l.currentMonthlyCost, 0)
  );
  const downgradeSavings = roundUsd(
    lineResults.reduce((sum, l) => sum + l.downgradeSavings, 0)
  );
  const routingSavings = roundUsd(
    lineResults.reduce((sum, l) => sum + l.routingSavings, 0)
  );
  const cachingSavings = roundUsd(
    lineResults.reduce((sum, l) => sum + l.cachingSavings, 0)
  );
  const batchSavings = roundUsd(
    lineResults.reduce((sum, l) => sum + l.batchSavings, 0)
  );
  const monthlySavings = roundUsd(
    downgradeSavings + routingSavings + cachingSavings + batchSavings
  );
  const optimisedMonthlySpend = roundUsd(
    Math.max(0, currentMonthlySpend - monthlySavings)
  );
  const annualSavings = roundUsd(monthlySavings * 12);
  const savingsPercent =
    currentMonthlySpend > 0
      ? Math.round((monthlySavings / currentMonthlySpend) * 1000) / 10
      : 0;

  const meterlineAdditionalMonthlySavings = roundUsd(
    optimisedMonthlySpend * METERLINE_COMMITTED_DISCOUNT
  );
  const meterlineMonthlySpend = roundUsd(
    optimisedMonthlySpend * (1 - METERLINE_COMMITTED_DISCOUNT)
  );
  const totalMonthlySavingsWithMeterline = roundUsd(
    Math.max(0, currentMonthlySpend - meterlineMonthlySpend)
  );
  const totalAnnualSavingsWithMeterline = roundUsd(
    totalMonthlySavingsWithMeterline * 12
  );

  let savingsBand: SavingsBand = "moderate";
  if (monthlySavings >= 1000 || totalMonthlySavingsWithMeterline >= 1000) {
    savingsBand = "high";
  } else if (monthlySavings < 50) {
    savingsBand = "minimal";
  }

  const isAlreadyEfficient =
    monthlySavings < 50 || (currentMonthlySpend > 0 && savingsPercent < 8);

  return {
    generatedAt,
    lines: lineResults,
    totals: {
      currentMonthlySpend,
      optimisedMonthlySpend,
      monthlySavings,
      annualSavings,
      savingsPercent,
      downgradeSavings,
      routingSavings,
      cachingSavings,
      batchSavings,
      meterlineAdditionalMonthlySavings,
      meterlineMonthlySpend,
      totalMonthlySavingsWithMeterline,
      totalAnnualSavingsWithMeterline,
    },
    savingsBand,
    isAlreadyEfficient,
  };
}

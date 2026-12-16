export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "together"
  | "groq";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

/**
 * 1 = Frontier (highest reasoning & coding reliability)
 * 2 = Balanced / Workhorse (strong everyday production tier)
 * 3 = Fast / Small (high-volume, low-latency, budget tier)
 */
export type ModelTierLevel = 1 | 2 | 3;

export type ProviderLineupRole = "flagship" | "mid_tier" | "smallest";

export interface LlmModel {
  id: string;
  providerId: ProviderId;
  providerName: string;
  name: string;
  role: ProviderLineupRole;
  /** Standard list input rate in USD per 1M tokens */
  inputPer1M: number;
  /** Standard list output rate in USD per 1M tokens */
  outputPer1M: number;
  /** Cached input read rate in USD per 1M tokens, or null if unsupported */
  cacheReadPer1M: number | null;
  /** Multiplier on standard input rate for cache writes (e.g. 1.25 for 5m TTL write, 1.0 for automatic/implicit) */
  cacheWriteMultiplier: number;
  /** Minimum prefix tokens required before provider prompt caching activates */
  minCacheTokens: number;
  /** Async batch API discount fraction (e.g. 0.50 = 50% off list price) */
  batchDiscount: number;
  /** Whether batch pricing stacks cleanly on top of prompt caching */
  supportsBatchAndCacheStacking: boolean;
  contextWindow: number;
  pricingUrl: string;
  pricingCheckedAt: string;
  notes?: string;
  tiersByTask: Record<TaskType, ModelTierLevel>;
  benchmarkSummary: string;
  benchmarkUrl: string;
}

export interface WorkloadLineInput {
  id: string;
  label: string;
  providerId: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Share of input tokens that is a repeated prefix (0..1) */
  repeatedPrefixShare: number;
  /** Share of requests that can wait up to 24h for batch processing (0..1) */
  batchEligibleShare: number;
  /** Optional list of field names inferred by AI intake */
  inferredFields?: string[];
}

export interface ModelComparisonOption {
  modelId: string;
  modelName: string;
  providerId: ProviderId;
  providerName: string;
  tierForTask: ModelTierLevel;
  /** Monthly cost at list rates (before caching/batch/routing) on this line's token volume */
  uncachedMonthlyCost: number;
  /** Monthly cost after applying eligible caching & batch on this candidate */
  optimisedMonthlyCost: number;
  monthlySavingsVsCurrent: number;
  tradeOff: string;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModel: LlmModel;
  recommendedModel: LlmModel;
  routerCompanionModel: LlmModel | null;
  routingEasyShare: number;
  routingReason: string;
  /** Step 0: Current monthly spend at published list rates */
  currentMonthlyCost: number;
  /** Step 1: Savings from switching to recommendedModel */
  downgradeSavings: number;
  /** Step 2: Savings from routing easy share to a small companion model (never double-counted if already Tier 3) */
  routingSavings: number;
  /** Step 3: Savings from prompt caching on remaining post-downgrade/routing traffic */
  cachingSavings: number;
  /** Diagnostic note if repeated prefix was entered but caching didn't trigger */
  cachingNote: string | null;
  /** Step 4: Savings from async batch pricing on post-caching eligible share */
  batchSavings: number;
  /** List-price optimized monthly spend = currentMonthlyCost - (downgrade + routing + caching + batch) */
  optimisedMonthlyCost: number;
  /** Total self-serve monthly savings */
  totalMonthlySavings: number;
  /** Step 5: Additional 20% Meterline committed-use discount on optimisedMonthlyCost */
  meterlineAdditionalSavings: number;
  meterlineMonthlyCost: number;
  oneSentenceReason: string;
  topThreeOptions: ModelComparisonOption[];
}

export type SavingsBand = "high" | "moderate" | "minimal";

export interface WorkloadReportResult {
  generatedAt: string;
  lines: LineOptimizationResult[];
  totals: {
    currentMonthlySpend: number;
    optimisedMonthlySpend: number;
    monthlySavings: number;
    annualSavings: number;
    savingsPercent: number;
    downgradeSavings: number;
    routingSavings: number;
    cachingSavings: number;
    batchSavings: number;
    meterlineAdditionalMonthlySavings: number;
    meterlineMonthlySpend: number;
    totalMonthlySavingsWithMeterline: number;
    totalAnnualSavingsWithMeterline: number;
  };
  savingsBand: SavingsBand;
  isAlreadyEfficient: boolean;
}

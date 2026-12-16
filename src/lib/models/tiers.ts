import { MODEL_CATALOG } from "./catalog";
import {
  LlmModel,
  ModelTierLevel,
  QualityRequirement,
  TaskType,
} from "./types";

/**
 * Maximum tier level allowed for a given (taskType, qualityRequirement).
 * Tier 1 = Frontier, Tier 2 = Balanced / Workhorse, Tier 3 = Fast / Small.
 *
 * Engineering judgment:
 * - "must_stay_frontier" strictly constrains to Tier 1 for that task.
 * - "good_enough" accepts Tier 1 or Tier 2.
 * - "cheapest_that_works" accepts Tier 3 for chat, classification, summarisation,
 *   and rag_qa, but enforces a Tier 2 floor for code_generation and agentic
 *   because 3B-20B Tier 3 models suffer elevated tool-call and repo-patch failures.
 */
export function getMaxAllowedTier(
  taskType: TaskType,
  qualityRequirement: QualityRequirement
): ModelTierLevel {
  if (qualityRequirement === "must_stay_frontier") {
    return 1;
  }
  if (qualityRequirement === "good_enough") {
    return 2;
  }
  // cheapest_that_works
  if (taskType === "code_generation" || taskType === "agentic") {
    return 2;
  }
  return 3;
}

export function getTierLabel(tier: ModelTierLevel): string {
  switch (tier) {
    case 1:
      return "Tier 1 · Frontier";
    case 2:
      return "Tier 2 · Balanced";
    case 3:
      return "Tier 3 · Fast / Small";
  }
}

export function isModelEligibleForTask(
  model: LlmModel,
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
  batchEligibleShare: number
): boolean {
  // DeepSeek Off-Peak rate only qualifies if the workload can run 100% asynchronously / off-peak
  if (model.id === "deepseek-flash-offpeak" && batchEligibleShare < 0.99) {
    return false;
  }
  const maxTier = getMaxAllowedTier(taskType, qualityRequirement);
  return model.tiersByTask[taskType] <= maxTier;
}

export function getEligibleModelsForTask(
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
  batchEligibleShare: number
): LlmModel[] {
  return MODEL_CATALOG.filter((m) =>
    isModelEligibleForTask(m, taskType, qualityRequirement, batchEligibleShare)
  );
}

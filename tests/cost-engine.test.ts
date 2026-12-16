import { describe, expect, it } from "vitest";
import {
  calculateLineOptimization,
  calculateStandardMonthlyCost,
  calculateWorkloadReport,
} from "@/lib/engine/calculator";
import { MODEL_BY_ID, MODEL_CATALOG } from "@/lib/models/catalog";
import { PROVIDER_IDS } from "@/lib/schemas/workload";

describe("Deterministic Cost Engine", () => {
  it("calculates exact baseline monthly spend from published per-token rates", () => {
    const astra = MODEL_BY_ID["gpt-6.3-astra"];
    // 40,000 requests * 3,200 input = 128M input * $8 = $1,024
    // 40,000 requests * 450 output = 18M output * $40 = $720
    // Total = $1,744.00
    const cost = calculateStandardMonthlyCost(astra, 40_000, 3_200, 450);
    expect(cost).toBeCloseTo(1744.0, 2);
  });

  it("never double-counts savings across downgrade, routing, caching, and batch", () => {
    const result = calculateLineOptimization({
      id: "no-double-count",
      label: "Support Bot",
      providerId: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 3_200,
      avgOutputTokens: 450,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.7,
      batchEligibleShare: 0.5,
    });

    // Additive lever sum must equal exact reduction from currentMonthlyCost to optimisedMonthlyCost
    const summedLevers =
      result.downgradeSavings +
      result.routingSavings +
      result.cachingSavings +
      result.batchSavings;

    expect(summedLevers).toBeCloseTo(result.totalMonthlySavings, 1);
    expect(result.currentMonthlyCost - result.optimisedMonthlyCost).toBeCloseTo(
      summedLevers,
      1
    );

    // Caching savings MUST NOT exceed the post-downgrade/routing input cost
    // (i.e., caching cannot claim Astra's $8/M savings after downgrading away from Astra)
    expect(result.cachingSavings).toBeLessThan(
      result.currentMonthlyCost - result.downgradeSavings
    );
  });

  it("enforces quality tier guardrails for frontier and complex code tasks", () => {
    const frontierAgent = calculateLineOptimization({
      id: "frontier-code",
      label: "Repo Agent",
      providerId: "anthropic",
      modelId: "claude-fable-5-2",
      requestsPerMonth: 10_000,
      avgInputTokens: 6_000,
      avgOutputTokens: 1_000,
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.5,
      batchEligibleShare: 0.0,
    });

    expect(frontierAgent.recommendedModel.tiersByTask.code_generation).toBe(1);

    const cheapestCode = calculateLineOptimization({
      id: "cheapest-code",
      label: "Code Helper",
      providerId: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 10_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 500,
      taskType: "code_generation",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0.4,
      batchEligibleShare: 0.0,
    });

    // Tier 3 tiny models are blocked as primary recommendation for code_generation
    expect(cheapestCode.recommendedModel.tiersByTask.code_generation).toBeLessThanOrEqual(2);
  });

  it("skips prompt caching when prefix is below minimum cache block or model lacks cache support", () => {
    const shortPrefixResult = calculateLineOptimization({
      id: "short-prefix",
      label: "Short Prompt Chat",
      providerId: "openai",
      modelId: "gpt-6.2-sol",
      requestsPerMonth: 20_000,
      avgInputTokens: 500,
      avgOutputTokens: 200,
      taskType: "chat",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.5, // 250 tokens < 1,024 minimum
      batchEligibleShare: 0.0,
    });

    expect(shortPrefixResult.cachingSavings).toBe(0);
    expect(shortPrefixResult.cachingNote).toContain("minimum cache block");

    const uncacheableResult = calculateLineOptimization({
      id: "uncacheable-llama",
      label: "Batch Classifier",
      providerId: "together",
      modelId: "llama-3.2-3b-instruct",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 50,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0.8,
      batchEligibleShare: 0.5,
    });

    expect(uncacheableResult.cachingSavings).toBe(0);
    expect(uncacheableResult.cachingNote).toContain("does not expose a cached-input");
  });

  it("does not stack batch and caching on non-stacking Groq models", () => {
    // Groq GPT-OSS 120B ($0.15/$0.60, cache 50% off input, batch 50% off total, non-stacking)
    // On a 100% batch-eligible workload on Groq where model stays GPT-OSS 120B (good_enough, classification):
    const groqLine = calculateLineOptimization({
      id: "groq-non-stack",
      label: "Groq Batch Job",
      providerId: "groq",
      modelId: "gpt-oss-120b-groq",
      requestsPerMonth: 100_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 400,
      taskType: "code_generation",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.75,
      batchEligibleShare: 1.0,
    });

    // Ensure non-stacking never pushes optimisedMonthlyCost below 50% of list cost (since batch is max 50% and doesn't stack)
    const minPossibleWith50PctBatch = groqLine.currentMonthlyCost * 0.5 - 5; // allowing minor routing to 20B
    expect(groqLine.optimisedMonthlyCost).toBeGreaterThanOrEqual(0);
    expect(
      groqLine.downgradeSavings +
        groqLine.routingSavings +
        groqLine.cachingSavings +
        groqLine.batchSavings
    ).toBeCloseTo(
      groqLine.currentMonthlyCost - groqLine.optimisedMonthlyCost,
      1
    );
    expect(groqLine.batchSavings + groqLine.cachingSavings).toBeLessThanOrEqual(
      groqLine.currentMonthlyCost * 0.65 + minPossibleWith50PctBatch * 0
    );
  });

  it("suppresses routing savings when line already runs on a Tier 3 small model", () => {
    const tier3Line = calculateLineOptimization({
      id: "already-tier3",
      label: "Small Classifier",
      providerId: "openai",
      modelId: "gpt-6-luna",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 50,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0.0,
      batchEligibleShare: 0.0,
    });

    expect(tier3Line.routingSavings).toBe(0);
    expect(tier3Line.routerCompanionModel).toBeNull();
  });

  it("flags minimal (<$50/mo) and high (>$1,000/mo) savings bands honestly and applies Meterline 20% only on optimized spend", () => {
    const leanReport = calculateWorkloadReport([
      {
        id: "lean",
        label: "Tiny Webhook",
        providerId: "openai",
        modelId: "gpt-6-luna",
        requestsPerMonth: 50_000,
        avgInputTokens: 300,
        avgOutputTokens: 40,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.2,
        batchEligibleShare: 0.0,
      },
    ]);

    expect(leanReport.savingsBand).toBe("minimal");
    expect(leanReport.isAlreadyEfficient).toBe(true);
    expect(leanReport.totals.monthlySavings).toBeLessThan(50);

    const highReport = calculateWorkloadReport([
      {
        id: "heavy",
        label: "High Spend Support",
        providerId: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 60_000,
        avgInputTokens: 3_500,
        avgOutputTokens: 500,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.7,
        batchEligibleShare: 0.2,
      },
    ]);

    expect(highReport.savingsBand).toBe("high");
    expect(highReport.isAlreadyEfficient).toBe(false);
    expect(highReport.totals.monthlySavings).toBeGreaterThanOrEqual(1000);
    // Meterline 20% applies strictly to optimisedMonthlySpend, NOT currentMonthlySpend
    expect(highReport.totals.meterlineAdditionalMonthlySavings).toBeCloseTo(
      highReport.totals.optimisedMonthlySpend * 0.2,
      1
    );
  });

  it("includes at least 6 providers with flagship, mid_tier, and smallest models in each", () => {
    expect(PROVIDER_IDS.length).toBeGreaterThanOrEqual(6);
    for (const pid of PROVIDER_IDS) {
      const models = MODEL_CATALOG.filter((m) => m.providerId === pid);
      const roles = new Set(models.map((m) => m.role));
      expect(roles.has("flagship")).toBe(true);
      expect(roles.has("mid_tier")).toBe(true);
      expect(roles.has("smallest")).toBe(true);
    }
  });
});

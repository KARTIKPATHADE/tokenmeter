import { describe, expect, it } from "vitest";
import { calculateWorkloadReport } from "@/lib/engine/calculator";
import { evaluatePriceChangeAlerts } from "@/lib/engine/price-alerts";
import { SpotCheckRequestSchema } from "@/lib/schemas/workload";

describe("Bonus Features: Spot-Check Validation & Price-Change Alerts", () => {
  it("enforces 400-char prompt limit and valid catalog model IDs on SpotCheckRequestSchema", () => {
    const valid = SpotCheckRequestSchema.safeParse({
      prompt: "Summarize this JSON payload in one sentence.",
      currentModelId: "gpt-6.3-astra",
      recommendedModelId: "gpt-6-luna",
    });
    expect(valid.success).toBe(true);

    const tooLong = SpotCheckRequestSchema.safeParse({
      prompt: "x".repeat(401),
      currentModelId: "gpt-6.3-astra",
      recommendedModelId: "gpt-6-luna",
    });
    expect(tooLong.success).toBe(false);

    const badModel = SpotCheckRequestSchema.safeParse({
      prompt: "Valid short prompt",
      currentModelId: "non-existent-model",
      recommendedModelId: "gpt-6-luna",
    });
    expect(badModel.success).toBe(false);
  });

  it("flags price-alert subscribers when monthly savings shift by >= $5 and skips unchanged stacks", () => {
    const workloadLines = [
      {
        id: "l1",
        label: "Support Bot",
        providerId: "openai" as const,
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 40_000,
        avgInputTokens: 3_200,
        avgOutputTokens: 450,
        taskType: "chat" as const,
        qualityRequirement: "good_enough" as const,
        repeatedPrefixShare: 0.7,
        batchEligibleShare: 0.0,
      },
    ];

    const currentReport = calculateWorkloadReport(workloadLines);
    const unchangedSub = {
      leadId: "lead-unchanged",
      reportSlug: "abc12345",
      email: "same@example.com",
      previousMonthlySavings: currentReport.totals.monthlySavings,
      previousOptimisedSpend: currentReport.totals.optimisedMonthlySpend,
      workloadLines,
    };
    const changedSub = {
      leadId: "lead-changed",
      reportSlug: "xyz98765",
      email: "changed@example.com",
      previousMonthlySavings: currentReport.totals.monthlySavings - 120,
      previousOptimisedSpend: currentReport.totals.optimisedMonthlySpend + 120,
      workloadLines,
    };

    const matches = evaluatePriceChangeAlerts([unchangedSub, changedSub]);
    expect(matches).toHaveLength(1);
    expect(matches[0].leadId).toBe("lead-changed");
    expect(matches[0].savingsDeltaMonthly).toBeCloseTo(120, 1);
  });
});

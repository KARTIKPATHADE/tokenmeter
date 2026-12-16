import { describe, expect, it } from "vitest";
import { validateAndNormalizeIntakeOutput } from "@/lib/ai/intake";
import {
  IntakeRequestSchema,
  SaveReportRequestSchema,
} from "@/lib/schemas/workload";

describe("LLM Output & Intake Validation", () => {
  it("accepts valid structured JSON from LLM and preserves inferredFields", () => {
    const validPayload = JSON.stringify({
      assumptionsSummary:
        "Estimated token lengths for support chats and assumed nightly ticket tagging is 100% batch eligible.",
      lines: [
        {
          label: "Support Chatbot",
          providerId: "openai",
          modelId: "gpt-6.2-sol",
          requestsPerMonth: 40_000,
          avgInputTokens: 2_800,
          avgOutputTokens: 400,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.65,
          batchEligibleShare: 0.0,
          inferredFields: [
            "modelId",
            "avgInputTokens",
            "avgOutputTokens",
            "qualityRequirement",
            "repeatedPrefixShare",
          ],
        },
        {
          label: "Nightly Ticket Tagger",
          providerId: "openai",
          modelId: "gpt-6.2-sol",
          requestsPerMonth: 200_000,
          avgInputTokens: 900,
          avgOutputTokens: 60,
          taskType: "classification",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixShare: 0.5,
          batchEligibleShare: 1.0,
          inferredFields: ["modelId", "avgInputTokens", "avgOutputTokens"],
        },
      ],
    });

    const result = validateAndNormalizeIntakeOutput(validPayload);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.lines).toHaveLength(2);
      expect(result.lines[0].inferredFields).toContain("avgInputTokens");
      expect(result.lines[1].batchEligibleShare).toBe(1);
    }
  });

  it("rejects malformed non-JSON LLM output cleanly", () => {
    const result = validateAndNormalizeIntakeOutput(
      "Here is your workload: { broken json..."
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("not valid JSON");
    }
  });

  it("rejects unknown modelId or mismatched providerId/modelId pair", () => {
    const unknownModelPayload = JSON.stringify({
      assumptionsSummary: "Test",
      lines: [
        {
          label: "Bot",
          providerId: "openai",
          modelId: "gpt-99-hallucinated",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.2,
          batchEligibleShare: 0.0,
          inferredFields: ["modelId"],
        },
      ],
    });

    const res1 = validateAndNormalizeIntakeOutput(unknownModelPayload);
    expect(res1.ok).toBe(false);

    const mismatchedProviderPayload = JSON.stringify({
      assumptionsSummary: "Test",
      lines: [
        {
          label: "Bot",
          providerId: "anthropic",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.2,
          batchEligibleShare: 0.0,
          inferredFields: ["modelId"],
        },
      ],
    });

    const res2 = validateAndNormalizeIntakeOutput(mismatchedProviderPayload);
    expect(res2.ok).toBe(false);
    if (!res2.ok) {
      expect(res2.error).toContain("wrong providerId");
    }
  });

  it("rejects out-of-range numbers and invalid taskType enum values", () => {
    const badRangePayload = JSON.stringify({
      assumptionsSummary: "Test",
      lines: [
        {
          label: "Bot",
          providerId: "openai",
          modelId: "gpt-6.2-sol",
          requestsPerMonth: -500,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 1.5,
          batchEligibleShare: 0.0,
          inferredFields: [],
        },
      ],
    });

    const result = validateAndNormalizeIntakeOutput(badRangePayload);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("schema validation");
    }
  });

  it("enforces intake length limits and lead honeypot abuse guard", () => {
    const overlong = IntakeRequestSchema.safeParse({
      description: "x".repeat(1501),
    });
    expect(overlong.success).toBe(false);

    const spamLead = SaveReportRequestSchema.safeParse({
      email: "bot@example.com",
      website: "https://spam.example",
      lines: [
        {
          id: "l1",
          label: "Chat",
          providerId: "openai",
          modelId: "gpt-6.2-sol",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixShare: 0.2,
          batchEligibleShare: 0.0,
        },
      ],
    });
    expect(spamLead.success).toBe(false);
  });
});

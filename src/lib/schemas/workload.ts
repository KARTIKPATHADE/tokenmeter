import { z } from "zod";
import { MODEL_BY_ID } from "../models/catalog";

export const PROVIDER_IDS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "together",
  "groq",
] as const;

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
] as const;

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export const WorkloadLineSchema = z
  .object({
    id: z.string().min(1).max(64),
    label: z.string().trim().min(1, "Workload label is required").max(80),
    providerId: z.enum(PROVIDER_IDS),
    modelId: z.string().min(1).max(64),
    requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
    avgInputTokens: z.number().int().min(1).max(1_000_000),
    avgOutputTokens: z.number().int().min(0).max(500_000),
    taskType: z.enum(TASK_TYPES),
    qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
    repeatedPrefixShare: z.number().min(0).max(1),
    batchEligibleShare: z.number().min(0).max(1),
    inferredFields: z.array(z.string()).optional(),
  })
  .superRefine((line, ctx) => {
    const model = MODEL_BY_ID[line.modelId];
    if (!model) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Unknown modelId: ${line.modelId}`,
        path: ["modelId"],
      });
    } else if (model.providerId !== line.providerId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Model ${line.modelId} belongs to ${model.providerId}, not ${line.providerId}`,
        path: ["providerId"],
      });
    }
  });

export const WorkloadSubmissionSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(12),
});

export const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please enter at least 10 characters describing your workload.")
    .max(1500, "Description must be 1,500 characters or fewer."),
});

export const INFERABLE_FIELD_NAMES = [
  "providerId",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixShare",
  "batchEligibleShare",
] as const;

export const LlmIntakeLineSchema = z.object({
  label: z.string().min(1).max(80),
  providerId: z.enum(PROVIDER_IDS),
  modelId: z.string().min(1).max(64),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(500_000),
  avgOutputTokens: z.number().int().min(1).max(200_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchEligibleShare: z.number().min(0).max(1),
  inferredFields: z.array(z.enum(INFERABLE_FIELD_NAMES)),
});

export const LlmIntakeResponseSchema = z.object({
  lines: z.array(LlmIntakeLineSchema).min(1).max(8),
  assumptionsSummary: z.string().min(1).max(400),
});

export const SPEND_BANDS = [
  "under_500",
  "500_to_2k",
  "2k_to_10k",
  "10k_to_50k",
  "over_50k",
] as const;

export const ROLE_OPTIONS = [
  "Founder / CEO",
  "CTO / VP Engineering",
  "Staff / Lead Engineer",
  "AI / ML Engineer",
  "Product Manager",
  "Other",
] as const;

export const SaveReportRequestSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(12),
  email: z.string().trim().email("Please enter a valid work or personal email.").max(254).optional().or(z.literal("")),
  companyName: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(80).optional().default(""),
  spendBand: z.enum(SPEND_BANDS).optional(),
  wantsPriceAlerts: z.boolean().optional().default(false),
  wantsMeterlineCall: z.boolean().optional().default(false),
  /** Honeypot field: must remain empty */
  website: z.string().max(0, "Spam detected").optional().default(""),
});

export const SpotCheckRequestSchema = z
  .object({
    prompt: z
      .string()
      .trim()
      .min(5, "Please enter at least 5 characters to spot-check.")
      .max(400, "Spot-check prompt is capped at 400 characters for cost safety."),
    currentModelId: z.string().min(1).max(64),
    recommendedModelId: z.string().min(1).max(64),
  })
  .superRefine((data, ctx) => {
    if (!MODEL_BY_ID[data.currentModelId]) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Unknown currentModelId: ${data.currentModelId}`,
        path: ["currentModelId"],
      });
    }
    if (!MODEL_BY_ID[data.recommendedModelId]) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Unknown recommendedModelId: ${data.recommendedModelId}`,
        path: ["recommendedModelId"],
      });
    }
  });

export type LlmIntakeResponse = z.infer<typeof LlmIntakeResponseSchema>;
export type SaveReportRequest = z.infer<typeof SaveReportRequestSchema>;
export type SpotCheckRequest = z.infer<typeof SpotCheckRequestSchema>;

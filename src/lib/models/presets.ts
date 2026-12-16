import { WorkloadLineInput } from "../models/types";

export interface WorkloadPreset {
  id: string;
  name: string;
  tagline: string;
  plainEnglishExample: string;
  lines: WorkloadLineInput[];
}

export const WORKLOAD_PRESETS: WorkloadPreset[] = [
  {
    id: "support-plus-tagging",
    name: "SaaS Support + Ticket Tagger",
    tagline: "Frontier flagship running bots + batch tagging (~$3k+/mo)",
    plainEnglishExample:
      "We run a customer support bot on GPT-6.3 Astra with about 40k chats a month and a long system prompt, plus a nightly job that tags 200k support tickets on Claude Sonnet 5.5.",
    lines: [
      {
        id: "line-support-bot",
        label: "Customer Support Bot",
        providerId: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 40_000,
        avgInputTokens: 3_200,
        avgOutputTokens: 450,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.7,
        batchEligibleShare: 0.0,
      },
      {
        id: "line-ticket-tagger",
        label: "Nightly Ticket Tagger",
        providerId: "anthropic",
        modelId: "claude-sonnet-5-5",
        requestsPerMonth: 200_000,
        avgInputTokens: 1_800,
        avgOutputTokens: 120,
        taskType: "classification",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.6,
        batchEligibleShare: 1.0,
      },
    ],
  },
  {
    id: "ai-coding-copilot",
    name: "AI Coding & RAG Copilot",
    tagline: "Repository coding agent + docs Q&A",
    plainEnglishExample:
      "Our engineering assistant uses Claude Fable 5.2 for 15k multi-file coding sessions a month with shared repo rules in the prompt, plus 80k docs Q&A queries on Gemini 4 Carbon.",
    lines: [
      {
        id: "line-code-agent",
        label: "Repo Coding Agent",
        providerId: "anthropic",
        modelId: "claude-fable-5-2",
        requestsPerMonth: 15_000,
        avgInputTokens: 8_000,
        avgOutputTokens: 1_200,
        taskType: "code_generation",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.65,
        batchEligibleShare: 0.0,
      },
      {
        id: "line-docs-rag",
        label: "Docs RAG Q&A",
        providerId: "google",
        modelId: "gemini-4-carbon",
        requestsPerMonth: 80_000,
        avgInputTokens: 4_500,
        avgOutputTokens: 350,
        taskType: "rag_qa",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.55,
        batchEligibleShare: 0.1,
      },
    ],
  },
  {
    id: "already-lean",
    name: "Already-Lean Classifier",
    tagline: "Low-cost setup (<$50/mo) — tests honest reporting",
    plainEnglishExample:
      "We run 50k short classification calls a month on GPT-6 Luna with 300 input tokens and 40 output tokens, real-time only.",
    lines: [
      {
        id: "line-lean-tagger",
        label: "Real-Time Webhook Classifier",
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
    ],
  },
];

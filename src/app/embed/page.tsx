"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { calculateWorkloadReport } from "@/lib/engine/calculator";
import { formatUsd } from "@/lib/format";
import {
  getModelsByProvider,
  PROVIDER_META,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
} from "@/lib/models/catalog";
import { ProviderId, QualityRequirement, TaskType } from "@/lib/models/types";
import { PROVIDER_IDS, QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/schemas/workload";

export default function EmbedWidgetPage() {
  const [providerId, setProviderId] = useState<ProviderId>("openai");
  const [modelId, setModelId] = useState("gpt-6.3-astra");
  const [requestsPerMonth, setRequestsPerMonth] = useState(40_000);
  const [avgInputTokens, setAvgInputTokens] = useState(2_500);
  const [avgOutputTokens, setAvgOutputTokens] = useState(400);
  const [taskType, setTaskType] = useState<TaskType>("chat");
  const [qualityRequirement, setQualityRequirement] =
    useState<QualityRequirement>("good_enough");

  const models = getModelsByProvider(providerId);

  const report = calculateWorkloadReport(
    [
      {
        id: "embed-line",
        label: "Embedded Audit",
        providerId,
        modelId,
        requestsPerMonth,
        avgInputTokens,
        avgOutputTokens,
        taskType,
        qualityRequirement,
        repeatedPrefixShare: 0.5,
        batchEligibleShare: 0.2,
      },
    ],
    "2026-12-16T00:00:00.000Z"
  );

  const { totals, lines } = report;
  const line = lines[0];

  return (
    <main className="mx-auto max-w-xl p-4 font-sans text-zinc-950">
      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              TokenMeter Mini Calculator
            </p>
            <h1 className="text-sm font-bold text-zinc-950">
              Instant LLM Cost Check
            </h1>
          </div>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 hover:text-zinc-950"
          >
            Full Audit
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
          <div>
            <label htmlFor="emb-provider" className="block font-medium text-zinc-700">
              Provider
            </label>
            <select
              id="emb-provider"
              value={providerId}
              onChange={(e) => {
                const pid = e.target.value as ProviderId;
                setProviderId(pid);
                setModelId(getModelsByProvider(pid)[0]?.id ?? "gpt-6.2-sol");
              }}
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5"
            >
              {PROVIDER_IDS.map((pid) => (
                <option key={pid} value={pid}>
                  {PROVIDER_META[pid].name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="emb-model" className="block font-medium text-zinc-700">
              Model
            </label>
            <select
              id="emb-model"
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="emb-req" className="block font-medium text-zinc-700">
              Requests / mo
            </label>
            <input
              id="emb-req"
              type="number"
              min={1}
              max={1_000_000_000}
              value={requestsPerMonth}
              onChange={(e) =>
                setRequestsPerMonth(
                  Math.min(1_000_000_000, Math.max(1, Number(e.target.value) || 1))
                )
              }
              className="mt-1 block w-full rounded-md border border-zinc-300 px-2 py-1.5 font-mono tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="emb-task" className="block font-medium text-zinc-700">
              Task
            </label>
            <select
              id="emb-task"
              value={taskType}
              onChange={(e) => setTaskType(e.target.value as TaskType)}
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5"
            >
              {TASK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TASK_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="emb-in" className="block font-medium text-zinc-700">
              Avg Input Tok
            </label>
            <input
              id="emb-in"
              type="number"
              min={1}
              max={1_000_000}
              value={avgInputTokens}
              onChange={(e) =>
                setAvgInputTokens(
                  Math.min(1_000_000, Math.max(1, Number(e.target.value) || 1))
                )
              }
              className="mt-1 block w-full rounded-md border border-zinc-300 px-2 py-1.5 font-mono tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="emb-out" className="block font-medium text-zinc-700">
              Avg Output Tok
            </label>
            <input
              id="emb-out"
              type="number"
              min={0}
              max={500_000}
              value={avgOutputTokens}
              onChange={(e) =>
                setAvgOutputTokens(
                  Math.min(500_000, Math.max(0, Number(e.target.value) || 0))
                )
              }
              className="mt-1 block w-full rounded-md border border-zinc-300 px-2 py-1.5 font-mono tabular-nums"
            />
          </div>
        </div>

        <div className="mt-3 text-xs">
          <label htmlFor="emb-qual" className="block font-medium text-zinc-700">
            Quality Bar
          </label>
          <select
            id="emb-qual"
            value={qualityRequirement}
            onChange={(e) =>
              setQualityRequirement(e.target.value as QualityRequirement)
            }
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5"
          >
            {QUALITY_REQUIREMENTS.map((q) => (
              <option key={q} value={q}>
                {QUALITY_REQUIREMENT_LABELS[q]}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-zinc-50 p-3 text-center">
          <div>
            <div className="text-[11px] text-zinc-600">Current</div>
            <div className="font-mono text-sm font-bold tabular-nums">
              {formatUsd(totals.currentMonthlySpend)}/mo
            </div>
          </div>
          <div>
            <div className="text-[11px] text-zinc-600">Optimized</div>
            <div className="font-mono text-sm font-bold tabular-nums">
              {formatUsd(totals.optimisedMonthlySpend)}/mo
            </div>
          </div>
          <div>
            <div className="text-[11px] text-emerald-800">Annual Savings</div>
            <div className="font-mono text-sm font-bold tabular-nums text-emerald-700">
              {formatUsd(totals.annualSavings)}/yr
            </div>
          </div>
        </div>

        <p className="mt-2.5 text-xs text-zinc-600">
          Top switch: <strong>{line.recommendedModel.name}</strong> ·{" "}
          <Link href="/" target="_blank" rel="noopener noreferrer" className="underline">
            Open full multi-line audit
          </Link>
        </p>
      </div>
    </main>
  );
}

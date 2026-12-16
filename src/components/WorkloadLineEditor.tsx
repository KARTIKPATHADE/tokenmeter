"use client";

import { Copy, Plus, Trash2 } from "lucide-react";
import {
  getModelsByProvider,
  MODEL_BY_ID,
  PROVIDER_META,
  TASK_TYPE_LABELS,
} from "@/lib/models/catalog";
import {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLineInput,
} from "@/lib/models/types";
import { PROVIDER_IDS, QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/schemas/workload";

interface WorkloadLineEditorProps {
  lines: WorkloadLineInput[];
  onChange: (nextLines: WorkloadLineInput[]) => void;
  onFocusReviewBanner?: boolean;
}

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier (Tier 1 only)",
  good_enough: "Good enough is fine (Tier 1–2)",
  cheapest_that_works: "Cheapest that works (Tier 3 where safe)",
};

function InferredTag({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
      AI inferred
    </span>
  );
}

export function WorkloadLineEditor({
  lines,
  onChange,
}: WorkloadLineEditorProps) {
  function updateLine(index: number, patch: Partial<WorkloadLineInput>) {
    const next = [...lines];
    const current = next[index];
    const updated = { ...current, ...patch };
    // Clear AI-inferred highlight once the user explicitly edits a field
    if (current.inferredFields?.length) {
      const editedKeys = Object.keys(patch);
      updated.inferredFields = current.inferredFields.filter(
        (f) => !editedKeys.includes(f)
      );
    }
    next[index] = updated;
    onChange(next);
  }

  function handleProviderChange(index: number, providerId: ProviderId) {
    const providerModels = getModelsByProvider(providerId);
    const firstModel = providerModels[0];
    if (!firstModel) return;
    updateLine(index, {
      providerId,
      modelId: firstModel.id,
    });
  }

  function addLine() {
    if (lines.length >= 12) return;
    const newLine: WorkloadLineInput = {
      id: `line-${Date.now()}`,
      label: `Workload #${lines.length + 1}`,
      providerId: "openai",
      modelId: "gpt-6.2-sol",
      requestsPerMonth: 50_000,
      avgInputTokens: 1_500,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.4,
      batchEligibleShare: 0.0,
    };
    onChange([...lines, newLine]);
  }

  function duplicateLine(index: number) {
    if (lines.length >= 12) return;
    const source = lines[index];
    const copy: WorkloadLineInput = {
      ...source,
      id: `line-${Date.now()}`,
      label: `${source.label} (Copy)`,
      inferredFields: undefined,
    };
    const next = [...lines];
    next.splice(index + 1, 0, copy);
    onChange(next);
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    onChange(lines.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-4">
      {lines.map((line, index) => {
        const providerModels = getModelsByProvider(line.providerId);
        const currentModel = MODEL_BY_ID[line.modelId] ?? providerModels[0];
        const inferred = new Set(line.inferredFields ?? []);

        return (
          <fieldset
            key={line.id}
            className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6"
          >
            <legend className="sr-only">Workload line {index + 1}: {line.label}</legend>

            <div className="flex flex-col gap-3 border-b border-zinc-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <label
                  htmlFor={`${line.id}-label`}
                  className="block text-xs font-medium uppercase tracking-wide text-zinc-600"
                >
                  Workload Line #{index + 1}
                </label>
                <input
                  id={`${line.id}-label`}
                  type="text"
                  maxLength={80}
                  value={line.label}
                  onChange={(e) => updateLine(index, { label: e.target.value })}
                  className="mt-1 block w-full max-w-md rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-semibold text-zinc-950 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600/20"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => duplicateLine(index)}
                  disabled={lines.length >= 12}
                  aria-label={`Duplicate ${line.label}`}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => removeLine(index)}
                  disabled={lines.length <= 1}
                  aria-label={`Remove ${line.label}`}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {/* Provider */}
              <div>
                <label
                  htmlFor={`${line.id}-provider`}
                  className="block text-sm font-medium text-zinc-800"
                >
                  Current Provider
                  <InferredTag show={inferred.has("providerId")} />
                </label>
                <select
                  id={`${line.id}-provider`}
                  value={line.providerId}
                  onChange={(e) =>
                    handleProviderChange(index, e.target.value as ProviderId)
                  }
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600/20"
                >
                  {PROVIDER_IDS.map((pid) => (
                    <option key={pid} value={pid}>
                      {PROVIDER_META[pid].name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Model */}
              <div>
                <label
                  htmlFor={`${line.id}-model`}
                  className="block text-sm font-medium text-zinc-800"
                >
                  Current Model
                  <InferredTag show={inferred.has("modelId")} />
                </label>
                <select
                  id={`${line.id}-model`}
                  value={line.modelId}
                  onChange={(e) =>
                    updateLine(index, { modelId: e.target.value })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600/20"
                >
                  {providerModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (${m.inputPer1M}/${m.outputPer1M} per 1M)
                    </option>
                  ))}
                </select>
                {currentModel && (
                  <p className="mt-1 text-xs text-zinc-600">
                    List rate: ${currentModel.inputPer1M}/M in · $
                    {currentModel.outputPer1M}/M out
                  </p>
                )}
              </div>

              {/* Task Type */}
              <div>
                <label
                  htmlFor={`${line.id}-task`}
                  className="block text-sm font-medium text-zinc-800"
                >
                  Task Type
                  <InferredTag show={inferred.has("taskType")} />
                </label>
                <select
                  id={`${line.id}-task`}
                  value={line.taskType}
                  onChange={(e) =>
                    updateLine(index, { taskType: e.target.value as TaskType })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600/20"
                >
                  {TASK_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {TASK_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Requests per month */}
              <div>
                <label
                  htmlFor={`${line.id}-requests`}
                  className="block text-sm font-medium text-zinc-800"
                >
                  Requests / Month
                  <InferredTag show={inferred.has("requestsPerMonth")} />
                </label>
                <input
                  id={`${line.id}-requests`}
                  type="number"
                  min={1}
                  max={1_000_000_000}
                  value={line.requestsPerMonth}
                  onChange={(e) =>
                    updateLine(index, {
                      requestsPerMonth: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-zinc-950 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600/20"
                />
              </div>

              {/* Avg Input Tokens */}
              <div>
                <label
                  htmlFor={`${line.id}-input-tokens`}
                  className="block text-sm font-medium text-zinc-800"
                >
                  Avg Input Tokens / Req
                  <InferredTag show={inferred.has("avgInputTokens")} />
                </label>
                <input
                  id={`${line.id}-input-tokens`}
                  type="number"
                  min={1}
                  max={1_000_000}
                  value={line.avgInputTokens}
                  onChange={(e) =>
                    updateLine(index, {
                      avgInputTokens: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-zinc-950 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600/20"
                />
                <p className="mt-1 text-xs text-zinc-600">
                  Guide: 1 page ≈ 750 tokens
                </p>
              </div>

              {/* Avg Output Tokens */}
              <div>
                <label
                  htmlFor={`${line.id}-output-tokens`}
                  className="block text-sm font-medium text-zinc-800"
                >
                  Avg Output Tokens / Req
                  <InferredTag show={inferred.has("avgOutputTokens")} />
                </label>
                <input
                  id={`${line.id}-output-tokens`}
                  type="number"
                  min={0}
                  max={500_000}
                  value={line.avgOutputTokens}
                  onChange={(e) =>
                    updateLine(index, {
                      avgOutputTokens: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-zinc-950 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600/20"
                />
                <p className="mt-1 text-xs text-zinc-600">
                  Guide: short JSON ≈ 80 · reply ≈ 350
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-zinc-100 pt-4 sm:grid-cols-3">
              {/* Quality requirement */}
              <div>
                <label
                  htmlFor={`${line.id}-quality`}
                  className="block text-sm font-medium text-zinc-800"
                >
                  Quality Requirement
                  <InferredTag show={inferred.has("qualityRequirement")} />
                </label>
                <select
                  id={`${line.id}-quality`}
                  value={line.qualityRequirement}
                  onChange={(e) =>
                    updateLine(index, {
                      qualityRequirement: e.target.value as QualityRequirement,
                    })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600/20"
                >
                  {QUALITY_REQUIREMENTS.map((q) => (
                    <option key={q} value={q}>
                      {QUALITY_LABELS[q]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Repeated prefix share */}
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`${line.id}-prefix`}
                    className="text-sm font-medium text-zinc-800"
                  >
                    Repeated Prefix Share
                    <InferredTag show={inferred.has("repeatedPrefixShare")} />
                  </label>
                  <span className="font-mono text-xs font-semibold tabular-nums text-zinc-900">
                    {Math.round(line.repeatedPrefixShare * 100)}%
                  </span>
                </div>
                <input
                  id={`${line.id}-prefix`}
                  type="range"
                  min={0}
                  max={95}
                  step={5}
                  value={Math.round(line.repeatedPrefixShare * 100)}
                  onChange={(e) =>
                    updateLine(index, {
                      repeatedPrefixShare: Number(e.target.value) / 100,
                    })
                  }
                  className="mt-3 block w-full accent-indigo-600"
                />
                <p className="mt-1 text-xs text-zinc-600">
                  System prompt / shared context (~
                  {Math.round(
                    line.avgInputTokens * line.repeatedPrefixShare
                  ).toLocaleString()}{" "}
                  tok)
                </p>
              </div>

              {/* Batch eligible share */}
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`${line.id}-batch`}
                    className="text-sm font-medium text-zinc-800"
                  >
                    Can Wait Up to 24h (Batch)
                    <InferredTag show={inferred.has("batchEligibleShare")} />
                  </label>
                  <span className="font-mono text-xs font-semibold tabular-nums text-zinc-900">
                    {Math.round(line.batchEligibleShare * 100)}%
                  </span>
                </div>
                <input
                  id={`${line.id}-batch`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(line.batchEligibleShare * 100)}
                  onChange={(e) =>
                    updateLine(index, {
                      batchEligibleShare: Number(e.target.value) / 100,
                    })
                  }
                  className="mt-3 block w-full accent-indigo-600"
                />
                <p className="mt-1 text-xs text-zinc-600">
                  Async jobs qualify for 50% batch discount
                </p>
              </div>
            </div>
          </fieldset>
        );
      })}

      <button
        type="button"
        onClick={addLine}
        disabled={lines.length >= 12}
        className="inline-flex items-center gap-2 rounded-lg border border-dashed border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:border-zinc-400 hover:bg-zinc-50 disabled:opacity-40"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add Another Workload Line
      </button>
    </div>
  );
}

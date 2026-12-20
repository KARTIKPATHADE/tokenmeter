"use client";

import { Copy, Plus, Trash2 } from "lucide-react";
import { formatUsd } from "@/lib/format";
import {
  getModelsByProvider,
  MODEL_BY_ID,
  PROVIDER_META,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
} from "@/lib/models/catalog";
import {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLineInput,
} from "@/lib/models/types";
import {
  PROVIDER_IDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
} from "@/lib/schemas/workload";

interface WorkloadLineEditorProps {
  lines: WorkloadLineInput[];
  onChange: (nextLines: WorkloadLineInput[]) => void;
  onFocusReviewBanner?: boolean;
}

function InferredTag({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded-full bg-amber-100/90 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
      AI inferred
    </span>
  );
}

function estimateLineMonthlyCost(line: WorkloadLineInput): number {
  const model =
    MODEL_BY_ID[line.modelId] ?? getModelsByProvider(line.providerId)[0];
  if (!model) return 0;
  return (
    (line.requestsPerMonth *
      (line.avgInputTokens * model.inputPer1M +
        line.avgOutputTokens * model.outputPer1M)) /
    1_000_000
  );
}

const INPUT_CLASS =
  "liquid-input mt-1.5 block w-full rounded-xl px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100";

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
        const estimatedSpend = estimateLineMonthlyCost(line);

        return (
          <fieldset
            key={line.id}
            className="liquid-glass rounded-3xl p-5 sm:p-6"
          >
            <legend className="sr-only">
              Workload line {index + 1}: {line.label}
            </legend>

            {/* Card Header */}
            <div className="flex flex-col gap-3 border-b border-white/70 pb-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-1 items-center gap-3">
                <span className="liquid-pill flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <label htmlFor={`${line.id}-label`} className="sr-only">
                    Workload Name
                  </label>
                  <input
                    id={`${line.id}-label`}
                    type="text"
                    maxLength={80}
                    suppressHydrationWarning
                    value={line.label}
                    onChange={(e) => updateLine(index, { label: e.target.value })}
                    className="block w-full max-w-md rounded-xl border border-transparent bg-transparent px-2.5 py-1 text-base font-semibold text-zinc-950 transition-all hover:bg-white/60 focus:border-indigo-400 focus:bg-white/90 focus:outline-none dark:text-white dark:hover:bg-white/10 dark:focus:bg-zinc-900/75"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="liquid-pill rounded-full px-3 py-1 font-mono text-xs font-semibold text-zinc-800 tabular-nums dark:text-zinc-100">
                  Est. {formatUsd(estimatedSpend)}/mo
                </span>
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() => duplicateLine(index)}
                  disabled={lines.length >= 12}
                  aria-label={`Duplicate ${line.label}`}
                  className="liquid-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-zinc-700 transition-transform hover:scale-[1.02] disabled:opacity-40 dark:text-zinc-200"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Duplicate
                </button>
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() => removeLine(index)}
                  disabled={lines.length <= 1}
                  aria-label={`Remove ${line.label}`}
                  className="liquid-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-zinc-700 transition-colors hover:text-red-700 disabled:opacity-40 dark:text-zinc-200 dark:hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            </div>

            {/* Core Usage Inputs */}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor={`${line.id}-provider`}
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Current Provider
                  <InferredTag show={inferred.has("providerId")} />
                </label>
                <select
                  id={`${line.id}-provider`}
                  suppressHydrationWarning
                  value={line.providerId}
                  onChange={(e) =>
                    handleProviderChange(index, e.target.value as ProviderId)
                  }
                  className={INPUT_CLASS}
                >
                  {PROVIDER_IDS.map((pid) => (
                    <option key={pid} value={pid}>
                      {PROVIDER_META[pid].name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`${line.id}-model`}
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Current Model
                  <InferredTag show={inferred.has("modelId")} />
                </label>
                <select
                  id={`${line.id}-model`}
                  suppressHydrationWarning
                  value={line.modelId}
                  onChange={(e) =>
                    updateLine(index, { modelId: e.target.value })
                  }
                  className={INPUT_CLASS}
                >
                  {providerModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (${m.inputPer1M}/${m.outputPer1M} per 1M)
                    </option>
                  ))}
                </select>
                {currentModel && (
                  <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                    ${currentModel.inputPer1M}/1M in · ${currentModel.outputPer1M}
                    /1M out
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${line.id}-task`}
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Use Case
                  <InferredTag show={inferred.has("taskType")} />
                </label>
                <select
                  id={`${line.id}-task`}
                  suppressHydrationWarning
                  value={line.taskType}
                  onChange={(e) =>
                    updateLine(index, { taskType: e.target.value as TaskType })
                  }
                  className={INPUT_CLASS}
                >
                  {TASK_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {TASK_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`${line.id}-requests`}
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Monthly Requests
                  <InferredTag show={inferred.has("requestsPerMonth")} />
                </label>
                <input
                  id={`${line.id}-requests`}
                  type="number"
                  min={1}
                  max={1_000_000_000}
                  suppressHydrationWarning
                  value={line.requestsPerMonth}
                  onChange={(e) =>
                    updateLine(index, {
                      requestsPerMonth: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor={`${line.id}-input-tokens`}
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Avg Input Tokens / Req
                  <InferredTag show={inferred.has("avgInputTokens")} />
                </label>
                <input
                  id={`${line.id}-input-tokens`}
                  type="number"
                  min={1}
                  max={1_000_000}
                  suppressHydrationWarning
                  value={line.avgInputTokens}
                  onChange={(e) =>
                    updateLine(index, {
                      avgInputTokens: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  ~500 words ≈ 750 tokens
                </p>
              </div>

              <div>
                <label
                  htmlFor={`${line.id}-output-tokens`}
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Avg Output Tokens / Req
                  <InferredTag show={inferred.has("avgOutputTokens")} />
                </label>
                <input
                  id={`${line.id}-output-tokens`}
                  type="number"
                  min={0}
                  max={500_000}
                  suppressHydrationWarning
                  value={line.avgOutputTokens}
                  onChange={(e) =>
                    updateLine(index, {
                      avgOutputTokens: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Short JSON ≈ 80 · reply ≈ 350
                </p>
              </div>
            </div>

            {/* Optimization Preferences */}
            <div className="liquid-glass-subtle mt-4 grid grid-cols-1 gap-4 rounded-2xl p-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor={`${line.id}-quality`}
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Quality Bar
                  <InferredTag show={inferred.has("qualityRequirement")} />
                </label>
                <select
                  id={`${line.id}-quality`}
                  suppressHydrationWarning
                  value={line.qualityRequirement}
                  onChange={(e) =>
                    updateLine(index, {
                      qualityRequirement: e.target.value as QualityRequirement,
                    })
                  }
                  className={INPUT_CLASS}
                >
                  {QUALITY_REQUIREMENTS.map((q) => (
                    <option key={q} value={q}>
                      {QUALITY_REQUIREMENT_LABELS[q]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`${line.id}-prefix`}
                    className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Repeated Prompt Share
                    <InferredTag show={inferred.has("repeatedPrefixShare")} />
                  </label>
                  <span className="font-mono text-xs font-semibold tabular-nums text-zinc-900 dark:text-white">
                    {Math.round(line.repeatedPrefixShare * 100)}%
                  </span>
                </div>
                <input
                  id={`${line.id}-prefix`}
                  type="range"
                  min={0}
                  max={95}
                  step={5}
                  suppressHydrationWarning
                  value={Math.round(line.repeatedPrefixShare * 100)}
                  onChange={(e) =>
                    updateLine(index, {
                      repeatedPrefixShare: Number(e.target.value) / 100,
                    })
                  }
                  className="mt-3 block w-full accent-indigo-600 dark:accent-indigo-400"
                />
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Shared system context (~
                  {Math.round(
                    line.avgInputTokens * line.repeatedPrefixShare
                  ).toLocaleString()}{" "}
                  tok)
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`${line.id}-batch`}
                    className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Async / Batch Eligible
                    <InferredTag show={inferred.has("batchEligibleShare")} />
                  </label>
                  <span className="font-mono text-xs font-semibold tabular-nums text-zinc-900 dark:text-white">
                    {Math.round(line.batchEligibleShare * 100)}%
                  </span>
                </div>
                <input
                  id={`${line.id}-batch`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  suppressHydrationWarning
                  value={Math.round(line.batchEligibleShare * 100)}
                  onChange={(e) =>
                    updateLine(index, {
                      batchEligibleShare: Number(e.target.value) / 100,
                    })
                  }
                  className="mt-3 block w-full accent-indigo-600 dark:accent-indigo-400"
                />
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Jobs that can wait up to 24h (50% off)
                </p>
              </div>
            </div>
          </fieldset>
        );
      })}

      <button
        type="button"
        suppressHydrationWarning
        onClick={addLine}
        disabled={lines.length >= 12}
        className="liquid-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-zinc-800 transition-transform hover:scale-[1.02] disabled:opacity-40 dark:text-zinc-100"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add Workload Line
      </button>
    </div>
  );
}

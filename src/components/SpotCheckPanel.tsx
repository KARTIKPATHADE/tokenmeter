"use client";

import { ChevronDown, FlaskConical, Play } from "lucide-react";
import { useState } from "react";
import type { SpotCheckComparisonResult } from "@/lib/ai/spot-check";
import { LineOptimizationResult } from "@/lib/models/types";

interface SpotCheckPanelProps {
  lines: LineOptimizationResult[];
}

const MAX_SPOT_PROMPT = 400;

export function SpotCheckPanel({ lines }: SpotCheckPanelProps) {
  const [selectedLineId, setSelectedLineId] = useState(
    lines[0]?.lineId ?? ""
  );
  const [prompt, setPrompt] = useState(
    "Summarize in 2 crisp bullet points why prompt caching reduces API latency and token cost."
  );
  const [isRunning, setIsRunning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [comparison, setComparison] =
    useState<SpotCheckComparisonResult | null>(null);

  const activeLine =
    lines.find((l) => l.lineId === selectedLineId) ?? lines[0];

  if (!activeLine) return null;

  async function handleRun() {
    if (!activeLine) return;
    setErrorMessage(null);
    setIsRunning(true);

    try {
      const resp = await fetch("/api/spot-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          currentModelId: activeLine.currentModel.id,
          recommendedModelId: activeLine.recommendedModel.id,
        }),
      });
      const payload = await resp.json();
      if (!resp.ok) {
        setErrorMessage(payload.error || "Unable to run spot-check.");
        return;
      }
      setComparison(payload as SpotCheckComparisonResult);
    } catch {
      setErrorMessage("Network error while running spot-check.");
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <details className="liquid-glass group rounded-3xl p-5 sm:p-6">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="liquid-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-indigo-700 dark:text-indigo-300">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-white sm:text-base">
              Optional: Test a Prompt Side-by-Side
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Compare {activeLine.currentModel.name} vs{" "}
              {activeLine.recommendedModel.name} on a sample prompt.
            </p>
          </div>
        </div>
        <span className="liquid-pill inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-100">
          Open
          <ChevronDown
            className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </span>
      </summary>

      <div className="mt-4 space-y-3 border-t border-white/70 pt-4 dark:border-white/10">
        {lines.length > 1 && (
          <div>
            <label
              htmlFor="spot-check-line"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Workload to test
            </label>
            <select
              id="spot-check-line"
              value={activeLine.lineId}
              onChange={(e) => {
                setSelectedLineId(e.target.value);
                setComparison(null);
              }}
              className="liquid-input mt-1 block w-full max-w-md rounded-xl px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100"
            >
              {lines.map((l) => (
                <option key={l.lineId} value={l.lineId}>
                  {l.label}: {l.currentModel.name} vs {l.recommendedModel.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label
            htmlFor="spot-check-prompt"
            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Test Prompt ({MAX_SPOT_PROMPT - prompt.length} chars left)
          </label>
          <textarea
            id="spot-check-prompt"
            rows={2}
            maxLength={MAX_SPOT_PROMPT}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="liquid-input mt-1 block w-full rounded-2xl px-3.5 py-2.5 text-sm text-zinc-950 dark:text-zinc-100"
          />
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200/80 bg-red-50/85 p-3 text-sm text-red-900 dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-100"
          >
            {errorMessage}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Requires provider API keys configured on the server · max 3 checks/hr
          </span>
          <button
            type="button"
            disabled={isRunning || prompt.trim().length < 5}
            onClick={handleRun}
            className="liquid-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-zinc-900 transition-transform hover:scale-[1.02] disabled:opacity-50 dark:text-zinc-100"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {isRunning ? "Running..." : "Run Comparison"}
          </button>
        </div>

        {comparison && (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              { roleLabel: "Current Model", outcome: comparison.current },
              {
                roleLabel: "Recommended Model",
                outcome: comparison.recommended,
              },
            ].map(({ roleLabel, outcome }) => (
              <div
                key={`${roleLabel}-${outcome.modelId}`}
                className="liquid-glass-subtle rounded-2xl p-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/70 pb-2 dark:border-white/10">
                  <div>
                    <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      {roleLabel}
                    </div>
                    <div className="text-sm font-semibold text-zinc-950 dark:text-white">
                      {outcome.modelName}
                    </div>
                  </div>
                  {outcome.status === "ok" && (
                    <div className="text-right font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                      <div>{outcome.latencyMs}ms</div>
                      <div>
                        ${(outcome.estimatedCallCostUsd ?? 0).toFixed(6)}/call
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-3 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
                  {outcome.status === "ok"
                    ? outcome.outputText
                    : outcome.message}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}

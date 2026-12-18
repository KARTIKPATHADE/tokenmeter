"use client";

import { FlaskConical, Play } from "lucide-react";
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
    <section
      aria-labelledby="spot-check-heading"
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <FlaskConical
            className="h-4 w-4 text-indigo-600"
            aria-hidden="true"
          />
          <h3
            id="spot-check-heading"
            className="text-base font-semibold text-zinc-950"
          >
            Live Side-by-Side Spot Check (Optional)
          </h3>
        </div>
        <span className="text-xs text-zinc-600">
          Capped at {MAX_SPOT_PROMPT} chars · 220 output tokens · 3 checks/hr per IP
        </span>
      </div>

      <p className="mt-1 text-sm text-zinc-600">
        Paste one real prompt to compare{" "}
        <strong>{activeLine.currentModel.name}</strong> side-by-side against{" "}
        <strong>{activeLine.recommendedModel.name}</strong> (requires configured
        server API keys for each provider).
      </p>

      <div className="mt-4 space-y-3">
        {lines.length > 1 && (
          <div>
            <label
              htmlFor="spot-check-line"
              className="block text-xs font-medium text-zinc-700"
            >
              Workload Line to Spot-Check
            </label>
            <select
              id="spot-check-line"
              value={activeLine.lineId}
              onChange={(e) => {
                setSelectedLineId(e.target.value);
                setComparison(null);
              }}
              className="mt-1 block w-full max-w-md rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-950"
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
            className="block text-xs font-medium text-zinc-700"
          >
            Test Prompt ({MAX_SPOT_PROMPT - prompt.length} chars remaining)
          </label>
          <textarea
            id="spot-check-prompt"
            rows={2}
            maxLength={MAX_SPOT_PROMPT}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-950 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600/20"
          />
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
          >
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          disabled={isRunning || prompt.trim().length < 5}
          onClick={handleRun}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100 disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          {isRunning ? "Running Comparison..." : "Run Side-by-Side Spot-Check"}
        </button>
      </div>

      {comparison && (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            { roleLabel: "Current Model", outcome: comparison.current },
            { roleLabel: "Recommended Model", outcome: comparison.recommended },
          ].map(({ roleLabel, outcome }) => (
            <div
              key={`${roleLabel}-${outcome.modelId}`}
              className="rounded-lg border border-zinc-200 bg-zinc-50 p-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-2">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-600">
                    {roleLabel}
                  </div>
                  <div className="text-sm font-semibold text-zinc-950">
                    {outcome.modelName}
                  </div>
                </div>
                {outcome.status === "ok" && (
                  <div className="text-right font-mono text-[11px] text-zinc-600 tabular-nums">
                    <div>{outcome.latencyMs}ms</div>
                    <div>${(outcome.estimatedCallCostUsd ?? 0).toFixed(6)}/call</div>
                  </div>
                )}
              </div>

              <div className="mt-3 text-xs leading-relaxed text-zinc-800 whitespace-pre-wrap">
                {outcome.status === "ok"
                  ? outcome.outputText
                  : outcome.message}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

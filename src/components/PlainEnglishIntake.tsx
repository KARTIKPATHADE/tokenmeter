"use client";

import { AlertTriangle, Sparkles, Terminal } from "lucide-react";

interface PlainEnglishIntakeProps {
  description: string;
  onDescriptionChange: (value: string) => void;
  aiEnabled: boolean;
  onToggleAi: (enabled: boolean) => void;
  isLoading: boolean;
  errorMessage: string | null;
  fallbackNotice: string | null;
  onExtract: () => void;
  onUseSamplePrompt: () => void;
}

const MAX_CHARS = 1500;

export function PlainEnglishIntake({
  description,
  onDescriptionChange,
  aiEnabled,
  onToggleAi,
  isLoading,
  errorMessage,
  fallbackNotice,
  onExtract,
  onUseSamplePrompt,
}: PlainEnglishIntakeProps) {
  const remaining = MAX_CHARS - description.length;

  return (
    <section
      aria-labelledby="intake-heading"
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h2
              id="intake-heading"
              className="text-base font-semibold text-zinc-950"
            >
              Step 1 · Plain-English Workload Intake
            </h2>
          </div>
          <p className="mt-1 text-sm text-zinc-600">
            Skip manual token estimation. Describe your stack in plain English,
            then review and edit the extracted fields before we run any cost math.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={aiEnabled}
          onClick={() => onToggleAi(!aiEnabled)}
          className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
            aiEnabled
              ? "border-indigo-200 bg-indigo-50 text-indigo-900"
              : "border-zinc-300 bg-zinc-100 text-zinc-800"
          }`}
        >
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              aiEnabled ? "bg-indigo-600" : "bg-zinc-500"
            }`}
            aria-hidden="true"
          />
          {aiEnabled ? "AI Parser: On" : "AI Parser: Off (Manual)"}
        </button>
      </div>

      {!aiEnabled && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700"
        >
          <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600" aria-hidden="true" />
          <div>
            <strong>Manual mode active.</strong> AI intake is turned off — edit
            your workload lines directly in Step 2 below and click{" "}
            <span className="font-medium text-zinc-900">Calculate Savings</span>.
          </div>
        </div>
      )}

      {fallbackNotice && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <div>
            <strong>Switched to manual form:</strong> {fallbackNotice}
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
        >
          {errorMessage}
        </div>
      )}

      <div className="mt-4">
        <div className="flex items-center justify-between">
          <label
            htmlFor="plain-english-input"
            className="text-sm font-medium text-zinc-900"
          >
            Describe your LLM workloads
          </label>
          <button
            type="button"
            onClick={onUseSamplePrompt}
            className="text-xs font-medium text-indigo-700 hover:text-indigo-900 underline underline-offset-2"
          >
            Insert sample description
          </button>
        </div>
        <textarea
          id="plain-english-input"
          rows={3}
          maxLength={MAX_CHARS}
          disabled={!aiEnabled || isLoading}
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder='Example: "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
          className="mt-2 block w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-500 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600/20 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-500"
        />
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-zinc-600 tabular-nums">
            {remaining.toLocaleString()} characters remaining (max {MAX_CHARS.toLocaleString()}). AI only extracts fields — all cost math is deterministic code.
          </p>
          <button
            type="button"
            disabled={!aiEnabled || isLoading || description.trim().length < 10}
            onClick={onExtract}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {isLoading ? "Extracting workload..." : "Extract Workload Fields"}
          </button>
        </div>
      </div>
    </section>
  );
}

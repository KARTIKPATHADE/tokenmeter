"use client";

import { AlertTriangle, Sparkles, Terminal, Upload } from "lucide-react";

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
  onTriggerCsvUpload: () => void;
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
  onTriggerCsvUpload,
}: PlainEnglishIntakeProps) {
  const remaining = MAX_CHARS - description.length;

  return (
    <section
      aria-labelledby="intake-heading"
      className="liquid-glass rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="liquid-pill flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-indigo-700 dark:text-indigo-300">
            1
          </span>
          <div>
            <h2
              id="intake-heading"
              className="text-base font-semibold text-zinc-950 dark:text-white"
            >
              Describe your AI workload
            </h2>
            <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-300">
              Write how you use LLMs in plain English, upload a usage CSV, or edit lines directly below.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            suppressHydrationWarning
            onClick={onTriggerCsvUpload}
            className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-800 transition-transform hover:scale-[1.02] dark:text-zinc-100"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import CSV
          </button>
          <button
            type="button"
            role="switch"
            suppressHydrationWarning
            aria-checked={aiEnabled}
            onClick={() => onToggleAi(!aiEnabled)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
              aiEnabled
                ? "border-indigo-200/80 bg-indigo-50/80 text-indigo-800 shadow-xs dark:border-indigo-400/35 dark:bg-indigo-500/20 dark:text-indigo-200"
                : "border-white/75 bg-white/60 text-zinc-700 dark:border-white/15 dark:bg-white/8 dark:text-zinc-300"
            }`}
          >
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${
                aiEnabled ? "bg-indigo-600 dark:bg-indigo-400" : "bg-zinc-400"
              }`}
              aria-hidden="true"
            />
            {aiEnabled ? "AI Parser: On" : "Manual Mode"}
          </button>
        </div>
      </div>

      {!aiEnabled && (
        <div
          role="status"
          className="liquid-glass-subtle mt-4 flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-xs text-zinc-700 dark:text-zinc-300 sm:text-sm"
        >
          <Terminal className="h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
          <span>
            <strong className="text-zinc-900 dark:text-white">Manual mode active</strong> — edit your workloads in Step 2 below and click{" "}
            <strong className="text-zinc-900 dark:text-white">Calculate Savings</strong>.
          </span>
        </div>
      )}

      {fallbackNotice && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-2.5 text-sm text-amber-950 backdrop-blur-md dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-100"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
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
          className="mt-4 rounded-2xl border border-red-200/80 bg-red-50/80 px-4 py-2.5 text-sm text-red-900 backdrop-blur-md dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-100"
        >
          {errorMessage}
        </div>
      )}

      <div className="mt-4">
        <div className="flex items-center justify-between">
          <label
            htmlFor="plain-english-input"
            className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Workload description
          </label>
          <button
            type="button"
            suppressHydrationWarning
            onClick={onUseSamplePrompt}
            className="text-xs font-medium text-indigo-600 transition-colors hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            Insert sample
          </button>
        </div>
        <textarea
          id="plain-english-input"
          rows={3}
          maxLength={MAX_CHARS}
          suppressHydrationWarning
          disabled={!aiEnabled || isLoading}
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder='Example: "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
          className="liquid-input mt-1.5 block w-full rounded-2xl px-4 py-3 text-sm text-zinc-950 placeholder:text-zinc-400 disabled:cursor-not-allowed disabled:opacity-60 dark:text-zinc-100 dark:placeholder:text-zinc-500"
        />
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {remaining.toLocaleString()} chars left · AI only fills the form; all pricing math is deterministic.
          </p>
          <button
            type="button"
            suppressHydrationWarning
            disabled={!aiEnabled || isLoading || description.trim().length < 10}
            onClick={onExtract}
            className="liquid-btn-primary inline-flex items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-medium text-white transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-zinc-950"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {isLoading ? "Extracting..." : "Extract Workload"}
          </button>
        </div>
      </div>
    </section>
  );
}

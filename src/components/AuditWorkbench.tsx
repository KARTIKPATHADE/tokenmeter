"use client";

import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { calculateWorkloadReport } from "@/lib/engine/calculator";
import { formatUsd } from "@/lib/format";
import { parseUsageCsv } from "@/lib/import/csv-usage";
import { getModelsByProvider, MODEL_BY_ID } from "@/lib/models/catalog";
import { WORKLOAD_PRESETS } from "@/lib/models/presets";
import { WorkloadLineInput, WorkloadReportResult } from "@/lib/models/types";
import { WorkloadSubmissionSchema } from "@/lib/schemas/workload";
import { LandingSections } from "./LandingSections";
import { PlainEnglishIntake } from "./PlainEnglishIntake";
import { ResultsDashboard } from "./ResultsDashboard";
import { SaveReportPanel } from "./SaveReportPanel";
import { WorkloadLineEditor } from "./WorkloadLineEditor";

const STORAGE_KEY = "tokenmeter_workload_v1";

export function AuditWorkbench() {
  const defaultPreset = WORKLOAD_PRESETS[0];

  const [description, setDescription] = useState(
    defaultPreset.plainEnglishExample
  );
  const [lines, setLines] = useState<WorkloadLineInput[]>(defaultPreset.lines);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    defaultPreset.id
  );
  const [hydrated, setHydrated] = useState(false);

  const [aiEnabled, setAiEnabled] = useState(true);
  const [isExtracting, setIsExtracting] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  // Explicit review gate after AI extraction: user inspects inferred fields BEFORE cost math runs
  const [reviewBanner, setReviewBanner] = useState<{
    assumptionsSummary: string;
    modelUsed: string;
  } | null>(null);

  const [report, setReport] = useState<WorkloadReportResult | null>(null);
  const [reportVersion, setReportVersion] = useState(0);
  const [calculatedSignature, setCalculatedSignature] = useState<string | null>(
    null
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [defaultWantsCall, setDefaultWantsCall] = useState(false);
  const [defaultWantsAlerts, setDefaultWantsAlerts] = useState(false);

  const editorRef = useRef<HTMLElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const estimatedBaseline = useMemo(() => {
    return lines.reduce((sum, line) => {
      const model =
        MODEL_BY_ID[line.modelId] ?? getModelsByProvider(line.providerId)[0];
      if (!model) return sum;
      return (
        sum +
        (line.requestsPerMonth *
          (line.avgInputTokens * model.inputPer1M +
            line.avgOutputTokens * model.outputPer1M)) /
          1_000_000
      );
    }, 0);
  }, [lines]);

  // Restore saved form state from localStorage across page reloads
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as {
            description?: string;
            lines?: WorkloadLineInput[];
            hasCalculated?: boolean;
          };
          if (parsed.description) {
            setDescription(parsed.description);
          }
          if (parsed.lines) {
            const check = WorkloadSubmissionSchema.safeParse({
              lines: parsed.lines,
            });
            if (check.success) {
              setLines(check.data.lines);
              setActivePresetId(null);
              if (parsed.hasCalculated) {
                setReport(calculateWorkloadReport(check.data.lines));
                setCalculatedSignature(JSON.stringify(check.data.lines));
                setReportVersion((v) => v + 1);
              }
            }
          }
        }
      } catch {
        // Ignore corrupt localStorage entries
      } finally {
        setHydrated(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Persist form state cleanly on change
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          description,
          lines,
          hasCalculated: Boolean(report),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [description, lines, report, hydrated]);

  async function handleExtractWithAi() {
    setIntakeError(null);
    setFallbackNotice(null);
    setValidationError(null);
    setIsExtracting(true);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const payload = await response.json();

      if (!response.ok && !payload.fallback) {
        setIntakeError(
          payload.error || "Please enter a valid workload description."
        );
        return;
      }

      if (payload.fallback) {
        setFallbackNotice(payload.message);
        editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      // Clear previous results so user explicitly reviews inferred fields BEFORE calculation
      setLines(payload.lines);
      setActivePresetId(null);
      setReport(null);
      setCalculatedSignature(null);
      setReviewBanner({
        assumptionsSummary: payload.assumptionsSummary,
        modelUsed: payload.modelUsed,
      });
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setFallbackNotice(
        "Network error reaching AI intake. Switched to the manual workload editor below."
      );
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      setIsExtracting(false);
    }
  }

  function handleCalculate() {
    setValidationError(null);
    const parsed = WorkloadSubmissionSchema.safeParse({ lines });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setValidationError(
        issue?.message ?? "Please check your workload inputs before calculating."
      );
      return;
    }

    const nextReport = calculateWorkloadReport(parsed.data.lines);
    setReport(nextReport);
    setCalculatedSignature(JSON.stringify(parsed.data.lines));
    setReportVersion((v) => v + 1);
    setReviewBanner(null);
    setDefaultWantsCall(nextReport.savingsBand === "high");
    setDefaultWantsAlerts(nextReport.isAlreadyEfficient);

    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  }

  function handleLoadPreset(presetId: string) {
    const preset = WORKLOAD_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setDescription(preset.plainEnglishExample);
    setLines(preset.lines);
    setActivePresetId(preset.id);
    setReviewBanner(null);
    setFallbackNotice(null);
    setIntakeError(null);
    setValidationError(null);
    const nextReport = calculateWorkloadReport(preset.lines);
    setReport(nextReport);
    setCalculatedSignature(JSON.stringify(preset.lines));
    setReportVersion((v) => v + 1);
    setDefaultWantsCall(nextReport.savingsBand === "high");
    setDefaultWantsAlerts(nextReport.isAlreadyEfficient);
  }

  function handleReset() {
    setDescription(defaultPreset.plainEnglishExample);
    setLines(defaultPreset.lines);
    setActivePresetId(defaultPreset.id);
    setReport(null);
    setCalculatedSignature(null);
    setReviewBanner(null);
    setFallbackNotice(null);
    setIntakeError(null);
    setValidationError(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function scrollToSaveForm(options: { call?: boolean; alerts?: boolean }) {
    if (options.call !== undefined) setDefaultWantsCall(options.call);
    if (options.alerts !== undefined) setDefaultWantsAlerts(options.alerts);
    document
      .getElementById("save-report-panel")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleCsvFileSelected(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 1_000_000) {
      setValidationError("CSV file must be 1 MB or smaller.");
      return;
    }

    try {
      const text = await file.text();
      const parsed = parseUsageCsv(text);
      if (!parsed.ok) {
        setValidationError(parsed.error);
        return;
      }

      setLines(parsed.lines);
      setActivePresetId(null);
      setReport(null);
      setCalculatedSignature(null);
      setFallbackNotice(null);
      setIntakeError(null);
      setValidationError(null);
      setReviewBanner({
        assumptionsSummary: parsed.summary,
        modelUsed: "Console CSV Import",
      });
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setValidationError("Unable to read the selected CSV file.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-12 px-4 py-8 sm:px-6 sm:py-12">
      {/* Liquid Glass Hero */}
      <section className="space-y-7">
        <div className="liquid-glass rounded-3xl p-6 sm:p-10">
          <div className="max-w-3xl space-y-5">
            <div className="liquid-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200">
              <span
                className="inline-block h-2 w-2 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              7 Providers · 24 Verified Models · Zero Login Required
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-5xl">
              Stop overpaying frontier models for routine API calls.
            </h1>

            <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-lg">
              Describe your LLM usage or load a benchmark below. Get a clear,
              accurate breakdown across model downgrades, routing, caching, and batch pricing.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#workload-builder"
                className="liquid-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-zinc-950"
              >
                Start Cost Audit
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                suppressHydrationWarning
                onClick={handleCalculate}
                className="liquid-pill inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-zinc-900 transition-transform hover:scale-[1.02] dark:text-zinc-100"
              >
                Run Example Calculation
              </button>
            </div>
          </div>
        </div>

        {/* Benchmark Scenario Cards */}
        <div>
          <p className="px-1 text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Quick-start scenarios
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {WORKLOAD_PRESETS.map((preset) => {
              const isSelected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  suppressHydrationWarning
                  onClick={() => handleLoadPreset(preset.id)}
                  className={`rounded-2xl p-4 text-left transition-all hover:scale-[1.01] ${
                    isSelected
                      ? "liquid-glass ring-2 ring-indigo-500/35 dark:ring-indigo-400/45"
                      : "liquid-glass-subtle hover:bg-white/75 dark:hover:bg-white/10"
                  }`}
                >
                  <div className="text-sm font-semibold text-zinc-950 dark:text-white">
                    {preset.name}
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-300">
                    {preset.tagline}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Builder */}
      <div id="workload-builder" className="space-y-6 scroll-mt-24">
        <input
          ref={csvInputRef}
          type="file"
          accept=".csv,text/csv"
          suppressHydrationWarning
          onChange={handleCsvFileSelected}
          className="sr-only"
          aria-label="Import OpenAI or Anthropic usage CSV"
        />

        <PlainEnglishIntake
          description={description}
          onDescriptionChange={setDescription}
          aiEnabled={aiEnabled}
          onToggleAi={setAiEnabled}
          isLoading={isExtracting}
          errorMessage={intakeError}
          fallbackNotice={fallbackNotice}
          onExtract={handleExtractWithAi}
          onUseSamplePrompt={() => {
            setDescription(defaultPreset.plainEnglishExample);
            setIntakeError(null);
          }}
          onTriggerCsvUpload={() => csvInputRef.current?.click()}
        />

        <section
          ref={editorRef}
          aria-labelledby="editor-heading"
          className="space-y-4 scroll-mt-24"
        >
          <div className="flex flex-col gap-2 px-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="liquid-pill flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-indigo-700 dark:text-indigo-300">
                2
              </span>
              <div>
                <h2
                  id="editor-heading"
                  className="text-base font-semibold text-zinc-950 dark:text-white"
                >
                  Review &amp; adjust workloads
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-300">
                  Check each workload&apos;s model, volume, and caching/batch eligibility.
                </p>
              </div>
            </div>

            <button
              type="button"
              suppressHydrationWarning
              onClick={handleReset}
              className="liquid-pill inline-flex items-center gap-1.5 self-start rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition-transform hover:scale-[1.02] dark:text-zinc-200 sm:self-center"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Defaults
            </button>
          </div>

          {reviewBanner && (
            <div
              role="status"
              className="rounded-3xl border border-amber-200/80 bg-amber-50/80 p-4 text-sm text-amber-950 backdrop-blur-xl dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-100"
            >
              <div className="flex items-start gap-2.5">
                <Sparkles
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Review extracted fields ({reviewBanner.modelUsed})
                  </p>
                  <p className="text-amber-900 dark:text-amber-100/90">
                    Fields tagged{" "}
                    <span className="rounded-full bg-amber-200/90 px-2 py-0.5 text-xs font-medium dark:bg-amber-500/25 dark:text-amber-100">
                      AI inferred
                    </span>{" "}
                    were estimated from your note. Adjust anything below, then
                    click <strong>Calculate Savings Breakdown</strong>.
                  </p>
                  <p className="text-xs text-amber-800 dark:text-amber-200/90">
                    Summary: {reviewBanner.assumptionsSummary}
                  </p>
                </div>
              </div>
            </div>
          )}

          {validationError && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200/80 bg-red-50/85 p-3.5 text-sm text-red-900 backdrop-blur-md dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-100"
            >
              {validationError}
            </div>
          )}

          <WorkloadLineEditor
            lines={lines}
            onChange={(nextLines) => {
              setLines(nextLines);
              setActivePresetId(null);
            }}
          />

          {/* Summary & Calculate Bar */}
          <div className="liquid-glass flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-2.5 text-sm text-zinc-700 dark:text-zinc-300">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span>
                <strong className="text-zinc-950 dark:text-white">
                  {lines.length} workload{lines.length === 1 ? "" : "s"}
                </strong>{" "}
                · Est. baseline{" "}
                <strong className="font-mono tabular-nums text-zinc-950 dark:text-white">
                  {formatUsd(estimatedBaseline)}/mo
                </strong>
              </span>
            </div>
            <button
              type="button"
              suppressHydrationWarning
              onClick={handleCalculate}
              className="liquid-btn-accent inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              {reviewBanner
                ? "Confirm & Calculate Savings"
                : "Calculate Savings Breakdown"}
            </button>
          </div>
        </section>
      </div>

      {/* Results & Lead Capture (shown ONLY after calculation) */}
      {report && (
        <div
          ref={resultsRef}
          className="space-y-8 border-t border-white/75 pt-10 dark:border-white/10 scroll-mt-24"
        >
          {calculatedSignature !== null &&
            JSON.stringify(lines) !== calculatedSignature && (
              <div
                role="status"
                className="flex flex-col gap-3 rounded-3xl border border-amber-200/80 bg-amber-50/85 p-4 text-sm text-amber-950 backdrop-blur-xl dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between"
              >
                <span>
                  You updated workload values. Recalculate to refresh your savings report.
                </span>
                <button
                  type="button"
                  onClick={handleCalculate}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-950 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300"
                >
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  Recalculate Now
                </button>
              </div>
            )}
          <ResultsDashboard
            key={`results-${reportVersion}`}
            report={report}
            onRequestMeterlineCall={() => scrollToSaveForm({ call: true })}
            onRequestPriceAlerts={() => scrollToSaveForm({ alerts: true })}
          />
          <SaveReportPanel
            key={`save-${reportVersion}`}
            lines={lines}
            report={report}
            wantsMeterlineCall={defaultWantsCall}
            onChangeWantsMeterlineCall={setDefaultWantsCall}
            wantsPriceAlerts={defaultWantsAlerts}
            onChangeWantsPriceAlerts={setDefaultWantsAlerts}
          />
        </div>
      )}

      <LandingSections />
    </div>
  );
}

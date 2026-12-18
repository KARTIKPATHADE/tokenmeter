"use client";

import { Calculator, CheckCircle2, RotateCcw, Sparkles, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { calculateWorkloadReport } from "@/lib/engine/calculator";
import { parseUsageCsv } from "@/lib/import/csv-usage";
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
    <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-12">
      {/* Hero */}
      <section className="max-w-3xl space-y-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 shadow-2xs">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          7 Providers · Official Dec 2026 Pricing · Zero Login Required
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
          Stop overpaying frontier models for routine API calls.
        </h1>

        <p className="text-base leading-relaxed text-zinc-600 sm:text-lg">
          Paste your LLM workload in plain English. Get instant model downgrade,
          caching, batch, and routing savings backed by real pricing.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href="#workload-builder"
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Audit My LLM Spend
          </a>
          <button
            type="button"
            onClick={handleCalculate}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
          >
            Run Default Example
          </button>
        </div>

        {/* One-Click Presets */}
        <div className="pt-2">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-600">
            Or load an instant benchmark scenario:
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {WORKLOAD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset.id)}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-left text-xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
              >
                <span className="font-semibold text-zinc-900">
                  {preset.name}
                </span>
                <span className="ml-1.5 text-zinc-600">· {preset.tagline}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Builder */}
      <div id="workload-builder" className="space-y-6 scroll-mt-16">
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
        />

        <section ref={editorRef} aria-labelledby="editor-heading" className="space-y-4 scroll-mt-20">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="editor-heading"
                className="text-base font-semibold text-zinc-950"
              >
                Step 2 · Review &amp; Fine-Tune Workload Lines
              </h2>
              <p className="text-sm text-zinc-600">
                Supports OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek,
                Together AI (Llama), and Groq. Saved automatically across reloads.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start">
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileSelected}
                className="sr-only"
                aria-label="Import OpenAI or Anthropic usage CSV"
              />
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Import Usage CSV
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Form
              </button>
            </div>
          </div>

          {reviewBanner && (
            <div
              role="status"
              className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
            >
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Review extracted fields before calculating ({reviewBanner.modelUsed})
                  </p>
                  <p className="text-amber-900">
                    Fields highlighted with{" "}
                    <span className="rounded bg-amber-200 px-1.5 py-0.5 text-xs font-medium">
                      AI inferred
                    </span>{" "}
                    were estimated from your description. Edit any value below,
                    then click <strong>Confirm &amp; Calculate Savings</strong>.
                  </p>
                  <p className="text-xs text-amber-800">
                    Assumptions: {reviewBanner.assumptionsSummary}
                  </p>
                </div>
              </div>
            </div>
          )}

          {validationError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
            >
              {validationError}
            </div>
          )}

          <WorkloadLineEditor lines={lines} onChange={setLines} />

          <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-zinc-600">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>
                100% deterministic calculation — zero AI used in pricing or
                recommendations.
              </span>
            </div>
            <button
              type="button"
              onClick={handleCalculate}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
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
        <div ref={resultsRef} className="space-y-8 border-t border-zinc-200 pt-8 scroll-mt-16">
          {calculatedSignature !== null &&
            JSON.stringify(lines) !== calculatedSignature && (
              <div
                role="status"
                className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
              >
                <span>
                  Workload lines were edited after this calculation. Recalculate
                  to update your savings numbers and shareable snapshot.
                </span>
                <button
                  type="button"
                  onClick={handleCalculate}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-amber-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-950"
                >
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  Recalculate Now
                </button>
              </div>
            )}
          <ResultsDashboard
            key={`results-${reportVersion}`}
            report={report}
            onRequestMeterlineCall={() =>
              scrollToSaveForm({ call: true })
            }
            onRequestPriceAlerts={() =>
              scrollToSaveForm({ alerts: true })
            }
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

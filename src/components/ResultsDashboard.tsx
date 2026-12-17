import { ArrowRight, CheckCircle2, Info, ShieldCheck, TrendingDown } from "lucide-react";
import { formatUsd } from "@/lib/format";
import { getTierLabel } from "@/lib/models/tiers";
import { WorkloadReportResult } from "@/lib/models/types";
import { LeverChart } from "./LeverChart";
import { SpotCheckPanel } from "./SpotCheckPanel";

interface ResultsDashboardProps {
  report: WorkloadReportResult;
  onRequestMeterlineCall?: () => void;
  onRequestPriceAlerts?: () => void;
  isPublicShareView?: boolean;
}

export function ResultsDashboard({
  report,
  onRequestMeterlineCall,
  onRequestPriceAlerts,
  isPublicShareView = false,
}: ResultsDashboardProps) {
  const { totals, lines, savingsBand, isAlreadyEfficient } = report;

  return (
    <div className="space-y-6">
      {/* Headline Metric Cards */}
      <section aria-labelledby="results-headline">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="results-headline"
            className="text-lg font-semibold tracking-tight text-zinc-950"
          >
            Cost Audit Summary
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Deterministic calculation · Pricing verified Dec 2026
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-600">
              Current Monthly Spend
            </p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums text-zinc-950">
              {formatUsd(totals.currentMonthlySpend)}
              <span className="text-sm font-normal text-zinc-600">/mo</span>
            </p>
            <p className="mt-1 text-xs text-zinc-600 tabular-nums">
              {formatUsd(totals.currentMonthlySpend * 12)}/year at list rates
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-600">
              Optimized Monthly Spend
            </p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums text-zinc-950">
              {formatUsd(totals.optimisedMonthlySpend)}
              <span className="text-sm font-normal text-zinc-600">/mo</span>
            </p>
            <p className="mt-1 text-xs text-zinc-600 tabular-nums">
              {formatUsd(totals.meterlineMonthlySpend)}/mo with Meterline (-20%)
            </p>
          </div>

          <div
            className={`rounded-xl border p-5 shadow-xs ${
              isAlreadyEfficient
                ? "border-zinc-200 bg-white"
                : "border-emerald-300 bg-emerald-50/70"
            }`}
          >
            <p
              className={`text-xs font-medium uppercase tracking-wide ${
                isAlreadyEfficient ? "text-zinc-600" : "text-emerald-900"
              }`}
            >
              Estimated Annual Savings
            </p>
            <p
              className={`mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums ${
                isAlreadyEfficient ? "text-zinc-900" : "text-emerald-700"
              }`}
            >
              {formatUsd(totals.annualSavings)}
              <span className="text-sm font-normal">/yr</span>
            </p>
            <p
              className={`mt-1 text-xs font-medium tabular-nums ${
                isAlreadyEfficient ? "text-zinc-600" : "text-emerald-900"
              }`}
            >
              {formatUsd(totals.monthlySavings)}/mo ({totals.savingsPercent}% off)
            </p>
          </div>
        </div>
      </section>

      {/* Conditional High-Savings vs Already-Efficient Callout */}
      {savingsBand === "high" && (
        <section
          aria-label="Meterline committed capacity recommendation"
          className="rounded-xl border border-zinc-900 bg-zinc-950 p-6 text-white shadow-sm"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                High-Savings Workload Detected (&gt;$1,000/mo)
              </div>
              <h3 className="mt-2 text-lg font-semibold text-white">
                Capture an extra {formatUsd(totals.meterlineAdditionalMonthlySavings)}/mo with Meterline Committed Capacity
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                After model optimization ({formatUsd(totals.optimisedMonthlySpend)}
                /mo), Meterline&apos;s flat 20% committed-capacity discount and
                automated routing gateway drops your bill to{" "}
                <strong className="font-mono text-white">
                  {formatUsd(totals.meterlineMonthlySpend)}/mo
                </strong>{" "}
                — unlocking{" "}
                <strong className="font-mono text-emerald-300">
                  {formatUsd(totals.totalAnnualSavingsWithMeterline)}/year
                </strong>{" "}
                in total savings without rewriting provider SDKs.
              </p>
            </div>

            {!isPublicShareView && onRequestMeterlineCall && (
              <button
                type="button"
                onClick={onRequestMeterlineCall}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Save Report &amp; Book Call
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}

      {isAlreadyEfficient && (
        <section
          aria-label="Already efficient setup notice"
          className="rounded-xl border border-zinc-300 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-base font-semibold text-zinc-950">
                  Your setup is already lean — we won&apos;t invent fake savings
                </h3>
                <p className="mt-1 text-sm text-zinc-600">
                  Your potential savings are{" "}
                  <strong className="font-mono text-zinc-900">
                    {formatUsd(totals.monthlySavings)}/mo
                  </strong>{" "}
                  ({totals.savingsPercent}%). That is too small to justify an
                  engineering migration today. Leave your email if you want a
                  one-time alert whenever providers cut prices on your models.
                </p>
              </div>
            </div>

            {!isPublicShareView && onRequestPriceAlerts && (
              <button
                type="button"
                onClick={onRequestPriceAlerts}
                className="shrink-0 rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100"
              >
                Tell me when prices drop for my stack
              </button>
            )}
          </div>
        </section>
      )}

      {/* Lever Contribution Chart */}
      <LeverChart report={report} />

      {/* Per-Line Breakdowns */}
      <section aria-labelledby="line-breakdown-heading" className="space-y-5">
        <h3
          id="line-breakdown-heading"
          className="text-base font-semibold text-zinc-950"
        >
          Per-Workload Breakdown &amp; Top 3 Model Options
        </h3>

        {lines.map((line) => (
          <article
            key={line.lineId}
            className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6"
          >
            <div className="flex flex-col gap-3 border-b border-zinc-100 pb-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h4 className="text-base font-semibold text-zinc-950">
                  {line.label}
                </h4>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-zinc-700">
                  <span>
                    <strong>{line.currentModel.name}</strong> (
                    {formatUsd(line.currentMonthlyCost)}/mo)
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                  <span className="font-semibold text-indigo-700">
                    {line.recommendedModel.name}
                    {line.routerCompanionModel && line.routingEasyShare > 0
                      ? ` + ${Math.round(line.routingEasyShare * 100)}% ${line.routerCompanionModel.name}`
                      : ""}
                  </span>
                  <span>({formatUsd(line.optimisedMonthlyCost)}/mo)</span>
                </div>
              </div>

              <div className="shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-right">
                <div className="text-[11px] font-medium uppercase tracking-wide text-emerald-800">
                  Line Savings
                </div>
                <div className="font-mono text-lg font-bold tabular-nums text-emerald-700">
                  {formatUsd(line.totalMonthlySavings)}/mo
                </div>
              </div>
            </div>

            <p className="mt-3 text-sm text-zinc-800">{line.oneSentenceReason}</p>

            {/* Lever Pills */}
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-md bg-zinc-100 px-2.5 py-1 font-mono text-zinc-800 tabular-nums">
                Downgrade: {formatUsd(line.downgradeSavings)}
              </span>
              <span className="rounded-md bg-zinc-100 px-2.5 py-1 font-mono text-zinc-800 tabular-nums">
                Routing: {formatUsd(line.routingSavings)}
              </span>
              <span className="rounded-md bg-zinc-100 px-2.5 py-1 font-mono text-zinc-800 tabular-nums">
                Caching: {formatUsd(line.cachingSavings)}
              </span>
              <span className="rounded-md bg-zinc-100 px-2.5 py-1 font-mono text-zinc-800 tabular-nums">
                Batch: {formatUsd(line.batchSavings)}
              </span>
              <span className="rounded-md bg-zinc-900 px-2.5 py-1 font-mono text-white tabular-nums">
                Meterline (-20%): +{formatUsd(line.meterlineAdditionalSavings)}
              </span>
            </div>

            {/* Diagnostic notes */}
            <div className="mt-3 space-y-1 text-xs text-zinc-600">
              <p className="flex items-start gap-1.5">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                <span>{line.routingReason}</span>
              </p>
              {line.cachingNote && (
                <p className="flex items-start gap-1.5 text-amber-800">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{line.cachingNote}</span>
                </p>
              )}
            </div>

            {/* Top 3 Model Options: stacked cards on mobile, full table on md+ */}
            <div className="mt-4 space-y-2.5 md:hidden">
              <div className="text-xs font-medium text-zinc-600">
                Top 3 Eligible Models
              </div>
              {line.topThreeOptions.map((opt, optIdx) => (
                <div
                  key={opt.modelId}
                  className={`rounded-lg border p-3 text-xs ${
                    optIdx === 0
                      ? "border-indigo-200 bg-indigo-50/40"
                      : "border-zinc-200 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-zinc-950">
                        {opt.modelName}
                      </div>
                      <div className="text-zinc-600">
                        {opt.providerName} · {getTierLabel(opt.tierForTask)}
                      </div>
                    </div>
                    {optIdx === 0 && (
                      <span className="shrink-0 whitespace-nowrap rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800">
                        Best fit
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-4 font-mono tabular-nums">
                    <span className="text-zinc-700">
                      List: {formatUsd(opt.uncachedMonthlyCost)}
                    </span>
                    <span className="font-semibold text-emerald-700">
                      Cache+Batch: {formatUsd(opt.optimisedMonthlyCost)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-zinc-700">{opt.tradeOff}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-600">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Top 3 Eligible Models
                    </th>
                    <th scope="col" className="py-2 px-3 font-medium">
                      Quality Tier
                    </th>
                    <th scope="col" className="py-2 px-3 font-medium text-right">
                      List Cost
                    </th>
                    <th scope="col" className="py-2 px-3 font-medium text-right">
                      With Cache &amp; Batch
                    </th>
                    <th scope="col" className="py-2 pl-3 font-medium">
                      Trade-off
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {line.topThreeOptions.map((opt, optIdx) => (
                    <tr
                      key={opt.modelId}
                      className={
                        optIdx === 0 ? "bg-indigo-50/40" : "bg-white"
                      }
                    >
                      <td className="py-2.5 pr-3 font-medium text-zinc-950">
                        {opt.modelName}{" "}
                        <span className="font-normal text-zinc-600">
                          ({opt.providerName})
                        </span>
                        {optIdx === 0 && (
                          <span className="ml-1.5 inline-block whitespace-nowrap rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800">
                            Best fit
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-700 whitespace-nowrap">
                        {getTierLabel(opt.tierForTask)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-800">
                        {formatUsd(opt.uncachedMonthlyCost)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-emerald-700">
                        {formatUsd(opt.optimisedMonthlyCost)}
                      </td>
                      <td className="py-2.5 pl-3 text-zinc-700">
                        {opt.tradeOff}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        ))}
      </section>

      {!isPublicShareView && <SpotCheckPanel lines={lines} />}
    </div>
  );
}

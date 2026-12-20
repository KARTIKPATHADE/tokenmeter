import {
  ArrowRight,
  CheckCircle2,
  Info,
  ShieldCheck,
  TrendingDown,
} from "lucide-react";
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
      {/* Executive KPI Summary */}
      <section aria-labelledby="results-headline">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5">
            <span className="liquid-pill flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-emerald-700 dark:text-emerald-300">
              3
            </span>
            <h2
              id="results-headline"
              className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-white"
            >
              Cost Audit Summary
            </h2>
          </div>
          <span className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <ShieldCheck
              className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            Verified Dec 2026 pricing
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="liquid-glass rounded-3xl p-5 sm:p-6">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Current Monthly Bill
            </p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums text-zinc-950 dark:text-white">
              {formatUsd(totals.currentMonthlySpend)}
              <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">/mo</span>
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              {formatUsd(totals.currentMonthlySpend * 12)}/year at list rates
            </p>
          </div>

          <div className="liquid-glass rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Optimized Monthly Bill
              </p>
              {!isAlreadyEfficient && (
                <span className="rounded-full bg-indigo-50/90 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 tabular-nums dark:bg-indigo-500/20 dark:text-indigo-200">
                  -{totals.savingsPercent}%
                </span>
              )}
            </div>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums text-zinc-950 dark:text-white">
              {formatUsd(totals.optimisedMonthlySpend)}
              <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">/mo</span>
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              {formatUsd(totals.meterlineMonthlySpend)}/mo with Meterline (-20%)
            </p>
          </div>

          <div
            className={`rounded-3xl p-5 sm:p-6 ${
              isAlreadyEfficient ? "liquid-glass" : "liquid-glass-emerald"
            }`}
          >
            <p
              className={`text-xs font-medium ${
                isAlreadyEfficient
                  ? "text-zinc-500 dark:text-zinc-400"
                  : "text-emerald-900 dark:text-emerald-200"
              }`}
            >
              Estimated Annual Savings
            </p>
            <p
              className={`mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums ${
                isAlreadyEfficient
                  ? "text-zinc-900 dark:text-white"
                  : "text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {formatUsd(totals.annualSavings)}
              <span className="text-sm font-normal">/yr</span>
            </p>
            <p
              className={`mt-1 text-xs font-medium tabular-nums ${
                isAlreadyEfficient
                  ? "text-zinc-500 dark:text-zinc-400"
                  : "text-emerald-800 dark:text-emerald-200"
              }`}
            >
              {formatUsd(totals.monthlySavings)}/mo saved
            </p>
          </div>
        </div>
      </section>

      {/* High-Savings vs Already-Efficient Callout */}
      {savingsBand === "high" && (
        <section
          aria-label="Meterline committed capacity recommendation"
          className="liquid-glass-dark rounded-3xl p-6 text-white sm:p-7"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-3 py-0.5 text-xs font-medium text-emerald-300">
                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                High-Savings Opportunity (&gt;$1,000/mo)
              </div>
              <h3 className="mt-2.5 text-lg font-semibold text-white">
                Save an extra {formatUsd(totals.meterlineAdditionalMonthlySavings)}/mo with Meterline
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                A flat 20% committed-capacity discount lowers your optimized bill from{" "}
                {formatUsd(totals.optimisedMonthlySpend)}/mo to{" "}
                <strong className="font-mono text-white">
                  {formatUsd(totals.meterlineMonthlySpend)}/mo
                </strong>{" "}
                ({formatUsd(totals.totalAnnualSavingsWithMeterline)}/yr total savings).
              </p>
            </div>

            {!isPublicShareView && onRequestMeterlineCall && (
              <button
                type="button"
                onClick={onRequestMeterlineCall}
                className="liquid-pill inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white dark:text-white"
              >
                Save &amp; Book Call
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}

      {isAlreadyEfficient && (
        <section
          aria-label="Already efficient setup notice"
          className="liquid-glass rounded-3xl p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
                  Your setup is already lean
                </h3>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
                  Potential savings are only{" "}
                  <strong className="font-mono text-zinc-900 dark:text-white">
                    {formatUsd(totals.monthlySavings)}/mo
                  </strong>{" "}
                  ({totals.savingsPercent}%), so migrating isn&apos;t worth the engineering time today.
                </p>
              </div>
            </div>

            {!isPublicShareView && onRequestPriceAlerts && (
              <button
                type="button"
                onClick={onRequestPriceAlerts}
                className="liquid-pill shrink-0 rounded-full px-4 py-2 text-sm font-medium text-zinc-900 transition-transform hover:scale-[1.02] dark:text-zinc-100"
              >
                Get price-drop alerts
              </button>
            )}
          </div>
        </section>
      )}

      {/* Lever Contribution Chart */}
      <LeverChart report={report} />

      {/* Per-Line Breakdowns */}
      <section aria-labelledby="line-breakdown-heading" className="space-y-4">
        <h3
          id="line-breakdown-heading"
          className="px-1 text-base font-semibold text-zinc-950 dark:text-white"
        >
          Recommendations by Workload
        </h3>

        {lines.map((line) => {
          const leverPills = [
            { label: "Downgrade", val: line.downgradeSavings },
            { label: "Routing", val: line.routingSavings },
            { label: "Caching", val: line.cachingSavings },
            { label: "Batch", val: line.batchSavings },
          ];

          return (
            <article
              key={line.lineId}
              className="liquid-glass rounded-3xl p-5 sm:p-6"
            >
              <div className="flex flex-col gap-3 border-b border-white/70 pb-4 dark:border-white/10 md:flex-row md:items-center md:justify-between">
                <div>
                  <h4 className="text-base font-semibold text-zinc-950 dark:text-white">
                    {line.label}
                  </h4>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
                    <span>
                      <strong className="font-medium text-zinc-900 dark:text-white">
                        {line.currentModel.name}
                      </strong>{" "}
                      ({formatUsd(line.currentMonthlyCost)}/mo)
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 text-zinc-400"
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                      {line.recommendedModel.name}
                      {line.routerCompanionModel && line.routingEasyShare > 0
                        ? ` + ${Math.round(line.routingEasyShare * 100)}% ${line.routerCompanionModel.name}`
                        : ""}
                    </span>
                    <span className="font-medium text-zinc-900 dark:text-white">
                      ({formatUsd(line.optimisedMonthlyCost)}/mo)
                    </span>
                  </div>
                </div>

                <div className="liquid-glass-emerald shrink-0 rounded-2xl px-4 py-2 text-left md:text-right">
                  <div className="text-[11px] font-medium text-emerald-800 dark:text-emerald-200">
                    Monthly Savings
                  </div>
                  <div className="font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {formatUsd(line.totalMonthlySavings)}/mo
                  </div>
                </div>
              </div>

              <p className="mt-3 text-sm text-zinc-700 dark:text-zinc-300">
                {line.oneSentenceReason}
              </p>

              {/* Lever Pills */}
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {leverPills.map((pill) => (
                  <span
                    key={pill.label}
                    className={`rounded-full px-3 py-1 font-mono tabular-nums ${
                      pill.val > 0
                        ? "liquid-pill font-medium text-zinc-900 dark:text-zinc-100"
                        : "border border-white/60 bg-white/35 text-zinc-400 dark:border-white/10 dark:bg-white/5 dark:text-zinc-500"
                    }`}
                  >
                    {pill.label}: {formatUsd(pill.val)}
                  </span>
                ))}
                <span className="liquid-btn-primary rounded-full px-3 py-1 font-mono text-white tabular-nums dark:text-zinc-950">
                  Meterline (-20%): +{formatUsd(line.meterlineAdditionalSavings)}
                </span>
              </div>

              {/* Diagnostic notes */}
              <div className="mt-3 space-y-1 text-xs text-zinc-600 dark:text-zinc-300">
                <p className="flex items-start gap-1.5">
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400"
                    aria-hidden="true"
                  />
                  <span>{line.routingReason}</span>
                </p>
                {line.cachingNote && (
                  <p className="flex items-start gap-1.5 text-amber-800 dark:text-amber-300">
                    <Info
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{line.cachingNote}</span>
                  </p>
                )}
              </div>

              {/* Top 3 Model Options: stacked cards on mobile, clean table on md+ */}
              <div className="mt-4 space-y-2.5 md:hidden">
                <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Top 3 Model Options
                </div>
                {line.topThreeOptions.map((opt, optIdx) => (
                  <div
                    key={opt.modelId}
                    className={`rounded-2xl p-3.5 text-xs ${
                      optIdx === 0
                        ? "border border-indigo-200/80 bg-indigo-50/50 backdrop-blur-md dark:border-indigo-400/30 dark:bg-indigo-500/15"
                        : "liquid-glass-subtle"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-zinc-950 dark:text-white">
                          {opt.modelName}
                        </div>
                        <div className="text-zinc-500 dark:text-zinc-400">
                          {opt.providerName} · {getTierLabel(opt.tierForTask)}
                        </div>
                      </div>
                      {optIdx === 0 && (
                        <span className="shrink-0 whitespace-nowrap rounded-full bg-indigo-100/90 px-2 py-0.5 text-[10px] font-semibold text-indigo-800 dark:bg-indigo-500/30 dark:text-indigo-200">
                          Best fit
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-center gap-4 font-mono tabular-nums">
                      <span className="text-zinc-600 dark:text-zinc-300">
                        List: {formatUsd(opt.uncachedMonthlyCost)}
                      </span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Optimized: {formatUsd(opt.optimisedMonthlyCost)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-zinc-600 dark:text-zinc-300">{opt.tradeOff}</p>
                  </div>
                ))}
              </div>

              <div className="liquid-glass-subtle mt-4 hidden overflow-x-auto rounded-2xl px-4 py-2 md:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200/70 text-zinc-500 dark:border-white/10 dark:text-zinc-400">
                      <th scope="col" className="py-2 pr-3 font-medium">
                        Top 3 Model Options
                      </th>
                      <th scope="col" className="py-2 px-3 font-medium">
                        Quality Tier
                      </th>
                      <th
                        scope="col"
                        className="py-2 px-3 font-medium text-right"
                      >
                        List Cost
                      </th>
                      <th
                        scope="col"
                        className="py-2 px-3 font-medium text-right"
                      >
                        With Cache &amp; Batch
                      </th>
                      <th scope="col" className="py-2 pl-3 font-medium">
                        Trade-off
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/50 dark:divide-white/8">
                    {line.topThreeOptions.map((opt, optIdx) => (
                      <tr
                        key={opt.modelId}
                        className={
                          optIdx === 0 ? "bg-indigo-50/40 dark:bg-indigo-500/12" : "bg-transparent"
                        }
                      >
                        <td className="py-2.5 pr-3 font-medium text-zinc-950 dark:text-white">
                          {opt.modelName}{" "}
                          <span className="font-normal text-zinc-500 dark:text-zinc-400">
                            ({opt.providerName})
                          </span>
                          {optIdx === 0 && (
                            <span className="ml-1.5 inline-block whitespace-nowrap rounded-full bg-indigo-100/90 px-2 py-0.5 text-[10px] font-semibold text-indigo-800 dark:bg-indigo-500/30 dark:text-indigo-200">
                              Best fit
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
                          {getTierLabel(opt.tierForTask)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                          {formatUsd(opt.uncachedMonthlyCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                          {formatUsd(opt.optimisedMonthlyCost)}
                        </td>
                        <td className="py-2.5 pl-3 text-zinc-600 dark:text-zinc-300">
                          {opt.tradeOff}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          );
        })}
      </section>

      {!isPublicShareView && <SpotCheckPanel lines={lines} />}
    </div>
  );
}

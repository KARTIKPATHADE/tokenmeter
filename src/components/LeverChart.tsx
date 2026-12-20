import { formatUsd } from "@/lib/format";
import { WorkloadReportResult } from "@/lib/models/types";

interface LeverChartProps {
  report: WorkloadReportResult;
}

export function LeverChart({ report }: LeverChartProps) {
  const { totals } = report;
  const maxSpend = Math.max(totals.currentMonthlySpend, 1);

  const levers = [
    {
      key: "downgrade",
      label: "1. Right-Size Model",
      sublabel: "Switch to cheapest model passing quality tier",
      amount: totals.downgradeSavings,
      colorClass: "bg-gradient-to-r from-indigo-500 to-indigo-600",
    },
    {
      key: "routing",
      label: "2. Route Simple Requests",
      sublabel: "Send routine turns to a smaller companion model",
      amount: totals.routingSavings,
      colorClass: "bg-gradient-to-r from-sky-400 to-sky-600",
    },
    {
      key: "caching",
      label: "3. Cache Repeated Prompts",
      sublabel: "Discount repeated prompt prefixes on target models",
      amount: totals.cachingSavings,
      colorClass: "bg-gradient-to-r from-emerald-400 to-emerald-600",
    },
    {
      key: "batch",
      label: "4. Batch Overnight Jobs",
      sublabel: "50% off eligible async requests",
      amount: totals.batchSavings,
      colorClass: "bg-gradient-to-r from-teal-400 to-teal-600",
    },
    {
      key: "meterline",
      label: "5. Meterline Bulk Rate (-20%)",
      sublabel: "20% discount applied on top of optimized spend",
      amount: totals.meterlineAdditionalMonthlySavings,
      colorClass: "bg-gradient-to-r from-zinc-700 to-zinc-950 dark:from-zinc-300 dark:to-white",
    },
  ];

  const barMax = Math.max(
    totals.monthlySavings + totals.meterlineAdditionalMonthlySavings,
    maxSpend * 0.25,
    1
  );

  return (
    <section
      aria-labelledby="lever-chart-heading"
      className="liquid-glass rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h3
          id="lever-chart-heading"
          className="text-base font-semibold text-zinc-950 dark:text-white"
        >
          Where Your Savings Come From
        </h3>
        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Sequential steps · zero double-counting
        </span>
      </div>

      {/* Baseline vs Optimized Comparison */}
      <div className="liquid-glass-subtle mt-4 space-y-3 rounded-2xl p-4">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <span>Current Monthly Bill</span>
            <span className="font-mono font-semibold tabular-nums text-zinc-950 dark:text-white">
              {formatUsd(totals.currentMonthlySpend)}/mo
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-950/8 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-zinc-400/90 dark:bg-zinc-500"
              style={{ width: "100%" }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <span>Optimized Monthly Bill</span>
            <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatUsd(totals.optimisedMonthlySpend)}/mo (
              {totals.savingsPercent}% saved)
            </span>
          </div>
          <div
            className="mt-1.5 flex h-2.5 w-full overflow-hidden rounded-full bg-zinc-950/8 dark:bg-white/10"
            role="img"
            aria-label={`Optimized spend is ${formatUsd(totals.optimisedMonthlySpend)} compared to ${formatUsd(totals.currentMonthlySpend)} baseline`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all"
              style={{
                width: `${Math.max(
                  2,
                  Math.min(
                    100,
                    (totals.optimisedMonthlySpend / maxSpend) * 100
                  )
                )}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Per-Lever Horizontal Bars */}
      <div className="mt-5 space-y-3.5">
        {levers.map((lever) => {
          const widthPct =
            lever.amount > 0
              ? Math.max(3, Math.min(100, (lever.amount / barMax) * 100))
              : 0;
          return (
            <div key={lever.key}>
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {lever.label}
                  </span>
                  <span className="ml-2 hidden text-xs text-zinc-500 dark:text-zinc-400 sm:inline">
                    {lever.sublabel}
                  </span>
                </div>
                <span
                  className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${
                    lever.amount > 0 ? "text-zinc-950 dark:text-white" : "text-zinc-400 dark:text-zinc-500"
                  }`}
                >
                  {lever.amount > 0 ? `-${formatUsd(lever.amount)}/mo` : "$0/mo"}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-950/6 dark:bg-white/10">
                <div
                  className={`h-full rounded-full ${lever.colorClass}`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <details className="mt-5 border-t border-white/70 pt-3.5 text-xs text-zinc-600 dark:border-white/10 dark:text-zinc-400">
        <summary className="cursor-pointer font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white">
          How we prevent double-counting
        </summary>
        <p className="mt-2 leading-relaxed">
          Prompt caching is calculated only on remaining tokens of your{" "}
          <em>recommended</em> models (never at replaced flagship rates). Routing
          only applies when the recommended model is Tier 1 or Tier 2, and batch
          discounts respect providers where batch and caching do not stack.
        </p>
      </details>
    </section>
  );
}

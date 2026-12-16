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
      label: "1. Model Downgrade",
      sublabel: "Switch to cheapest model passing quality tier",
      amount: totals.downgradeSavings,
      colorClass: "bg-indigo-600",
    },
    {
      key: "routing",
      label: "2. Smart Request Routing",
      sublabel: "Send routine turns to companion small model",
      amount: totals.routingSavings,
      colorClass: "bg-sky-600",
    },
    {
      key: "caching",
      label: "3. Prompt Caching",
      sublabel: "Cache repeated prefix on remaining target traffic",
      amount: totals.cachingSavings,
      colorClass: "bg-emerald-600",
    },
    {
      key: "batch",
      label: "4. Async Batch Pricing",
      sublabel: "50% off eligible deferred requests",
      amount: totals.batchSavings,
      colorClass: "bg-teal-600",
    },
    {
      key: "meterline",
      label: "5. Meterline Committed (+20%)",
      sublabel: "Flat 20% discount applied on top of optimized spend",
      amount: totals.meterlineAdditionalMonthlySavings,
      colorClass: "bg-zinc-900",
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
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h3
          id="lever-chart-heading"
          className="text-base font-semibold text-zinc-950"
        >
          Savings Contribution by Optimization Lever
        </h3>
        <span className="text-xs font-medium text-zinc-600">
          Sequential waterfall — zero double-counting
        </span>
      </div>

      {/* Baseline vs Optimized Stacked Comparison */}
      <div className="mt-5 space-y-2.5 rounded-lg border border-zinc-100 bg-zinc-50 p-4">
        <div className="flex items-center justify-between text-xs font-medium text-zinc-700">
          <span>Current Monthly Baseline</span>
          <span className="font-mono tabular-nums text-zinc-950">
            {formatUsd(totals.currentMonthlySpend)}/mo
          </span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200">
          <div
            className="h-full rounded-full bg-zinc-500"
            style={{ width: "100%" }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-xs font-medium text-zinc-700">
          <span>Optimized Self-Serve Spend (after Levers 1–4)</span>
          <span className="font-mono tabular-nums font-semibold text-emerald-700">
            {formatUsd(totals.optimisedMonthlySpend)}/mo (
            {totals.savingsPercent}% saved)
          </span>
        </div>
        <div
          className="flex h-3 w-full overflow-hidden rounded-full bg-zinc-200"
          role="img"
          aria-label={`Optimized spend is ${formatUsd(totals.optimisedMonthlySpend)} compared to ${formatUsd(totals.currentMonthlySpend)} baseline`}
        >
          <div
            className="h-full bg-emerald-600 transition-all"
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
                  <span className="text-sm font-medium text-zinc-900">
                    {lever.label}
                  </span>
                  <span className="ml-2 hidden text-xs text-zinc-600 sm:inline">
                    {lever.sublabel}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-zinc-950">
                  {lever.amount > 0 ? `-${formatUsd(lever.amount)}/mo` : "$0/mo"}
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className={`h-full rounded-full ${lever.colorClass}`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-5 border-t border-zinc-100 pt-3.5 text-xs leading-relaxed text-zinc-600">
        <strong>How double-counting is prevented:</strong> Prompt caching is
        calculated only on the remaining tokens of your <em>recommended</em>{" "}
        models (never at the replaced flagship rate). Routing applies only if
        your recommended model is Tier 1 or Tier 2. Batch discounts apply on the
        post-cache cost of deferred requests (respecting providers where batch
        and caching do not stack).
      </p>
    </section>
  );
}

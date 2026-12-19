import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Download, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { getPublicReportBySlug } from "@/lib/db/store";
import { formatNumber, formatUsd } from "@/lib/format";
import { TASK_TYPE_LABELS } from "@/lib/models/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const record = await getPublicReportBySlug(slug);

  if (!record) {
    return {
      title: "Report Not Found",
      description: "This TokenMeter cost report does not exist or has expired.",
    };
  }

  const { totals, lines, isAlreadyEfficient } = record.result;
  const title = isAlreadyEfficient
    ? `LLM Cost Audit: Already Lean (${formatUsd(totals.currentMonthlySpend)}/mo)`
    : `Save ${formatUsd(totals.annualSavings)}/yr on LLM APIs (${totals.savingsPercent}% off)`;

  const description = `Current spend ${formatUsd(totals.currentMonthlySpend)}/mo -> Optimized ${formatUsd(totals.optimisedMonthlySpend)}/mo across ${lines.length} workload${lines.length === 1 ? "" : "s"}. Audited with TokenMeter.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

async function PublicReportLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const record = await getPublicReportBySlug(slug);

  if (!record) {
    notFound();
  }

  const { workloadLines, result, createdAt } = record;
  const createdLabel = new Date(createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Public Shared Report · Email &amp; company stripped
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            LLM Workload Optimization Audit
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Generated {createdLabel} · {workloadLines.length} workload line
            {workloadLines.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={`/api/reports/${slug}/export`}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export JSON
          </a>
          <Link
            href="/"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
          >
            Audit Your Own Stack
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Public Workload Volumes Table */}
      <section
        aria-labelledby="public-volumes-heading"
        className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <h2
          id="public-volumes-heading"
          className="text-base font-semibold text-zinc-950"
        >
          Audited Workload Volumes
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-600">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Workload
                </th>
                <th scope="col" className="py-2 px-3 font-medium">
                  Task
                </th>
                <th scope="col" className="py-2 px-3 font-medium text-right">
                  Requests/mo
                </th>
                <th scope="col" className="py-2 px-3 font-medium text-right">
                  Avg In / Out Tokens
                </th>
                <th scope="col" className="py-2 px-3 font-medium text-right">
                  Repeated Prefix
                </th>
                <th scope="col" className="py-2 pl-3 font-medium text-right">
                  Batch Eligible
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {workloadLines.map((wl) => (
                <tr key={wl.id}>
                  <td className="py-2.5 pr-3 font-medium text-zinc-950">
                    {wl.label}
                  </td>
                  <td className="py-2.5 px-3 text-zinc-700">
                    {TASK_TYPE_LABELS[wl.taskType]}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-800">
                    {formatNumber(wl.requestsPerMonth)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-800">
                    {formatNumber(wl.avgInputTokens)} /{" "}
                    {formatNumber(wl.avgOutputTokens)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-800">
                    {Math.round(wl.repeatedPrefixShare * 100)}%
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-zinc-800">
                    {Math.round(wl.batchEligibleShare * 100)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ResultsDashboard report={result} isPublicShareView />
    </div>
  );
}

function ReportLoadingSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div className="h-28 animate-pulse rounded-xl bg-zinc-200" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="h-28 animate-pulse rounded-xl bg-zinc-200" />
        <div className="h-28 animate-pulse rounded-xl bg-zinc-200" />
        <div className="h-28 animate-pulse rounded-xl bg-zinc-200" />
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-zinc-200" />
    </div>
  );
}

export default function PublicReportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <>
      <Navbar showMethodologyLink={false} />
      <main id="main-content" className="flex-1">
        <Suspense fallback={<ReportLoadingSkeleton />}>
          <PublicReportLoader params={params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

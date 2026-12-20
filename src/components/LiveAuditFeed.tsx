"use client";

import type { SealedLiveQuery } from "@neon/realtime/client";
import { useLiveQuery } from "@neon/realtime-react";
import { Activity, ArrowRight, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatUsd } from "@/lib/format";
import type { AuditFeedRow } from "@/lib/realtime/types";

interface LiveAuditFeedProps {
  initialData: AuditFeedRow[];
  sealedQuery: SealedLiveQuery<AuditFeedRow>;
}

function LocalTime({ value }: { value: Date | string }) {
  const [formatted, setFormatted] = useState<string>("");
  const dateObj = value instanceof Date ? value : new Date(value);
  const iso = Number.isNaN(dateObj.getTime()) ? "" : dateObj.toISOString();

  useEffect(() => {
    if (!iso) return;
    const timer = window.setTimeout(() => {
      setFormatted(
        new Date(iso).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [iso]);

  return (
    <time dateTime={iso} className="font-mono text-[11px] text-zinc-600 tabular-nums dark:text-zinc-400">
      {formatted}
    </time>
  );
}

export function LiveAuditFeed({ initialData, sealedQuery }: LiveAuditFeedProps) {
  const [query] = useState(sealedQuery);
  const [lastTxId, setLastTxId] = useState<string | null>(null);
  const [liveSyncCount, setLiveSyncCount] = useState(0);
  const seenInitialRef = useRef(false);

  const refreshQuery = useCallback(async () => {
    const res = await fetch("/api/live/audit-feed", { method: "POST" });
    if (!res.ok) {
      throw new Error(`Could not refresh live query (${res.status})`);
    }
    return (await res.json()) as SealedLiveQuery<AuditFeedRow>;
  }, []);

  const { data, status, error, utils } = useLiveQuery(query, {
    refreshQuery,
    initialData,
  });

  useEffect(() => {
    return utils.onUpdate((update) => {
      if (update.type === "changes") {
        setLiveSyncCount((c) => c + 1);
        const latestTx = update.batch.txids[update.batch.txids.length - 1];
        if (latestTx) {
          setLastTxId(latestTx);
        }
      } else if (update.type === "rows") {
        if (seenInitialRef.current) {
          setLiveSyncCount((c) => c + 1);
        } else {
          seenInitialRef.current = true;
        }
      }
    });
  }, [utils]);

  const rows = data ?? initialData;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6">
      <section
        aria-labelledby="live-audit-feed-heading"
        className="liquid-glass rounded-3xl p-5 sm:p-6"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <h2
                id="live-audit-feed-heading"
                className="text-base font-semibold text-zinc-950 dark:text-white"
              >
                Live Saved Audit Feed
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-300">
              Anonymized public audits streamed live from Neon Lakebase Postgres
              via Neon Realtime (emails &amp; companies excluded).
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {(lastTxId || liveSyncCount > 0) && (
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-mono text-[11px] text-zinc-700 tabular-nums dark:bg-white/10 dark:text-zinc-300">
                {lastTxId
                  ? `tx ${lastTxId}`
                  : `${liveSyncCount} live update${liveSyncCount === 1 ? "" : "s"}`}
              </span>
            )}
            <span
              role="status"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                status === "live"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200"
                  : status === "error"
                    ? "border-red-200 bg-red-50 text-red-900 dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-200"
                    : "border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-white/15 dark:bg-white/8 dark:text-zinc-300"
              }`}
            >
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  status === "live"
                    ? "bg-emerald-600 dark:bg-emerald-400"
                    : status === "error"
                      ? "bg-red-600 dark:bg-red-400"
                      : "bg-amber-500"
                }`}
                aria-hidden="true"
              />
              {status === "live"
                ? "Live · Neon Realtime"
                : status === "stale"
                  ? "Refreshing query..."
                  : status === "error"
                    ? "Stream unavailable"
                    : "Connecting..."}
            </span>
          </div>
        </div>

        {status === "error" && (
          <p role="alert" className="mt-3 text-xs text-red-700 dark:text-red-400">
            Live updates stopped: {error.message}
          </p>
        )}

        {rows.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-zinc-200/80 bg-zinc-50/70 px-4 py-5 text-center text-xs text-zinc-600 dark:border-white/15 dark:bg-white/5 dark:text-zinc-400">
            No shared audits yet — save a report above to see it stream live here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-200/60 dark:divide-white/8">
            {rows.map((row) => (
              <li
                key={row.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-950 dark:text-white">
                    <span>{row.workload_summary}</span>
                    <LocalTime value={row.created_at} />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                    <span>{row.primary_model}</span>
                    <ArrowRight className="h-3 w-3 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                    <span className="font-medium text-indigo-700 dark:text-indigo-300">
                      {row.recommended_model}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-start sm:self-center">
                  <span className="rounded-full bg-emerald-50/90 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                    -{formatUsd(row.monthly_savings_usd)}/mo ({row.savings_percent}%)
                  </span>
                  <Link
                    href={`/r/${row.report_slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                  >
                    View
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

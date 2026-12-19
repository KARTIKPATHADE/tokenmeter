import "server-only";

import { parseEnv } from "@neon/env";
import {
  createRealtime,
  rawSql,
  type SealedLiveQuery,
} from "@neon/realtime/server";
import neonConfig from "../../../neon";
import { getDatabaseName, isPostgresConfigured } from "../db/connection";
import { getRecentAuditFeedRows } from "../db/store";
import { AuditFeedRow } from "./types";

export const AUDIT_FEED_LIMIT = 6;

export function getPublicRealtimeUrl(): string | null {
  return (
    process.env.NEXT_PUBLIC_NEON_REALTIME_URL?.trim() ||
    process.env.NEON_REALTIME_URL?.trim() ||
    null
  );
}

export function isRealtimeConfigured(): boolean {
  return Boolean(
    process.env.NEON_REALTIME_SECRET?.trim() &&
      getPublicRealtimeUrl() &&
      isPostgresConfigured()
  );
}

export function getRealtimeServer() {
  const { realtime } = parseEnv(neonConfig, [
    "NEON_REALTIME_SECRET",
    "NEON_REALTIME_URL",
  ]);
  return createRealtime({
    secret: realtime.secret,
    db: getDatabaseName(),
    debugMode: process.env.NODE_ENV === "development",
  });
}

export function recentAuditFeedQuery(limit = AUDIT_FEED_LIMIT) {
  return rawSql<AuditFeedRow>(
    `SELECT id, report_slug, workload_summary, primary_model, recommended_model, monthly_savings_usd, savings_percent, created_at
     FROM audit_feed
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit]
  );
}

export async function sealRecentAuditFeed(
  limit = AUDIT_FEED_LIMIT
): Promise<SealedLiveQuery<AuditFeedRow>> {
  const realtime = getRealtimeServer();
  return realtime.seal({ query: recentAuditFeedQuery(limit) });
}

export async function loadInitialAuditFeed(
  limit = AUDIT_FEED_LIMIT
): Promise<{
  initialData: AuditFeedRow[];
  sealedQuery: SealedLiveQuery<AuditFeedRow>;
}> {
  const [initialData, sealedQuery] = await Promise.all([
    getRecentAuditFeedRows(limit),
    sealRecentAuditFeed(limit),
  ]);

  return { initialData, sealedQuery };
}

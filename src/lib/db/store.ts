import crypto from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { TASK_TYPE_LABELS } from "../models/catalog";
import { WorkloadLineInput, WorkloadReportResult } from "../models/types";
import { AuditFeedRow } from "../realtime/types";
import { uploadReportSnapshot } from "../storage/object-store";
import {
  getDirectNeonSql,
  getNeonSql,
  isPostgresConfigured,
} from "./connection";

export { isPostgresConfigured };

export interface PublicReportRecord {
  slug: string;
  workloadLines: WorkloadLineInput[];
  result: WorkloadReportResult;
  createdAt: string;
  storageKey?: string | null;
}

export interface LeadSubmissionRecord {
  id: string;
  reportSlug: string;
  email: string;
  companyName: string | null;
  role: string | null;
  spendBand: string | null;
  wantsPriceAlerts: boolean;
  wantsMeterlineCall: boolean;
  monthlySavingsUsd: number;
  createdAt: string;
}

interface LocalStoreShape {
  reports: Record<string, PublicReportRecord>;
  leads: LeadSubmissionRecord[];
  rateLimits: Record<string, { count: number; resetAtMs: number }>;
  dailyAiUsage: Record<string, { spentUsd: number; requestCount: number }>;
}

function getLocalStorePath(): string {
  return (
    process.env.TOKENMETER_LOCAL_STORE_PATH?.trim() ||
    path.join(process.cwd(), ".data", "store.json")
  );
}

let schemaPromise: Promise<void> | null = null;
let localWriteLock: Promise<void> = Promise.resolve();

async function ensurePostgresSchema(): Promise<void> {
  const sql = getDirectNeonSql();
  if (!sql) return;

  if (!schemaPromise) {
    schemaPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS reports (
          slug TEXT PRIMARY KEY,
          workload_json JSONB NOT NULL,
          result_json JSONB NOT NULL,
          storage_key TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        ALTER TABLE reports ADD COLUMN IF NOT EXISTS storage_key TEXT
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS leads (
          id TEXT PRIMARY KEY,
          report_slug TEXT NOT NULL REFERENCES reports(slug) ON DELETE CASCADE,
          email TEXT NOT NULL,
          company_name TEXT,
          role TEXT,
          spend_band TEXT,
          wants_price_alerts BOOLEAN NOT NULL DEFAULT FALSE,
          wants_meterline_call BOOLEAN NOT NULL DEFAULT FALSE,
          monthly_savings_usd NUMERIC(12, 2) NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS rate_limits (
          bucket_key TEXT PRIMARY KEY,
          count INTEGER NOT NULL,
          reset_at TIMESTAMPTZ NOT NULL
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS daily_ai_usage (
          usage_date TEXT PRIMARY KEY,
          spent_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
          request_count INTEGER NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS audit_feed (
          id TEXT PRIMARY KEY,
          report_slug TEXT NOT NULL,
          workload_summary TEXT NOT NULL,
          primary_model TEXT NOT NULL,
          recommended_model TEXT NOT NULL,
          monthly_savings_usd INTEGER NOT NULL DEFAULT 0,
          savings_percent INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }

  return schemaPromise;
}

async function readLocalStore(): Promise<LocalStoreShape> {
  try {
    const raw = await readFile(/*turbopackIgnore: true*/ getLocalStorePath(), "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalStoreShape>;
    return {
      reports: parsed.reports ?? {},
      leads: parsed.leads ?? [],
      rateLimits: parsed.rateLimits ?? {},
      dailyAiUsage: parsed.dailyAiUsage ?? {},
    };
  } catch {
    return {
      reports: {},
      leads: [],
      rateLimits: {},
      dailyAiUsage: {},
    };
  }
}

async function mutateLocalStore<T>(
  mutator: (store: LocalStoreShape) => T | Promise<T>
): Promise<T> {
  let result!: T;
  const run = localWriteLock.then(async () => {
    const store = await readLocalStore();
    result = await mutator(store);
    const storePath = getLocalStorePath();
    await mkdir(/*turbopackIgnore: true*/ path.dirname(storePath), {
      recursive: true,
    });
    await writeFile(
      /*turbopackIgnore: true*/ storePath,
      JSON.stringify(store, null, 2),
      "utf8"
    );
  });
  localWriteLock = run.catch(() => undefined);
  await run;
  return result;
}

export function generateReportSlug(): string {
  return crypto.randomBytes(6).toString("base64url");
}

export async function saveReportAndOptionalLead(input: {
  workloadLines: WorkloadLineInput[];
  result: WorkloadReportResult;
  lead?: {
    email: string;
    companyName?: string;
    role?: string;
    spendBand?: string;
    wantsPriceAlerts: boolean;
    wantsMeterlineCall: boolean;
  };
}): Promise<{
  slug: string;
  createdAt: string;
  storageKey: string | null;
  txid: string | null;
}> {
  const slug = generateReportSlug();
  const createdAt = new Date().toISOString();
  const storageKey = await uploadReportSnapshot(slug, {
    slug,
    createdAt,
    workloadLines: input.workloadLines,
    result: input.result,
  });
  const sql = getNeonSql();

  const firstLine = input.workloadLines[0];
  const firstResult = input.result.lines[0];
  const taskSummary = firstLine ? TASK_TYPE_LABELS[firstLine.taskType] : "LLM Workload";
  const workloadSummary = `${input.workloadLines.length} workload${input.workloadLines.length === 1 ? "" : "s"} · ${taskSummary}`;
  const primaryModel = firstResult?.currentModel.name ?? "Unknown";
  const recommendedModel = firstResult?.recommendedModel.name ?? "Optimized";
  const roundedMonthlySavings = Math.round(input.result.totals.monthlySavings);
  const roundedPercent = Math.round(input.result.totals.savingsPercent);

  if (sql) {
    await ensurePostgresSchema();
    await sql`
      INSERT INTO reports (slug, workload_json, result_json, storage_key, created_at)
      VALUES (${slug}, ${JSON.stringify(input.workloadLines)}::jsonb, ${JSON.stringify(input.result)}::jsonb, ${storageKey}, ${createdAt}::timestamptz)
    `;

    if (input.lead?.email) {
      const leadId = crypto.randomUUID();
      await sql`
        INSERT INTO leads (
          id, report_slug, email, company_name, role, spend_band,
          wants_price_alerts, wants_meterline_call, monthly_savings_usd, created_at
        )
        VALUES (
          ${leadId},
          ${slug},
          ${input.lead.email},
          ${input.lead.companyName || null},
          ${input.lead.role || null},
          ${input.lead.spendBand || null},
          ${input.lead.wantsPriceAlerts},
          ${input.lead.wantsMeterlineCall},
          ${input.result.totals.monthlySavings},
          ${createdAt}::timestamptz
        )
      `;
    }

    const feedId = crypto.randomUUID();
    const feedRows = await sql`
      INSERT INTO audit_feed (
        id, report_slug, workload_summary, primary_model, recommended_model,
        monthly_savings_usd, savings_percent, created_at
      )
      VALUES (
        ${feedId},
        ${slug},
        ${workloadSummary},
        ${primaryModel},
        ${recommendedModel},
        ${roundedMonthlySavings},
        ${roundedPercent},
        ${createdAt}::timestamptz
      )
      RETURNING pg_current_xact_id()::text AS txid
    `;
    const txid = feedRows[0]?.txid ? String(feedRows[0].txid) : null;

    return { slug, createdAt, storageKey, txid };
  }

  await mutateLocalStore((store) => {
    store.reports[slug] = {
      slug,
      workloadLines: input.workloadLines,
      result: input.result,
      storageKey,
      createdAt,
    };

    if (input.lead?.email) {
      store.leads.push({
        id: crypto.randomUUID(),
        reportSlug: slug,
        email: input.lead.email,
        companyName: input.lead.companyName || null,
        role: input.lead.role || null,
        spendBand: input.lead.spendBand || null,
        wantsPriceAlerts: input.lead.wantsPriceAlerts,
        wantsMeterlineCall: input.lead.wantsMeterlineCall,
        monthlySavingsUsd: input.result.totals.monthlySavings,
        createdAt,
      });
    }
  });

  return { slug, createdAt, storageKey, txid: null };
}

/**
 * Fetches ONLY public report fields (never queries or returns email/companyName/role).
 */
export async function getPublicReportBySlug(
  slug: string
): Promise<PublicReportRecord | null> {
  if (!/^[A-Za-z0-9_-]{6,24}$/.test(slug)) {
    return null;
  }

  const sql = getNeonSql();
  if (sql) {
    await ensurePostgresSchema();
    const rows = await sql`
      SELECT slug, workload_json, result_json, storage_key, created_at
      FROM reports
      WHERE slug = ${slug}
      LIMIT 1
    `;
    const row = rows[0];
    if (!row) return null;

    return {
      slug: String(row.slug),
      workloadLines: row.workload_json as WorkloadLineInput[],
      result: row.result_json as WorkloadReportResult,
      storageKey: row.storage_key ? String(row.storage_key) : null,
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
    };
  }

  const store = await readLocalStore();
  return store.reports[slug] ?? null;
}

export async function consumeRateLimitBucket(
  bucketKey: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; resetAtMs: number }> {
  const nowMs = Date.now();
  const nextResetMs = nowMs + windowMs;
  const sql = getNeonSql();

  if (sql) {
    await ensurePostgresSchema();
    const rows = await sql`
      INSERT INTO rate_limits (bucket_key, count, reset_at)
      VALUES (${bucketKey}, 1, to_timestamp(${nextResetMs / 1000.0}))
      ON CONFLICT (bucket_key) DO UPDATE SET
        count = CASE
          WHEN rate_limits.reset_at <= NOW() THEN 1
          ELSE rate_limits.count + 1
        END,
        reset_at = CASE
          WHEN rate_limits.reset_at <= NOW() THEN to_timestamp(${nextResetMs / 1000.0})
          ELSE rate_limits.reset_at
        END
      RETURNING count, EXTRACT(EPOCH FROM reset_at) * 1000 AS reset_at_ms
    `;
    const row = rows[0];
    const count = Number(row.count);
    const resetAtMs = Math.round(Number(row.reset_at_ms));
    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      resetAtMs,
    };
  }

  return mutateLocalStore((store) => {
    const existing = store.rateLimits[bucketKey];
    if (!existing || existing.resetAtMs <= nowMs) {
      store.rateLimits[bucketKey] = { count: 1, resetAtMs: nextResetMs };
      return { allowed: true, remaining: limit - 1, resetAtMs: nextResetMs };
    }
    existing.count += 1;
    return {
      allowed: existing.count <= limit,
      remaining: Math.max(0, limit - existing.count),
      resetAtMs: existing.resetAtMs,
    };
  });
}

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Atomically reserves an upper-bound budget slice BEFORE calling OpenAI so
 * concurrent requests can never push daily spend past the cap.
 */
export async function reserveDailyAiBudget(
  reserveUsd: number,
  dailyCapUsd: number,
  maxDailyRequests: number
): Promise<{ allowed: boolean; spentUsd: number; requestCount: number }> {
  const dateKey = getUtcDateKey();
  const sql = getNeonSql();

  if (sql) {
    await ensurePostgresSchema();
    await sql`
      INSERT INTO daily_ai_usage (usage_date, spent_usd, request_count, updated_at)
      VALUES (${dateKey}, 0, 0, NOW())
      ON CONFLICT (usage_date) DO NOTHING
    `;

    const reservedRows = await sql`
      UPDATE daily_ai_usage
      SET
        spent_usd = spent_usd + ${reserveUsd},
        request_count = request_count + 1,
        updated_at = NOW()
      WHERE usage_date = ${dateKey}
        AND spent_usd + ${reserveUsd} <= ${dailyCapUsd}
        AND request_count + 1 <= ${maxDailyRequests}
      RETURNING spent_usd, request_count
    `;

    if (reservedRows.length === 1) {
      return {
        allowed: true,
        spentUsd: Number(reservedRows[0].spent_usd),
        requestCount: Number(reservedRows[0].request_count),
      };
    }

    const currentRows = await sql`
      SELECT spent_usd, request_count
      FROM daily_ai_usage
      WHERE usage_date = ${dateKey}
      LIMIT 1
    `;
    const current = currentRows[0];
    return {
      allowed: false,
      spentUsd: current ? Number(current.spent_usd) : dailyCapUsd,
      requestCount: current ? Number(current.request_count) : maxDailyRequests,
    };
  }

  return mutateLocalStore((store) => {
    const entry = store.dailyAiUsage[dateKey] ?? { spentUsd: 0, requestCount: 0 };
    if (
      entry.spentUsd + reserveUsd > dailyCapUsd ||
      entry.requestCount + 1 > maxDailyRequests
    ) {
      return {
        allowed: false,
        spentUsd: entry.spentUsd,
        requestCount: entry.requestCount,
      };
    }
    entry.spentUsd += reserveUsd;
    entry.requestCount += 1;
    store.dailyAiUsage[dateKey] = entry;
    return {
      allowed: true,
      spentUsd: entry.spentUsd,
      requestCount: entry.requestCount,
    };
  });
}

export async function reconcileDailyAiBudget(
  reservedUsd: number,
  actualUsd: number
): Promise<void> {
  const delta = actualUsd - reservedUsd;
  if (Math.abs(delta) < 1e-7) return;

  const dateKey = getUtcDateKey();
  const sql = getNeonSql();

  if (sql) {
    await ensurePostgresSchema();
    await sql`
      UPDATE daily_ai_usage
      SET spent_usd = GREATEST(0, spent_usd + ${delta}), updated_at = NOW()
      WHERE usage_date = ${dateKey}
    `;
    return;
  }

  await mutateLocalStore((store) => {
    const entry = store.dailyAiUsage[dateKey];
    if (entry) {
      entry.spentUsd = Math.max(0, entry.spentUsd + delta);
    }
  });
}

export interface PriceAlertSubscription {
  leadId: string;
  reportSlug: string;
  email: string;
  previousMonthlySavings: number;
  previousOptimisedSpend: number;
  workloadLines: WorkloadLineInput[];
}

export async function listPriceAlertSubscriptions(): Promise<
  PriceAlertSubscription[]
> {
  const sql = getNeonSql();
  if (sql) {
    await ensurePostgresSchema();
    const rows = await sql`
      SELECT
        l.id AS lead_id,
        l.report_slug,
        l.email,
        l.monthly_savings_usd,
        r.workload_json,
        r.result_json
      FROM leads l
      INNER JOIN reports r ON r.slug = l.report_slug
      WHERE l.wants_price_alerts = TRUE
      ORDER BY l.created_at DESC
      LIMIT 500
    `;
    return rows.map((row) => {
      const resultJson = row.result_json as WorkloadReportResult;
      return {
        leadId: String(row.lead_id),
        reportSlug: String(row.report_slug),
        email: String(row.email),
        previousMonthlySavings: Number(row.monthly_savings_usd),
        previousOptimisedSpend: resultJson.totals.optimisedMonthlySpend,
        workloadLines: row.workload_json as WorkloadLineInput[],
      };
    });
  }

  const store = await readLocalStore();
  return store.leads
    .filter((lead) => lead.wantsPriceAlerts && store.reports[lead.reportSlug])
    .map((lead) => {
      const report = store.reports[lead.reportSlug];
      return {
        leadId: lead.id,
        reportSlug: lead.reportSlug,
        email: lead.email,
        previousMonthlySavings: lead.monthlySavingsUsd,
        previousOptimisedSpend: report.result.totals.optimisedMonthlySpend,
        workloadLines: report.workloadLines,
      };
    });
}

export async function updateLeadSavingsSnapshot(
  leadId: string,
  newMonthlySavings: number
): Promise<void> {
  const sql = getNeonSql();
  if (sql) {
    await ensurePostgresSchema();
    await sql`
      UPDATE leads
      SET monthly_savings_usd = ${newMonthlySavings}
      WHERE id = ${leadId}
    `;
    return;
  }

  await mutateLocalStore((store) => {
    const target = store.leads.find((l) => l.id === leadId);
    if (target) {
      target.monthlySavingsUsd = newMonthlySavings;
    }
  });
}

export async function getRecentAuditFeedRows(
  limit = 6
): Promise<AuditFeedRow[]> {
  const sql = getNeonSql();
  if (sql) {
    await ensurePostgresSchema();
    const rows = await sql`
      SELECT
        id,
        report_slug,
        workload_summary,
        primary_model,
        recommended_model,
        monthly_savings_usd,
        savings_percent,
        created_at
      FROM audit_feed
      ORDER BY created_at DESC
      LIMIT ${limit}
    `;

    return rows.map((row) => ({
      id: String(row.id),
      report_slug: String(row.report_slug),
      workload_summary: String(row.workload_summary),
      primary_model: String(row.primary_model),
      recommended_model: String(row.recommended_model),
      monthly_savings_usd: Number(row.monthly_savings_usd),
      savings_percent: Number(row.savings_percent),
      created_at:
        row.created_at instanceof Date
          ? row.created_at
          : new Date(String(row.created_at)),
    }));
  }

  return [];
}

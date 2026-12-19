import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { parseEnv } from "@neon/env";
import neonConfig from "../../../neon";

export type NeonSqlClient = NeonQueryFunction<false, false>;

export interface DatabasePingResult {
  connected: boolean;
  mode: "neon_postgres" | "local_fallback";
  database?: string;
  serverVersion?: string;
}

/**
 * Reports whether a Neon Postgres connection string is configured in env.
 */
export function isPostgresConfigured(): boolean {
  return Boolean(
    process.env.DATABASE_URL_POOLED?.trim() || process.env.DATABASE_URL?.trim()
  );
}

/**
 * Resolves the pooled connection URL for serverless query traffic.
 * Validates `DATABASE_URL` with `@neon/env` when present and prefers the
 * PgBouncer `-pooler` endpoint (`DATABASE_URL_POOLED`) when set.
 */
export function getPooledDatabaseUrl(): string | null {
  const pooled = process.env.DATABASE_URL_POOLED?.trim();
  const primary = process.env.DATABASE_URL?.trim();

  if (primary) {
    const { postgres } = parseEnv(neonConfig, ["DATABASE_URL"]);
    return pooled || postgres.databaseUrl;
  }

  return pooled || null;
}

/**
 * Resolves the direct (non-pooled) connection URL for schema DDL and migrations.
 * Falls back to `getPooledDatabaseUrl()` only if no dedicated direct URL is set.
 */
export function getDirectDatabaseUrl(): string | null {
  const unpooled = process.env.DATABASE_URL_UNPOOLED?.trim();
  if (unpooled) return unpooled;

  const primary = process.env.DATABASE_URL?.trim();
  const pooled = process.env.DATABASE_URL_POOLED?.trim();
  if (pooled && primary) {
    return primary;
  }

  return getPooledDatabaseUrl();
}

/**
 * Extracts the Postgres database name from the active connection string.
 */
export function getDatabaseName(): string {
  try {
    const dbUrl = getPooledDatabaseUrl() || getDirectDatabaseUrl() || "";
    if (!dbUrl) return "neondb";
    const parsed = new URL(dbUrl);
    return parsed.pathname.replace(/^\//, "") || "neondb";
  } catch {
    return "neondb";
  }
}

/**
 * Creates a stateless Neon HTTP SQL query client targeting the pooled URL.
 * Returns `null` when Postgres env vars are absent (local JSON fallback mode).
 */
export function getNeonSql(): NeonSqlClient | null {
  const url = getPooledDatabaseUrl();
  if (!url) return null;
  return neon(url);
}

/**
 * Creates a stateless Neon HTTP SQL client targeting the direct URL for DDL.
 * Returns `null` when Postgres env vars are absent.
 */
export function getDirectNeonSql(): NeonSqlClient | null {
  const url = getDirectDatabaseUrl();
  if (!url) return null;
  return neon(url);
}

/**
 * Verifies live connectivity against Neon Postgres without exposing credentials.
 */
export async function pingDatabase(): Promise<DatabasePingResult> {
  const sql = getNeonSql();
  if (!sql) {
    return {
      connected: false,
      mode: "local_fallback",
    };
  }

  const rows = await sql`
    SELECT
      current_database() AS database_name,
      current_setting('server_version') AS server_version
  `;
  const row = rows[0] as
    | { database_name?: unknown; server_version?: unknown }
    | undefined;

  return {
    connected: true,
    mode: "neon_postgres",
    database:
      typeof row?.database_name === "string" ? row.database_name : getDatabaseName(),
    serverVersion:
      typeof row?.server_version === "string" ? row.server_version : undefined,
  };
}

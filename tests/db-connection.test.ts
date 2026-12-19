import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getDatabaseName,
  getDirectDatabaseUrl,
  getDirectNeonSql,
  getNeonSql,
  getPooledDatabaseUrl,
  isPostgresConfigured,
  pingDatabase,
} from "@/lib/db/connection";

const ENV_KEYS = [
  "DATABASE_URL",
  "DATABASE_URL_POOLED",
  "DATABASE_URL_UNPOOLED",
] as const;

describe("Neon Postgres connection helpers", () => {
  const savedEnv: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> =
    {};

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      savedEnv[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (savedEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = savedEnv[key];
      }
    }
  });

  it("reports unconfigured fallback state when env vars are absent", async () => {
    expect(isPostgresConfigured()).toBe(false);
    expect(getPooledDatabaseUrl()).toBeNull();
    expect(getDirectDatabaseUrl()).toBeNull();
    expect(getNeonSql()).toBeNull();
    expect(getDirectNeonSql()).toBeNull();
    expect(getDatabaseName()).toBe("neondb");
    await expect(pingDatabase()).resolves.toEqual({
      connected: false,
      mode: "local_fallback",
    });
  });

  it("routes pooled queries to DATABASE_URL_POOLED and DDL to DATABASE_URL_UNPOOLED", () => {
    const directUrl =
      "postgresql://test_user:test_pass@ep-demo.ap-southeast-1.aws.neon.tech/tokenmeter_db?sslmode=require";
    const pooledUrl =
      "postgresql://test_user:test_pass@ep-demo-pooler.ap-southeast-1.aws.neon.tech/tokenmeter_db?sslmode=require";
    const unpooledUrl =
      "postgresql://test_user:test_pass@ep-demo-direct.ap-southeast-1.aws.neon.tech/tokenmeter_db?sslmode=require";

    process.env.DATABASE_URL = directUrl;
    process.env.DATABASE_URL_POOLED = pooledUrl;
    process.env.DATABASE_URL_UNPOOLED = unpooledUrl;

    expect(isPostgresConfigured()).toBe(true);
    expect(getPooledDatabaseUrl()).toBe(pooledUrl);
    expect(getDirectDatabaseUrl()).toBe(unpooledUrl);
    expect(getDatabaseName()).toBe("tokenmeter_db");
    expect(typeof getNeonSql()).toBe("function");
    expect(typeof getDirectNeonSql()).toBe("function");

    delete process.env.DATABASE_URL_UNPOOLED;
    expect(getDirectDatabaseUrl()).toBe(directUrl);

    delete process.env.DATABASE_URL_POOLED;
    expect(getPooledDatabaseUrl()).toBe(directUrl);
    expect(getDirectDatabaseUrl()).toBe(directUrl);
  });
});

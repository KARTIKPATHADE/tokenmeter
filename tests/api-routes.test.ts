import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  getPublicReportBySlug,
  reconcileDailyAiBudget,
  reserveDailyAiBudget,
} from "@/lib/db/store";

vi.mock("server-only", () => ({}));

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    connection: vi.fn(async () => undefined),
  };
});

import {
  GET as recheckAlertsGet,
  POST as recheckAlertsPost,
} from "@/app/api/alerts/recheck/route";
import { GET as healthGet } from "@/app/api/health/route";
import { POST as intakePost } from "@/app/api/intake/route";
import { POST as liveAuditFeedPost } from "@/app/api/live/audit-feed/route";
import { GET as reportExportGet } from "@/app/api/reports/[slug]/export/route";
import { POST as reportsPost } from "@/app/api/reports/route";
import { POST as spotCheckPost } from "@/app/api/spot-check/route";

const SAMPLE_LINE = {
  id: "line-1",
  label: "Support Bot",
  providerId: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 3_200,
  avgOutputTokens: 450,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0.7,
  batchEligibleShare: 0.0,
} as const;

describe("API Route Handlers & Local Store Guards", () => {
  let tmpDir: string;
  let originalEnv: Record<string, string | undefined>;

  beforeAll(() => {
    tmpDir = mkdtempSync(path.join(os.tmpdir(), "tokenmeter-test-"));
    originalEnv = {
      TOKENMETER_LOCAL_STORE_PATH: process.env.TOKENMETER_LOCAL_STORE_PATH,
      DATABASE_URL: process.env.DATABASE_URL,
      DATABASE_URL_POOLED: process.env.DATABASE_URL_POOLED,
      DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,
      AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
      AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
      AWS_ENDPOINT_URL_S3: process.env.AWS_ENDPOINT_URL_S3,
      AWS_REGION: process.env.AWS_REGION,
      S3_BUCKET: process.env.S3_BUCKET,
      NEON_REALTIME_URL: process.env.NEON_REALTIME_URL,
      NEON_REALTIME_SECRET: process.env.NEON_REALTIME_SECRET,
      NEXT_PUBLIC_NEON_REALTIME_URL: process.env.NEXT_PUBLIC_NEON_REALTIME_URL,
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      CRON_SECRET: process.env.CRON_SECRET,
      AI_INTAKE_DISABLED: process.env.AI_INTAKE_DISABLED,
    };

    process.env.TOKENMETER_LOCAL_STORE_PATH = path.join(tmpDir, "store.json");
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DATABASE_URL_UNPOOLED;
    delete process.env.AWS_ACCESS_KEY_ID;
    delete process.env.AWS_SECRET_ACCESS_KEY;
    delete process.env.AWS_ENDPOINT_URL_S3;
    delete process.env.AWS_REGION;
    delete process.env.S3_BUCKET;
    delete process.env.NEON_REALTIME_URL;
    delete process.env.NEON_REALTIME_SECRET;
    delete process.env.NEXT_PUBLIC_NEON_REALTIME_URL;
    delete process.env.OPENAI_API_KEY;
    delete process.env.RESEND_API_KEY;
    delete process.env.CRON_SECRET;
    process.env.AI_INTAKE_DISABLED = "false";
  });

  afterAll(() => {
    for (const [key, val] of Object.entries(originalEnv)) {
      if (val === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = val;
      }
    }
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it("GET /api/health reports live storage and integration flags", async () => {
    const response = await healthGet();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({
      status: "ok",
      storage: "local_fallback",
      objectStorageConfigured: false,
      realtimeConfigured: false,
      aiConfigured: false,
      emailConfigured: false,
    });
  });

  it("POST /api/intake validates length and gracefully falls back when OpenAI is unconfigured", async () => {
    const shortReq = new NextRequest("http://localhost:3000/api/intake", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "198.51.100.1",
      },
      body: JSON.stringify({ description: "short" }),
    });
    const shortRes = await intakePost(shortReq);
    expect(shortRes.status).toBe(400);

    const validReq = new NextRequest("http://localhost:3000/api/intake", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "198.51.100.2",
      },
      body: JSON.stringify({
        description:
          "We run a support chatbot on GPT-4 with 40k chats per month and a long system prompt.",
      }),
    });
    const validRes = await intakePost(validReq);
    expect(validRes.status).toBe(200);
    const payload = await validRes.json();
    expect(payload.fallback).toBe(true);
    expect(payload.reason).toBe("ai_disabled");
  });

  it("POST /api/reports blocks honeypot bots, saves reports, and strips PII from public lookup", async () => {
    const spamReq = new NextRequest("http://localhost:3000/api/reports", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "198.51.100.3",
      },
      body: JSON.stringify({
        lines: [SAMPLE_LINE],
        email: "bot@spam.example",
        website: "https://spam.example",
      }),
    });
    const spamRes = await reportsPost(spamReq);
    expect(spamRes.status).toBe(400);

    const validReq = new NextRequest("http://localhost:3000/api/reports", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "198.51.100.4",
      },
      body: JSON.stringify({
        lines: [SAMPLE_LINE],
        email: "cto@acme.example",
        companyName: "Secret Acme Corp",
        role: "CTO / VP Engineering",
        spendBand: "2k_to_10k",
        wantsPriceAlerts: true,
        wantsMeterlineCall: true,
        website: "",
      }),
    });
    const validRes = await reportsPost(validReq);
    expect(validRes.status).toBe(201);
    const created = await validRes.json();
    expect(created.slug).toMatch(/^[A-Za-z0-9_-]{6,24}$/);
    expect(created.emailSent).toBe(false);

    const publicRecord = await getPublicReportBySlug(created.slug);
    expect(publicRecord).not.toBeNull();
    const serialized = JSON.stringify(publicRecord);
    expect(serialized).not.toContain("cto@acme.example");
    expect(serialized).not.toContain("Secret Acme Corp");
    expect(await getPublicReportBySlug("../invalid")).toBeNull();

    const exportRes = await reportExportGet(
      new NextRequest(
        `http://localhost:3000/api/reports/${created.slug}/export`
      ),
      { params: Promise.resolve({ slug: created.slug }) }
    );
    expect(exportRes.status).toBe(200);
    const exportText = await exportRes.text();
    expect(exportText).toContain(created.slug);
    expect(exportText).not.toContain("cto@acme.example");

    const missingExportRes = await reportExportGet(
      new NextRequest("http://localhost:3000/api/reports/unknown99/export"),
      { params: Promise.resolve({ slug: "unknown99" }) }
    );
    expect(missingExportRes.status).toBe(404);
  });

  it("POST /api/spot-check validates prompt bounds and reports unconfigured provider keys safely", async () => {
    const overlongReq = new NextRequest("http://localhost:3000/api/spot-check", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "198.51.100.5",
      },
      body: JSON.stringify({
        prompt: "a".repeat(401),
        currentModelId: "gpt-6.3-astra",
        recommendedModelId: "gpt-6-luna",
      }),
    });
    expect((await spotCheckPost(overlongReq)).status).toBe(400);

    const unconfReq = new NextRequest("http://localhost:3000/api/spot-check", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "198.51.100.6",
      },
      body: JSON.stringify({
        prompt: "Summarize caching benefits in two bullet points.",
        currentModelId: "gpt-6.3-astra",
        recommendedModelId: "gpt-6-luna",
      }),
    });
    const res = await spotCheckPost(unconfReq);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.current.status).toBe("unconfigured");
    expect(body.recommended.status).toBe("unconfigured");
  });

  it("POST and GET /api/alerts/recheck enforce CRON_SECRET auth and report alert runs", async () => {
    const unconfiguredReq = new NextRequest(
      "http://localhost:3000/api/alerts/recheck",
      { method: "POST" }
    );
    expect((await recheckAlertsPost(unconfiguredReq)).status).toBe(503);

    process.env.CRON_SECRET = "super-secret-cron-token";

    const badAuthReq = new NextRequest(
      "http://localhost:3000/api/alerts/recheck",
      {
        method: "POST",
        headers: { authorization: "Bearer wrong-token" },
      }
    );
    expect((await recheckAlertsPost(badAuthReq)).status).toBe(401);

    const goodAuthReq = new NextRequest(
      "http://localhost:3000/api/alerts/recheck",
      {
        method: "POST",
        headers: { authorization: "Bearer super-secret-cron-token" },
      }
    );
    const okRes = await recheckAlertsPost(goodAuthReq);
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.checked).toBeGreaterThanOrEqual(1);
    expect(okBody.changed).toBe(0);
    expect(okBody.emailed).toBe(0);

    // Vercel Cron invokes GET with Bearer token
    const badCronGet = new NextRequest(
      "http://localhost:3000/api/alerts/recheck",
      { method: "GET" }
    );
    expect((await recheckAlertsGet(badCronGet)).status).toBe(401);

    const goodCronGet = new NextRequest(
      "http://localhost:3000/api/alerts/recheck",
      {
        method: "GET",
        headers: { authorization: "Bearer super-secret-cron-token" },
      }
    );
    const cronRes = await recheckAlertsGet(goodCronGet);
    expect(cronRes.status).toBe(200);
  });

  it("enforces exact daily AI budget boundary and reconciles refunds cleanly", async () => {
    const first = await reserveDailyAiBudget(4.5, 4.5, 750);
    expect(first.allowed).toBe(true);
    expect(first.spentUsd).toBeCloseTo(4.5, 4);

    // At exact cap ($4.50), another reservation must be blocked
    const blocked = await reserveDailyAiBudget(0.006, 4.5, 750);
    expect(blocked.allowed).toBe(false);

    // Reconcile down to actual spend of $0.01 and verify cap opens back up
    await reconcileDailyAiBudget(4.5, 0.01);
    const reopened = await reserveDailyAiBudget(0.006, 4.5, 750);
    expect(reopened.allowed).toBe(true);
  });

  it("POST /api/live/audit-feed seals the query when Realtime env vars are configured", async () => {
    expect((await liveAuditFeedPost()).status).toBe(503);

    process.env.DATABASE_URL = "postgresql://user:pass@ep-test.aws.neon.tech/neondb";
    process.env.NEON_REALTIME_URL = "wss://test.realtime.aws.neon.tech";
    process.env.NEON_REALTIME_SECRET = `nrt_live_1${Buffer.alloc(32, 7).toString("base64url")}`;

    const res = await liveAuditFeedPost();
    expect(res.status).toBe(200);
    const sealed = await res.json();
    expect(typeof sealed.capability).toBe("string");
    expect(typeof sealed.expiresAt).toBe("number");
    expect(typeof sealed.queryFingerprint).toBe("string");

    delete process.env.DATABASE_URL;
    delete process.env.NEON_REALTIME_URL;
    delete process.env.NEON_REALTIME_SECRET;
  });
});

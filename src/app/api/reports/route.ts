import { NextRequest, NextResponse } from "next/server";
import { saveReportAndOptionalLead } from "@/lib/db/store";
import { sendReportEmail } from "@/lib/email/resend";
import { calculateWorkloadReport } from "@/lib/engine/calculator";
import { SaveReportRequestSchema } from "@/lib/schemas/workload";
import {
  checkEndpointRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  const ip = extractClientIp(request.headers);
  const rateLimit = await checkEndpointRateLimit("reports", ip);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many saved reports from this IP. Please try again in ${rateLimit.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = SaveReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      { error: issue?.message ?? "Invalid report submission." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  // Recompute deterministically on the server so report integrity never trusts client math
  const reportResult = calculateWorkloadReport(data.lines);
  const emailTrimmed = data.email?.trim() || "";

  const { slug, createdAt, storageKey, txid } = await saveReportAndOptionalLead({
    workloadLines: data.lines,
    result: reportResult,
    lead: emailTrimmed
      ? {
          email: emailTrimmed,
          companyName: data.companyName || undefined,
          role: data.role || undefined,
          spendBand: data.spendBand || undefined,
          wantsPriceAlerts: Boolean(data.wantsPriceAlerts),
          wantsMeterlineCall: Boolean(data.wantsMeterlineCall),
        }
      : undefined,
  });

  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const origin =
    configuredOrigin && !configuredOrigin.includes("localhost:3000")
      ? configuredOrigin.replace(/\/$/, "")
      : request.nextUrl.origin;
  const reportUrl = `${origin}/r/${slug}`;

  let emailSent = false;
  let emailNote: string | undefined;

  if (emailTrimmed) {
    const emailOutcome = await sendReportEmail({
      to: emailTrimmed,
      reportUrl,
      result: reportResult,
      wantsPriceAlerts: Boolean(data.wantsPriceAlerts),
      wantsMeterlineCall: Boolean(data.wantsMeterlineCall),
    });
    emailSent = emailOutcome.sent;
    emailNote = emailOutcome.skippedReason;
  }

  return NextResponse.json(
    {
      slug,
      reportUrl,
      storageKey,
      txid,
      createdAt,
      emailSent,
      emailNote,
      result: reportResult,
    },
    { status: 201 }
  );
}

import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  listPriceAlertSubscriptions,
  updateLeadSavingsSnapshot,
} from "@/lib/db/store";
import { sendPriceChangeAlertEmail } from "@/lib/email/resend";
import { evaluatePriceChangeAlerts } from "@/lib/engine/price-alerts";

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function handleRecheck(request: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET?.trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on this server." },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : "";

  if (!token || !constantTimeEquals(token, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const subscriptions = await listPriceAlertSubscriptions();
  const matches = evaluatePriceChangeAlerts(subscriptions);

  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const origin =
    configuredOrigin && !configuredOrigin.includes("localhost:3000")
      ? configuredOrigin.replace(/\/$/, "")
      : request.nextUrl.origin;

  let emailed = 0;
  for (const match of matches) {
    const reportUrl = `${origin}/r/${match.reportSlug}`;
    const outcome = await sendPriceChangeAlertEmail({
      to: match.email,
      reportUrl,
      previousMonthlySavings: match.previousMonthlySavings,
      newMonthlySavings: match.newMonthlySavings,
      newAnnualSavings: match.newAnnualSavings,
    });
    if (outcome.sent) {
      emailed += 1;
      await updateLeadSavingsSnapshot(match.leadId, match.newMonthlySavings);
    }
  }

  return NextResponse.json({
    checked: subscriptions.length,
    changed: matches.length,
    emailed,
  });
}

export async function GET(request: NextRequest) {
  return handleRecheck(request);
}

export async function POST(request: NextRequest) {
  return handleRecheck(request);
}

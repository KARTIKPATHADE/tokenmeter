import { NextRequest, NextResponse } from "next/server";
import { parsePlainEnglishWorkload } from "@/lib/ai/intake";
import { IntakeRequestSchema } from "@/lib/schemas/workload";
import {
  checkEndpointRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  const ip = extractClientIp(request.headers);
  const rateLimit = await checkEndpointRateLimit("intake", ip);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        fallback: true,
        reason: "rate_limited",
        message: `Rate limit reached (${rateLimit.retryAfterSeconds}s cooldown). Switched to manual entry — all cost calculations work without AI.`,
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
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = IntakeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Invalid workload description.",
      },
      { status: 400 }
    );
  }

  const result = await parsePlainEnglishWorkload(parsed.data.description);
  if (result.fallback) {
    const status = result.reason === "daily_cap_reached" ? 503 : 200;
    return NextResponse.json(result, { status });
  }

  return NextResponse.json(result, { status: 200 });
}

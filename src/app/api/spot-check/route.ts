import { NextRequest, NextResponse } from "next/server";
import { runLiveSpotCheck } from "@/lib/ai/spot-check";
import { SpotCheckRequestSchema } from "@/lib/schemas/workload";
import {
  checkEndpointRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  const ip = extractClientIp(request.headers);
  const rateLimit = await checkEndpointRateLimit("spot_check", ip);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Spot-check limit reached (3/hr per IP). Try again in ${rateLimit.retryAfterSeconds}s.`,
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

  const parsed = SpotCheckRequestSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      { error: issue?.message ?? "Invalid spot-check input." },
      { status: 400 }
    );
  }

  const comparison = await runLiveSpotCheck(parsed.data);
  return NextResponse.json(comparison, { status: 200 });
}

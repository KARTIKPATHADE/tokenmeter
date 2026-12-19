import { connection, NextResponse } from "next/server";
import {
  isRealtimeConfigured,
  sealRecentAuditFeed,
} from "@/lib/realtime/server";

export async function POST() {
  await connection();
  if (!isRealtimeConfigured()) {
    return NextResponse.json(
      { error: "Neon Realtime is not configured on this server." },
      { status: 503 }
    );
  }

  const sealedQuery = await sealRecentAuditFeed();
  return NextResponse.json(sealedQuery, {
    headers: { "Cache-Control": "no-store" },
  });
}

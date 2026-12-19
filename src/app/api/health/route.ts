import { connection, NextResponse } from "next/server";
import { isPostgresConfigured } from "@/lib/db/connection";
import { isObjectStorageConfigured } from "@/lib/storage/object-store";

export async function GET() {
  await connection();
  return NextResponse.json({
    status: "ok",
    storage: isPostgresConfigured() ? "neon_postgres" : "local_fallback",
    objectStorageConfigured: isObjectStorageConfigured(),
    realtimeConfigured: Boolean(
      process.env.NEON_REALTIME_SECRET?.trim() &&
        (process.env.NEXT_PUBLIC_NEON_REALTIME_URL?.trim() ||
          process.env.NEON_REALTIME_URL?.trim())
    ),
    aiConfigured:
      Boolean(process.env.OPENAI_API_KEY?.trim()) &&
      process.env.AI_INTAKE_DISABLED !== "true",
    emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
  });
}

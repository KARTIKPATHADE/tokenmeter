import { connection, NextResponse } from "next/server";
import { isPostgresConfigured } from "@/lib/db/store";

export async function GET() {
  await connection();
  return NextResponse.json({
    status: "ok",
    storage: isPostgresConfigured() ? "neon_postgres" : "local_fallback",
    aiConfigured:
      Boolean(process.env.OPENAI_API_KEY?.trim()) &&
      process.env.AI_INTAKE_DISABLED !== "true",
    emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
  });
}

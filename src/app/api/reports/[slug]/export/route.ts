import { NextRequest, NextResponse } from "next/server";
import { getPublicReportBySlug } from "@/lib/db/store";
import {
  downloadReportSnapshot,
  getPresignedReportUrl,
  isObjectStorageConfigured,
} from "@/lib/storage/object-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const record = await getPublicReportBySlug(slug);

  if (!record) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  const mode = request.nextUrl.searchParams.get("mode");
  if (mode === "presign") {
    if (!record.storageKey || !isObjectStorageConfigured()) {
      return NextResponse.json(
        {
          slug: record.slug,
          storageKey: record.storageKey ?? null,
          presignedUrl: null,
          source: "database_fallback",
        },
        { status: 200 }
      );
    }

    const presignedUrl = await getPresignedReportUrl(record.storageKey);
    return NextResponse.json(
      {
        slug: record.slug,
        storageKey: record.storageKey,
        presignedUrl,
        source: "neon_object_storage",
      },
      { status: 200 }
    );
  }

  let bodyText: string | null = null;
  let storageSource = "database_or_local";

  if (record.storageKey && isObjectStorageConfigured()) {
    try {
      bodyText = await downloadReportSnapshot(record.storageKey);
      if (bodyText !== null) {
        storageSource = "neon_object_storage";
      }
    } catch {
      bodyText = null;
    }
  }

  if (bodyText === null) {
    bodyText = JSON.stringify(
      {
        slug: record.slug,
        createdAt: record.createdAt,
        workloadLines: record.workloadLines,
        result: record.result,
      },
      null,
      2
    );
  }

  return new NextResponse(bodyText, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="tokenmeter-${record.slug}.json"`,
      "X-TokenMeter-Storage": storageSource,
    },
  });
}

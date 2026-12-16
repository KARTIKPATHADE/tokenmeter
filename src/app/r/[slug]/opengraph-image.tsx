import { ImageResponse } from "next/og";
import { getPublicReportBySlug } from "@/lib/db/store";
import { formatUsd } from "@/lib/format";

export const alt = "TokenMeter LLM Cost Optimization Savings Card";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const record = await getPublicReportBySlug(slug);

  if (!record) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#09090b",
            color: "#fafafa",
            fontFamily: "sans-serif",
            fontSize: "48px",
            fontWeight: 700,
          }}
        >
          TokenMeter — LLM Cost Audit
        </div>
      ),
      { ...size }
    );
  }

  const { totals, lines, isAlreadyEfficient } = record.result;
  const topLine = lines[0];

  const workloadCountLabel = `${lines.length} workload${lines.length === 1 ? "" : "s"} audited`;
  const heroTitle = isAlreadyEfficient
    ? "Verified Already-Lean Stack"
    : "Potential Annual Savings";
  const heroNumber = isAlreadyEfficient
    ? `${formatUsd(totals.currentMonthlySpend)}/mo`
    : `${formatUsd(totals.annualSavings)}/yr`;
  const summaryLine = `${formatUsd(totals.currentMonthlySpend)}/mo current -> ${formatUsd(totals.optimisedMonthlySpend)}/mo optimized (${totals.savingsPercent}% reduction)`;
  const topWinLabel = topLine
    ? `Top win: ${topLine.currentModel.name} -> ${topLine.recommendedModel.name}`
    : "Deterministic LLM Cost Audit";
  const meterlineLabel = `+20% Meterline: ${formatUsd(totals.meterlineMonthlySpend)}/mo`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#09090b",
          color: "#fafafa",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "24px",
              color: "#d4d4d8",
            }}
          >
            <div
              style={{
                width: "14px",
                height: "14px",
                borderRadius: "9999px",
                backgroundColor: "#10b981",
              }}
            />
            <span>TokenMeter Audit · by Meterline</span>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "20px",
              color: "#a1a1aa",
            }}
          >
            {workloadCountLabel}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "26px",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: isAlreadyEfficient ? "#a1a1aa" : "#34d399",
              fontWeight: 700,
            }}
          >
            {heroTitle}
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "92px",
              fontWeight: 800,
              letterSpacing: "-0.03em",
              lineHeight: 1.0,
              color: isAlreadyEfficient ? "#fafafa" : "#34d399",
            }}
          >
            {heroNumber}
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "30px",
              color: "#d4d4d8",
            }}
          >
            {summaryLine}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #27272a",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#a1a1aa",
          }}
        >
          <span>{topWinLabel}</span>
          <span style={{ color: "#fafafa" }}>{meterlineLabel}</span>
        </div>
      </div>
    ),
    { ...size }
  );
}

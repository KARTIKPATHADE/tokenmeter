import { ImageResponse } from "next/og";

export const alt = "TokenMeter — LLM API Cost Optimizer by Meterline";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function Image() {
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
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: "24px",
            color: "#a1a1aa",
          }}
        >
          <div
            style={{
              width: "16px",
              height: "16px",
              borderRadius: "9999px",
              backgroundColor: "#10b981",
            }}
          />
          <span>TokenMeter by Meterline</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            Stop overpaying frontier models for routine API calls.
          </div>
          <div style={{ fontSize: "28px", color: "#d4d4d8", maxWidth: "960px" }}>
            Deterministic model downgrade, prompt caching, batch pricing, and
            routing savings across 7 LLM providers.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #27272a",
            paddingTop: "28px",
            fontSize: "22px",
            color: "#a1a1aa",
          }}
        >
          <span>OpenAI · Anthropic · Gemini · Mistral · DeepSeek · Llama · Groq</span>
          <span style={{ color: "#34d399", fontWeight: 700 }}>Free · Zero Login</span>
        </div>
      </div>
    ),
    { ...size }
  );
}

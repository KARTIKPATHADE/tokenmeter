import { describe, expect, it } from "vitest";
import { parseUsageCsv } from "@/lib/import/csv-usage";

describe("Console Usage CSV Import", () => {
  it("parses an OpenAI-style multi-day CSV export and scales to a 30-day monthly run rate", () => {
    const csv = [
      "date,model,n_requests,n_context_tokens_total,n_generated_tokens_total",
      "2026-12-01,gpt-4o,1000,2000000,400000",
      "2026-12-02,gpt-4o,1000,2000000,400000",
      "2026-12-03,gpt-4o-mini,5000,2500000,250000",
    ].join("\n");

    const res = parseUsageCsv(csv);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.lines).toHaveLength(2);
      // 3 distinct dates -> scaled by 30/3 = 10x
      const solLine = res.lines.find((l) => l.modelId === "gpt-6.2-sol");
      const lunaLine = res.lines.find((l) => l.modelId === "gpt-6-luna");
      expect(solLine?.requestsPerMonth).toBe(20_000);
      expect(solLine?.avgInputTokens).toBe(2_000);
      expect(solLine?.avgOutputTokens).toBe(400);
      expect(lunaLine?.requestsPerMonth).toBe(50_000);
    }
  });

  it("parses an Anthropic-style CSV export including cache_read_input_tokens", () => {
    const csv = [
      "usage_date,model,message_count,input_tokens,cache_read_input_tokens,output_tokens",
      "2026-12-10,claude-sonnet-5-5,10000,10000000,20000000,3000000",
    ].join("\n");

    const res = parseUsageCsv(csv);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.lines).toHaveLength(1);
      expect(res.lines[0].modelId).toBe("claude-sonnet-5-5");
      expect(res.lines[0].avgInputTokens).toBe(3000);
      // 20M cached out of 30M total input = 0.67
      expect(res.lines[0].repeatedPrefixShare).toBeCloseTo(0.67, 2);
    }
  });

  it("rejects empty or invalid CSV missing required columns", () => {
    const bad = parseUsageCsv("foo,bar\n1,2");
    expect(bad.ok).toBe(false);
  });

  it("strips UTF-8 BOM and deduplicates ISO timestamps into day buckets", () => {
    const csvWithBom =
      "\uFEFFaggregation_timestamp,model,n_requests,n_context_tokens_total,n_generated_tokens_total\n" +
      "2026-12-01T08:00:00Z,gpt-4o,500,1000000,200000\n" +
      "2026-12-01T21:15:00Z,gpt-4o,500,1000000,200000\n" +
      "2026-12-02T10:00:00Z,gpt-4o,1000,2000000,400000";

    const res = parseUsageCsv(csvWithBom);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.lines).toHaveLength(1);
      // 2 distinct UTC dates -> scaled by 30/2 = 15x on 2,000 total requests = 30,000/mo
      expect(res.lines[0].requestsPerMonth).toBe(30_000);
    }
  });
});

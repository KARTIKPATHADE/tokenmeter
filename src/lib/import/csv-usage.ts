import { MODEL_BY_ID } from "../models/catalog";
import { TaskType, WorkloadLineInput } from "../models/types";

const MODEL_ALIAS_MAP: Record<string, string> = {
  "gpt-4": "gpt-6.2-sol",
  "gpt-4-turbo": "gpt-6.2-sol",
  "gpt-4o": "gpt-6.2-sol",
  "gpt-4o-mini": "gpt-6-luna",
  "gpt-5": "gpt-6.3-astra",
  "gpt-6": "gpt-6.2-sol",
  "gpt-6.3-astra": "gpt-6.3-astra",
  "gpt-6.2-sol": "gpt-6.2-sol",
  "gpt-6.1-terra": "gpt-6.1-terra",
  "gpt-6-luna": "gpt-6-luna",
  "claude-3-5-sonnet": "claude-sonnet-5-5",
  "claude-3-7-sonnet": "claude-sonnet-5-5",
  "claude-sonnet-5-5": "claude-sonnet-5-5",
  "claude-opus-5-5": "claude-opus-5-5",
  "claude-fable-5-2": "claude-fable-5-2",
  "claude-haiku-5-5": "claude-haiku-5-5",
  "claude-3-5-haiku": "claude-haiku-5-5",
  "gemini-4-carbon": "gemini-4-carbon",
  "gemini-4-neon": "gemini-4-neon",
  "gemini-4-hydrogen": "gemini-4-hydrogen",
  "gemini-3.5-flash-lite": "gemini-3.5-flash-lite",
  "mistral-large-4": "mistral-large-4",
  "mistral-small-4": "mistral-small-4",
  "ministral-3-3b": "ministral-3-3b",
  "deepseek-v4-pro": "deepseek-v4-pro",
  "deepseek-flash": "deepseek-flash",
  "deepseek-chat": "deepseek-flash",
  "deepseek-reasoner": "deepseek-v4-pro",
  "llama-4-maverick": "llama-4-maverick",
  "llama-3.3-70b": "llama-3.3-70b-turbo",
  "llama-3.2-3b": "llama-3.2-3b-instruct",
};

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parsePositiveNumber(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[,$\s]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function resolveCatalogModelId(rawModel: string): {
  modelId: string;
  wasAliased: boolean;
} {
  const normalized = rawModel.trim().toLowerCase();
  if (MODEL_BY_ID[normalized]) {
    return { modelId: normalized, wasAliased: false };
  }

  const sortedAliases = Object.entries(MODEL_ALIAS_MAP).sort(
    (a, b) => b[0].length - a[0].length
  );
  for (const [alias, target] of sortedAliases) {
    if (normalized === alias || normalized.startsWith(`${alias}-`) || normalized.includes(alias)) {
      return { modelId: target, wasAliased: normalized !== target };
    }
  }

  // Fallback heuristics for unknown vendor variants
  if (normalized.includes("claude") && normalized.includes("haiku")) {
    return { modelId: "claude-haiku-5-5", wasAliased: true };
  }
  if (normalized.includes("claude") && normalized.includes("opus")) {
    return { modelId: "claude-opus-5-5", wasAliased: true };
  }
  if (normalized.includes("claude")) {
    return { modelId: "claude-sonnet-5-5", wasAliased: true };
  }
  if (normalized.includes("gemini") && normalized.includes("lite")) {
    return { modelId: "gemini-3.5-flash-lite", wasAliased: true };
  }
  if (normalized.includes("gemini")) {
    return { modelId: "gemini-4-hydrogen", wasAliased: true };
  }
  if (normalized.includes("deepseek")) {
    return { modelId: "deepseek-flash", wasAliased: true };
  }
  if (normalized.includes("mistral")) {
    return { modelId: "mistral-large-4", wasAliased: true };
  }
  if (normalized.includes("llama")) {
    return { modelId: "llama-3.3-70b-turbo", wasAliased: true };
  }
  return { modelId: "gpt-6.2-sol", wasAliased: true };
}

function inferTaskTypeFromModel(modelId: string): TaskType {
  const model = MODEL_BY_ID[modelId];
  if (model?.role === "smallest") return "classification";
  return "chat";
}

export interface CsvImportResult {
  ok: true;
  lines: WorkloadLineInput[];
  summary: string;
}

export interface CsvImportError {
  ok: false;
  error: string;
}

function normalizeDateBucket(rawDate: string): string {
  const trimmed = rawDate.trim();
  if (!trimmed) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  if (/^\d{10}$/.test(trimmed)) {
    return new Date(Number(trimmed) * 1000).toISOString().slice(0, 10);
  }
  return trimmed;
}

export function parseUsageCsv(
  csvText: string
): CsvImportResult | CsvImportError {
  const trimmed = csvText.replace(/^\uFEFF/, "").trim();
  if (!trimmed) {
    return { ok: false, error: "CSV file is empty." };
  }

  const rawLines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (rawLines.length < 2) {
    return {
      ok: false,
      error: "CSV must contain a header row and at least one usage row.",
    };
  }
  if (rawLines.length > 5001) {
    return {
      ok: false,
      error: "CSV exceeds the 5,000-row safety limit.",
    };
  }

  const headers = parseCsvLine(rawLines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9_]/g, "_")
  );

  const findCol = (candidates: string[]): number =>
    headers.findIndex((h) => candidates.includes(h));

  const modelCol = findCol(["model", "model_id", "model_name"]);
  const requestsCol = findCol([
    "n_requests",
    "requests",
    "num_requests",
    "request_count",
    "message_count",
    "requests_per_month",
  ]);
  const inputCol = findCol([
    "n_context_tokens_total",
    "input_tokens",
    "prompt_tokens",
    "uncached_input_tokens",
    "total_input_tokens",
  ]);
  const outputCol = findCol([
    "n_generated_tokens_total",
    "output_tokens",
    "completion_tokens",
    "total_output_tokens",
  ]);
  const cacheReadCol = findCol([
    "cache_read_input_tokens",
    "cached_tokens",
    "n_cached_context_tokens_total",
  ]);
  const dateCol = findCol(["date", "usage_date", "aggregation_timestamp", "day"]);

  if (modelCol === -1 || inputCol === -1) {
    return {
      ok: false,
      error:
        "Missing required columns. Expected at least a 'model' column and an input token column (e.g., n_context_tokens_total or input_tokens).",
    };
  }

  interface AggBucket {
    modelId: string;
    wasAliased: boolean;
    totalRequests: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    totalCachedTokens: number;
    dates: Set<string>;
  }

  const buckets = new Map<string, AggBucket>();
  const allDates = new Set<string>();

  for (let i = 1; i < rawLines.length; i += 1) {
    const cells = parseCsvLine(rawLines[i]);
    const rawModel = cells[modelCol];
    if (!rawModel) continue;

    const inputTokens = parsePositiveNumber(cells[inputCol]);
    const outputTokens =
      outputCol >= 0 ? parsePositiveNumber(cells[outputCol]) : 0;
    const cachedTokens =
      cacheReadCol >= 0 ? parsePositiveNumber(cells[cacheReadCol]) : 0;
    const requests =
      requestsCol >= 0 ? parsePositiveNumber(cells[requestsCol]) : 0;

    if (inputTokens <= 0 && outputTokens <= 0) continue;

    const { modelId, wasAliased } = resolveCatalogModelId(rawModel);
    const dateVal =
      dateCol >= 0 ? normalizeDateBucket(cells[dateCol] ?? "") : "";
    if (dateVal) allDates.add(dateVal);

    const existing = buckets.get(modelId) ?? {
      modelId,
      wasAliased,
      totalRequests: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalCachedTokens: 0,
      dates: new Set<string>(),
    };

    existing.wasAliased = existing.wasAliased || wasAliased;
    existing.totalInputTokens += inputTokens + cachedTokens;
    existing.totalOutputTokens += outputTokens;
    existing.totalCachedTokens += cachedTokens;
    // If request count is absent in export, infer ~1 request per 1,200 input tokens
    existing.totalRequests +=
      requests > 0 ? requests : Math.max(1, Math.round(inputTokens / 1200));
    if (dateVal) existing.dates.add(dateVal);

    buckets.set(modelId, existing);
  }

  if (buckets.size === 0) {
    return {
      ok: false,
      error: "No valid token usage rows were found in the CSV.",
    };
  }

  // Normalize multi-day exports (e.g., 7 days) up to a 30-day monthly run rate
  const observedDays = allDates.size;
  const monthlyScale =
    observedDays >= 2 && observedDays < 28 ? 30 / observedDays : 1;

  const lines: WorkloadLineInput[] = [];
  let idx = 1;
  for (const bucket of buckets.values()) {
    const model = MODEL_BY_ID[bucket.modelId];
    if (!model) continue;

    const requestsPerMonth = Math.max(
      1,
      Math.round(bucket.totalRequests * monthlyScale)
    );
    const avgInputTokens = Math.max(
      1,
      Math.round(bucket.totalInputTokens / bucket.totalRequests)
    );
    const avgOutputTokens = Math.max(
      0,
      Math.round(bucket.totalOutputTokens / bucket.totalRequests)
    );
    const observedPrefixRatio =
      bucket.totalInputTokens > 0
        ? Math.min(0.95, bucket.totalCachedTokens / bucket.totalInputTokens)
        : 0;

    const inferredFields: string[] = ["taskType", "qualityRequirement", "batchEligibleShare"];
    if (bucket.wasAliased) inferredFields.push("modelId");
    if (observedPrefixRatio === 0) inferredFields.push("repeatedPrefixShare");

    lines.push({
      id: `csv-line-${idx}`,
      label: `Imported ${model.name} Usage`,
      providerId: model.providerId,
      modelId: model.id,
      requestsPerMonth,
      avgInputTokens,
      avgOutputTokens,
      taskType: inferTaskTypeFromModel(model.id),
      qualityRequirement: "good_enough",
      repeatedPrefixShare:
        observedPrefixRatio > 0
          ? Math.round(observedPrefixRatio * 100) / 100
          : 0.3,
      batchEligibleShare: 0.0,
      inferredFields,
    });
    idx += 1;
    if (lines.length >= 12) break;
  }

  const scaleNote =
    monthlyScale > 1
      ? `Scaled ${observedDays}-day export (${monthlyScale.toFixed(1)}x) to a 30-day monthly rate.`
      : "Aggregated rows directly as monthly volumes.";

  return {
    ok: true,
    lines,
    summary: `Imported ${lines.length} workload line${lines.length === 1 ? "" : "s"} from CSV. ${scaleNote} Review inferred task types and caching shares below.`,
  };
}

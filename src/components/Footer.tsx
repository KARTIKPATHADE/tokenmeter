export function Footer() {
  return (
    <footer className="mt-auto border-t border-zinc-200 bg-white py-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <strong className="font-semibold text-zinc-900">TokenMeter</strong>{" "}
          by Meterline (fictional company assignment build) · Deterministic
          pricing engine verified 2026-12-16
        </p>
        <p>
          OpenAI · Anthropic · Google Gemini · Mistral · DeepSeek · Together AI · Groq
        </p>
      </div>
    </footer>
  );
}

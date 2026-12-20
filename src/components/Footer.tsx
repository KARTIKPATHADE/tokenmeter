export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/75 bg-white/55 py-6 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/50">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-xs text-zinc-600 dark:text-zinc-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
            TokenMeter
          </strong>{" "}
          by Meterline · Verified pricing as of Dec 2026
        </p>
        <p>
          OpenAI · Anthropic · Gemini · Mistral · DeepSeek · Together AI · Groq
        </p>
      </div>
    </footer>
  );
}

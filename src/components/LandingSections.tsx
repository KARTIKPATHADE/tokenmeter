import Link from "next/link";

export function LandingSections() {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const embedOrigin =
    configuredUrl && !configuredUrl.includes("localhost:3000")
      ? configuredUrl.replace(/\/$/, "")
      : "https://YOUR-TOKENMETER-URL";
  const sampleOutcomes = [
    {
      quote:
        "We thought prompt caching was our only lever, then saw our nightly classification job was burning $1,900/mo on a frontier model.",
      author: "Engineering Lead, B2B SaaS (Series A)",
      badge: "Mocked sample testimonial",
    },
    {
      quote:
        "Having an honest 'don't bother migrating for $18/mo' warning on our small webhook made us trust the $2,400/mo savings on our support bot.",
      author: "Founder, DevTools Startup (Seed)",
      badge: "Mocked sample testimonial",
    },
    {
      quote:
        "Dropped the shareable link straight into our Monday sprint review—everyone immediately agreed on the routing split.",
      author: "Staff ML Engineer, Fintech (Series B)",
      badge: "Mocked sample testimonial",
    },
  ];

  const faqs = [
    {
      q: "Is my data stored?",
      a: "Your workload form stays in your browser's local storage while you edit. If you use Plain-English intake, the short text description is sent over HTTPS to our server to extract structured fields and is not persisted. We only save a report to Postgres if you submit the Save & Share form, and your email and company name are always stripped from the public share URL.",
    },
    {
      q: "How accurate is this?",
      a: "Every model rate, cache multiplier, and 50% batch rule comes directly from official provider pricing pages verified on December 16, 2026 (listed in PRICING_SOURCES.md). Quality tier placements trace to public benchmarks like Artificial Analysis, GPQA Diamond, and SWE-bench. Your real bill can still vary slightly with exact tokenizer ratios and cache-hit TTL timing.",
    },
    {
      q: "Why don't you double-count prompt caching and model downgrades?",
      a: "Many calculators add full caching savings on your old flagship model on top of switching to a cheaper model. TokenMeter applies a strict sequential waterfall: Model Downgrade first, then Request Routing, then Prompt Caching on the remaining target models' real rates, and finally Batch discounts.",
    },
    {
      q: "Does this require connecting my OpenAI or Anthropic API keys?",
      a: "No. TokenMeter never asks for your production API keys or account credentials. You can describe your workload in plain English or enter volumes manually in under 30 seconds.",
    },
    {
      q: "What happens if the AI parser is turned off or hits its daily limit?",
      a: "AI is strictly optional and used only to extract initial form fields. Every cost calculation, recommendation, and chart runs 100% deterministically in code—so you can switch to manual mode anytime.",
    },
  ];

  return (
    <div className="space-y-12 border-t border-zinc-200 pt-10">
      {/* Social Proof (Explicitly labeled as mocked per brief) */}
      <section aria-labelledby="social-proof-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="social-proof-heading"
            className="text-base font-semibold text-zinc-950"
          >
            Built for teams auditing real API bills
          </h2>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
            Mocked social proof preview (pre-launch)
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {sampleOutcomes.map((item) => (
            <figure
              key={item.author}
              className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-xs"
            >
              <blockquote className="text-sm leading-relaxed text-zinc-800">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
              <figcaption className="mt-4 border-t border-zinc-100 pt-3">
                <div className="text-xs font-medium text-zinc-950">
                  {item.author}
                </div>
                <div className="text-[11px] text-zinc-600">{item.badge}</div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" aria-labelledby="faq-heading">
        <h2
          id="faq-heading"
          className="text-lg font-semibold tracking-tight text-zinc-950"
        >
          Frequently Asked Questions
        </h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {faqs.map((faq) => (
            <div
              key={faq.q}
              className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs"
            >
              <dt className="text-sm font-semibold text-zinc-950">{faq.q}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-zinc-600">
                {faq.a}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Embeddable Widget Callout */}
      <section
        aria-labelledby="embed-widget-heading"
        className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="embed-widget-heading"
              className="text-base font-semibold text-zinc-950"
            >
              Embed TokenMeter in a Blog Post or Newsletter
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Drop this single script tag into any Markdown or HTML article to
              render the interactive mini cost calculator inline.
            </p>
          </div>
          <Link
            href="/embed"
            className="shrink-0 rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-100"
          >
            Preview /embed
          </Link>
        </div>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-zinc-950 p-3 font-mono text-xs text-zinc-100">
          <code>{`<script src="${embedOrigin}/widget.js" async></script>`}</code>
        </pre>
      </section>
    </div>
  );
}

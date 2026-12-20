import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { MODEL_CATALOG, PRICING_CHECKED_DATE } from "@/lib/models/catalog";

function formatTokenRate(rate: number): string {
  const trimmed = rate.toFixed(4).replace(/0+$/, "");
  const decimals = trimmed.split(".")[1]?.length ?? 0;
  return decimals < 2 ? `$${rate.toFixed(2)}` : `$${trimmed}`;
}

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
    },
    {
      quote:
        "Having an honest 'don't bother migrating for $18/mo' warning on our small webhook made us trust the $2,400/mo savings on our support bot.",
      author: "Founder, DevTools Startup (Seed)",
    },
    {
      quote:
        "Dropped the shareable link straight into our Monday sprint review—everyone immediately agreed on the routing split.",
      author: "Staff ML Engineer, Fintech (Series B)",
    },
  ];

  const faqs = [
    {
      q: "Is my workload data stored?",
      a: "Your workload edits stay in browser localStorage. Plain-English intake sends only your short description over HTTPS to extract fields and is not persisted. Reports are saved to Postgres only when you submit Save & Share, and your email and company name are stripped from public links.",
    },
    {
      q: "How accurate are the pricing & model tiers?",
      a: "Every rate, cache multiplier, and 50% batch rule comes directly from official provider pricing pages verified on December 16, 2026. Quality tiers trace to public benchmarks such as Artificial Analysis, GPQA Diamond, and SWE-bench.",
    },
    {
      q: "Why don't you double-count caching and model downgrades?",
      a: "TokenMeter applies a strict sequential waterfall: Model Downgrade first, then Smart Routing, then Prompt Caching on the target models' real rates, and finally Batch discounts.",
    },
    {
      q: "Do I have to connect my OpenAI or Anthropic API keys?",
      a: "No. TokenMeter never asks for your production LLM API keys or billing credentials.",
    },
    {
      q: "What happens if the AI parser is turned off?",
      a: "AI is optional and only pre-fills form fields. Every cost calculation, recommendation, and chart runs 100% deterministically in TypeScript.",
    },
  ];

  return (
    <div className="space-y-8 border-t border-white/75 pt-10 dark:border-white/10">
      {/* Compact Social Proof */}
      <section aria-labelledby="social-proof-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2
            id="social-proof-heading"
            className="text-base font-semibold text-zinc-950 dark:text-white"
          >
            Built for engineering &amp; finance teams
          </h2>
          <span className="rounded-full border border-amber-200/80 bg-amber-50/80 px-3 py-0.5 text-[11px] font-medium text-amber-900 backdrop-blur-sm dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200">
            Pre-launch sample preview
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
          {sampleOutcomes.map((item) => (
            <figure
              key={item.author}
              className="liquid-glass flex flex-col justify-between rounded-3xl p-5"
            >
              <blockquote className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
              <figcaption className="mt-4 border-t border-white/70 pt-3 text-xs font-medium text-zinc-900 dark:border-white/10 dark:text-zinc-100">
                {item.author}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Clean Accordion FAQ */}
      <section id="faq" aria-labelledby="faq-heading">
        <h2
          id="faq-heading"
          className="px-1 text-base font-semibold text-zinc-950 dark:text-white"
        >
          Frequently Asked Questions
        </h2>
        <div className="liquid-glass mt-3 divide-y divide-white/70 rounded-3xl dark:divide-white/10">
          {faqs.map((faq) => (
            <details key={faq.q} className="group px-5 py-4 sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-zinc-950 dark:text-white">
                <span>{faq.q}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-zinc-500 transition-transform group-open:rotate-180 dark:text-zinc-400"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Reference Tools: Verified Rate Card & Embed Widget */}
      <div className="space-y-4">
        <section
          id="methodology"
          aria-labelledby="rate-card-heading"
          className="liquid-glass rounded-3xl p-5 sm:p-6"
        >
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
              <div>
                <h2
                  id="rate-card-heading"
                  className="text-base font-semibold text-zinc-950 dark:text-white"
                >
                  Verified Rate Card &amp; Citations ({MODEL_CATALOG.length}{" "}
                  Models · 7 Providers)
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Rates verified {PRICING_CHECKED_DATE} from official provider
                  pricing pages and benchmark leaderboards.
                </p>
              </div>
              <span className="liquid-pill inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-100">
                View Rates
                <ChevronDown
                  className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </span>
            </summary>

            <div className="mt-4 overflow-x-auto border-t border-white/70 pt-4 dark:border-white/10">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200/70 text-zinc-500 dark:border-white/10 dark:text-zinc-400">
                    <th scope="col" className="py-2 pr-2 font-medium">
                      Model
                    </th>
                    <th scope="col" className="py-2 px-2 font-medium">
                      Provider
                    </th>
                    <th
                      scope="col"
                      className="py-2 px-2 font-medium text-right whitespace-nowrap"
                    >
                      In / 1M
                    </th>
                    <th
                      scope="col"
                      className="py-2 px-2 font-medium text-right whitespace-nowrap"
                    >
                      Out / 1M
                    </th>
                    <th
                      scope="col"
                      className="py-2 px-2 font-medium text-right whitespace-nowrap"
                    >
                      Cache / 1M
                    </th>
                    <th scope="col" className="py-2 px-2 font-medium text-right">
                      Batch
                    </th>
                    <th scope="col" className="py-2 pl-2 font-medium">
                      Sources
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/50 dark:divide-white/8">
                  {MODEL_CATALOG.map((model) => (
                    <tr key={model.id}>
                      <td className="py-2 pr-2 font-medium text-zinc-950 whitespace-nowrap dark:text-white">
                        {model.name}
                      </td>
                      <td className="py-2 px-2 text-zinc-600 dark:text-zinc-300">
                        {model.providerName}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-zinc-800 whitespace-nowrap dark:text-zinc-200">
                        {formatTokenRate(model.inputPer1M)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-zinc-800 whitespace-nowrap dark:text-zinc-200">
                        {formatTokenRate(model.outputPer1M)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-zinc-800 whitespace-nowrap dark:text-zinc-200">
                        {model.cacheReadPer1M !== null
                          ? formatTokenRate(model.cacheReadPer1M)
                          : "—"}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                        {model.batchDiscount > 0
                          ? `${Math.round(model.batchDiscount * 100)}%${model.supportsBatchAndCacheStacking ? " (stacks)" : " (no stack)"}`
                          : "Included"}
                      </td>
                      <td className="py-2 pl-2 whitespace-nowrap">
                        <a
                          href={model.pricingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-indigo-700 underline underline-offset-2 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300"
                        >
                          Pricing
                        </a>
                        <span className="mx-1.5 text-zinc-400 dark:text-zinc-500">·</span>
                        <a
                          href={model.benchmarkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                        >
                          Benchmarks
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>

        <section
          aria-labelledby="embed-widget-heading"
          className="liquid-glass rounded-3xl p-5 sm:p-6"
        >
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
              <div>
                <h2
                  id="embed-widget-heading"
                  className="text-base font-semibold text-zinc-950 dark:text-white"
                >
                  Embed Mini Calculator
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Add the TokenMeter mini widget to any blog post or newsletter
                  with one script tag.
                </p>
              </div>
              <span className="liquid-pill inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-100">
                Get Embed Code
                <ChevronDown
                  className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </span>
            </summary>

            <div className="mt-4 space-y-3 border-t border-white/70 pt-4 dark:border-white/10">
              <pre className="liquid-glass-dark overflow-x-auto rounded-2xl p-4 font-mono text-xs text-zinc-100">
                <code>{`<script src="${embedOrigin}/widget.js" async></script>`}</code>
              </pre>
              <div>
                <Link
                  href="/embed"
                  className="liquid-pill inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100"
                >
                  Preview /embed widget
                </Link>
              </div>
            </div>
          </details>
        </section>
      </div>
    </div>
  );
}

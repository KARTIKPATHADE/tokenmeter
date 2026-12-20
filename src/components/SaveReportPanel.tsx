"use client";

import { Check, Copy, ExternalLink, Mail, Share2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { WorkloadLineInput, WorkloadReportResult } from "@/lib/models/types";
import { ROLE_OPTIONS, SPEND_BANDS } from "@/lib/schemas/workload";

interface SaveReportPanelProps {
  lines: WorkloadLineInput[];
  report: WorkloadReportResult;
  wantsMeterlineCall: boolean;
  onChangeWantsMeterlineCall: (value: boolean) => void;
  wantsPriceAlerts: boolean;
  onChangeWantsPriceAlerts: (value: boolean) => void;
}

const SPEND_BAND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  under_500: "Under $500 / mo",
  "500_to_2k": "$500 – $2,000 / mo",
  "2k_to_10k": "$2,000 – $10,000 / mo",
  "10k_to_50k": "$10,000 – $50,000 / mo",
  over_50k: "$50,000+ / mo",
};

export function SaveReportPanel({
  lines,
  report,
  wantsMeterlineCall,
  onChangeWantsMeterlineCall,
  wantsPriceAlerts,
  onChangeWantsPriceAlerts,
}: SaveReportPanelProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<string>("");
  const [websiteHoneypot, setWebsiteHoneypot] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    slug: string;
    reportUrl: string;
    emailSent: boolean;
    emailNote?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim()) {
      setErrorMessage("Please enter your email address to save and receive the report link.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines,
          email: email.trim(),
          companyName: companyName.trim(),
          role: role || "",
          spendBand: spendBand || undefined,
          wantsPriceAlerts,
          wantsMeterlineCall,
          website: websiteHoneypot,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setErrorMessage(payload.error || "Unable to save report right now.");
        return;
      }

      setSavedResult({
        slug: payload.slug,
        reportUrl: payload.reportUrl,
        emailSent: payload.emailSent,
        emailNote: payload.emailNote,
      });
    } catch {
      setErrorMessage("Network error while saving report. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCopyUrl() {
    if (!savedResult) return;
    try {
      await navigator.clipboard.writeText(savedResult.reportUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback not strictly needed since URL is selectable in UI
    }
  }

  return (
    <section
      id="save-report-panel"
      aria-labelledby="save-report-heading"
      className="liquid-glass rounded-3xl p-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <div className="liquid-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-indigo-700 dark:text-indigo-300">
          <Share2 className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h3
            id="save-report-heading"
            className="text-base font-semibold text-zinc-950 dark:text-white"
          >
            Save &amp; Share Your Report
          </h3>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
            Email yourself a permanent link and generate a public share URL
            with an Open Graph savings card.{" "}
            <strong className="font-medium text-zinc-800 dark:text-zinc-100">
              Your email and company name are automatically stripped from the
              public URL.
            </strong>
          </p>
        </div>
      </div>

      {savedResult ? (
        <div className="liquid-glass-emerald mt-5 rounded-2xl p-4">
          <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">
            Report saved and public link ready
          </p>
          <p className="mt-1 text-xs text-emerald-900 dark:text-emerald-200">
            {savedResult.emailSent
              ? `We emailed a permanent copy to ${email}.`
              : `Report persisted cleanly (${savedResult.emailNote ?? "email delivery skipped in local mode"}). Use the share link below anytime.`}
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              readOnly
              aria-label="Shareable public report URL"
              value={savedResult.reportUrl}
              className="liquid-input flex-1 rounded-xl px-3 py-2 font-mono text-xs text-zinc-900 dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={handleCopyUrl}
              className="liquid-pill inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-zinc-900 transition-transform hover:scale-[1.02] dark:text-zinc-100"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy URL
                </>
              )}
            </button>
            <Link
              href={`/r/${savedResult.slug}`}
              className="liquid-btn-primary inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white transition-transform hover:scale-[1.02] dark:text-zinc-950"
            >
              Open Public Report
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200/80 bg-red-50/85 p-3 text-sm text-red-900 backdrop-blur-md dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-100"
            >
              {errorMessage}
            </div>
          )}

          {/* Honeypot field hidden from screen readers and visual users */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website-hp">Website</label>
            <input
              id="website-hp"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={websiteHoneypot}
              onChange={(e) => setWebsiteHoneypot(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lead-email"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Email Address <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="liquid-input mt-1.5 block w-full rounded-xl px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            <div>
              <label
                htmlFor="lead-company"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Company Name{" "}
                <span className="font-normal text-zinc-600 dark:text-zinc-400">
                  (optional, never public)
                </span>
              </label>
              <input
                id="lead-company"
                type="text"
                maxLength={120}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Labs"
                className="liquid-input mt-1.5 block w-full rounded-xl px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            <div>
              <label
                htmlFor="lead-role"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Your Role{" "}
                <span className="font-normal text-zinc-500 dark:text-zinc-400">
                  (optional)
                </span>
              </label>
              <select
                id="lead-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="liquid-input mt-1.5 block w-full rounded-xl px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100"
              >
                <option value="">Select role...</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="lead-spend-band"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Monthly LLM Spend Band{" "}
                <span className="font-normal text-zinc-500 dark:text-zinc-400">
                  (optional)
                </span>
              </label>
              <select
                id="lead-spend-band"
                value={spendBand}
                onChange={(e) => setSpendBand(e.target.value)}
                className="liquid-input mt-1.5 block w-full rounded-xl px-3 py-2 text-sm text-zinc-950 dark:text-zinc-100"
              >
                <option value="">Select spend band...</option>
                {SPEND_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {SPEND_BAND_LABELS[band]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {report.savingsBand === "high" && (
              <label className="flex items-start gap-2.5 text-sm text-zinc-800 dark:text-zinc-200">
                <input
                  type="checkbox"
                  checked={wantsMeterlineCall}
                  onChange={(e) => onChangeWantsMeterlineCall(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-zinc-300 accent-indigo-600 dark:border-zinc-600 dark:accent-indigo-400"
                />
                <span>
                  Offer me a 15-minute call with Meterline to lock in 20%
                  committed-capacity pricing &amp; automated model routing.
                </span>
              </label>
            )}

            <label className="flex items-start gap-2.5 text-sm text-zinc-800 dark:text-zinc-200">
              <input
                type="checkbox"
                checked={wantsPriceAlerts}
                onChange={(e) => onChangeWantsPriceAlerts(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-zinc-300 accent-indigo-600 dark:border-zinc-600 dark:accent-indigo-400"
              />
              <span>
                Tell me when provider prices drop for the models in my stack.
              </span>
            </label>
          </div>

          <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Rate-limited for abuse protection. Email &amp; company name stay private.
            </p>
            <button
              type="submit"
              disabled={isSaving}
              className="liquid-btn-accent inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              {isSaving ? "Saving Report..." : "Email & Create Shareable URL"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

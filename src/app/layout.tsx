import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "TokenMeter — LLM API Cost Optimizer by Meterline",
    template: "%s | TokenMeter",
  },
  description:
    "Describe your LLM workload in plain English and uncover deterministic model downgrade, prompt caching, batch pricing, and routing savings in seconds.",
  openGraph: {
    type: "website",
    title: "TokenMeter — Stop Overpaying Frontier Models for Routine API Calls",
    description:
      "Instant, source-backed LLM cost breakdown across 7 providers. Zero login required.",
    siteName: "TokenMeter",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenMeter — LLM API Cost Optimizer",
    description:
      "Calculate real model downgrade, prompt caching, batch, and routing savings across your LLM stack.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-950">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-zinc-950 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}

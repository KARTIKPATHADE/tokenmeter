import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { isClerkConfigured } from "@/lib/auth/clerk-config";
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

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("tokenmeter_theme");if(t!=="dark"&&t!=="light"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.classList.toggle("dark",t==="dark");document.documentElement.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  const content = (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-zinc-950 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>
      {children}
    </>
  );

  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col text-zinc-950 selection:bg-indigo-100 selection:text-indigo-950 dark:text-zinc-100 dark:selection:bg-indigo-500/30 dark:selection:text-white">
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        {isClerkConfigured() ? <ClerkProvider>{content}</ClerkProvider> : content}
      </body>
    </html>
  );
}

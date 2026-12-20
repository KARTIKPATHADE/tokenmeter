import { CheckCircle2, Gauge, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { ThemeToggle } from "@/components/ThemeToggle";

interface AuthPageShellProps {
  mode: "sign-in" | "sign-up";
  children: ReactNode;
}

const HIGHLIGHTS = [
  "Compare 24 models across 7 LLM providers in seconds",
  "See clear downgrade, caching, batch, and routing savings",
  "Export privacy-safe share links for your engineering team",
];

/**
 * Auth layout shell for optional sign-in and sign-up routes.
 * Wraps Clerk auth components in `<Suspense>` for Next.js 16 Cache Components.
 */
export function AuthPageShell({ mode, children }: AuthPageShellProps) {
  const isSignIn = mode === "sign-in";

  return (
    <>
      <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6">
        <div className="liquid-glass mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full px-4 sm:px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="liquid-btn-primary flex h-8 w-8 items-center justify-center rounded-full text-white dark:text-zinc-950">
              <Gauge className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-base">
              TokenMeter
            </span>
            <span className="liquid-glass-subtle hidden rounded-full px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 sm:inline-block">
              by Meterline
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />

            <nav
              aria-label="Authentication mode"
              className="inline-flex rounded-full bg-zinc-950/5 p-1 text-xs dark:bg-white/8"
            >
              {isSignIn ? (
                <span
                  aria-current="page"
                  className="liquid-pill rounded-full px-3.5 py-1 font-semibold text-zinc-950 dark:text-white"
                >
                  Sign in
                </span>
              ) : (
                <Link
                  href="/sign-in"
                  className="rounded-full px-3.5 py-1 font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                >
                  Sign in
                </Link>
              )}

              {!isSignIn ? (
                <span
                  aria-current="page"
                  className="liquid-pill rounded-full px-3.5 py-1 font-semibold text-zinc-950 dark:text-white"
                >
                  Sign up
                </span>
              ) : (
                <Link
                  href="/sign-up"
                  className="rounded-full px-3.5 py-1 font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                >
                  Sign up
                </Link>
              )}
            </nav>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-10 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:py-16"
      >
        <section className="liquid-glass max-w-md space-y-5 rounded-3xl p-6 text-center sm:p-8 lg:text-left">
          <div className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            LLM Cost Optimizer
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
            {isSignIn
              ? "Welcome back to TokenMeter"
              : "Get started with TokenMeter"}
          </h1>

          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-base">
            {isSignIn
              ? "Sign in to open the interactive LLM spend calculator and review optimization opportunities."
              : "Create a free account to audit your AI API bills and find easy savings without sacrificing quality."}
          </p>

          <ul className="space-y-2.5 pt-1 text-left text-sm text-zinc-700 dark:text-zinc-200">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="border-t border-white/70 pt-3 text-sm dark:border-white/10">
            <span className="text-zinc-500 dark:text-zinc-400">
              {isSignIn ? "New to TokenMeter?" : "Already have an account?"}
            </span>{" "}
            <Link
              href={isSignIn ? "/sign-up" : "/sign-in"}
              className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              {isSignIn ? "Create an account" : "Sign in"}
            </Link>
          </div>
        </section>

        <section
          aria-label={isSignIn ? "Sign in form" : "Sign up form"}
          className="liquid-glass flex w-full max-w-md justify-center rounded-3xl p-3 sm:p-4"
        >
          <Suspense
            fallback={
              <div
                className="h-96 w-full max-w-md animate-pulse rounded-2xl bg-white/60 dark:bg-white/10"
                aria-hidden="true"
              />
            }
          >
            {children}
          </Suspense>
        </section>
      </main>
      <Footer />
    </>
  );
}

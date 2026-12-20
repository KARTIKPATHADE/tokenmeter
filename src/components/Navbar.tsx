import Link from "next/link";
import { Suspense } from "react";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { Gauge } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { isClerkConfigured } from "@/lib/auth/clerk-config";

interface NavbarProps {
  showMethodologyLink?: boolean;
}

export function Navbar({ showMethodologyLink = true }: NavbarProps) {
  const clerkEnabled = isClerkConfigured();

  return (
    <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6">
      <div className="liquid-glass mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full px-4 sm:px-5">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <span className="liquid-btn-primary flex h-8 w-8 items-center justify-center rounded-full text-white dark:text-zinc-950">
              <Gauge className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-base">
              TokenMeter
            </span>
          </Link>
          <span className="liquid-glass-subtle hidden rounded-full px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 md:inline-block">
            by Meterline
          </span>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-2 text-sm sm:gap-3"
        >
          {showMethodologyLink ? (
            <div className="hidden items-center gap-1 rounded-full bg-zinc-950/4 p-1 dark:bg-white/6 sm:flex">
              <a
                href="#workload-builder"
                className="rounded-full px-3 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-white/80 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/15 dark:hover:text-white"
              >
                Calculator
              </a>
              <a
                href="#methodology"
                className="rounded-full px-3 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-white/80 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/15 dark:hover:text-white"
              >
                Rates
              </a>
              <a
                href="#faq"
                className="rounded-full px-3 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-white/80 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/15 dark:hover:text-white"
              >
                FAQ
              </a>
            </div>
          ) : (
            <Link
              href="/"
              className="liquid-pill rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-800 transition-transform hover:scale-[1.02] hover:text-zinc-950 dark:text-zinc-100 dark:hover:text-white"
            >
              Back to Calculator
            </Link>
          )}

          <ThemeToggle />

          {clerkEnabled && (
            <Suspense
              fallback={
                <div
                  className="h-8 w-20 animate-pulse rounded-full bg-white/60 dark:bg-white/10"
                  aria-hidden="true"
                />
              }
            >
              <Show when="signed-out">
                <div className="flex items-center gap-1.5">
                  <SignInButton mode="modal">
                    <button
                      type="button"
                      suppressHydrationWarning
                      className="liquid-pill whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-zinc-800 transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-zinc-100"
                    >
                      Sign in
                    </button>
                  </SignInButton>
                  <SignUpButton mode="modal">
                    <button
                      type="button"
                      suppressHydrationWarning
                      className="liquid-btn-primary whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-white transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-zinc-950"
                    >
                      Sign up
                    </button>
                  </SignUpButton>
                </div>
              </Show>
              <Show when="signed-in">
                <UserButton />
              </Show>
            </Suspense>
          )}
        </nav>
      </div>
    </header>
  );
}

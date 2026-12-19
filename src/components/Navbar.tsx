import Link from "next/link";
import { Gauge } from "lucide-react";

interface NavbarProps {
  showMethodologyLink?: boolean;
}

export function Navbar({ showMethodologyLink = true }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white">
              <Gauge className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight text-zinc-950">
              TokenMeter
            </span>
          </Link>
          <span className="hidden rounded-full border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 sm:inline-block">
            by Meterline
          </span>
        </div>

        <nav aria-label="Primary navigation" className="flex items-center gap-4 text-sm">
          {showMethodologyLink ? (
            <>
              <a
                href="#workload-builder"
                className="font-medium text-zinc-700 hover:text-zinc-950"
              >
                Calculator
              </a>
              <a
                href="#methodology"
                className="font-medium text-zinc-700 hover:text-zinc-950"
              >
                Rates
              </a>
              <a
                href="#faq"
                className="font-medium text-zinc-700 hover:text-zinc-950"
              >
                FAQ
              </a>
            </>
          ) : (
            <Link
              href="/"
              className="rounded-lg bg-zinc-950 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Run New Audit
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

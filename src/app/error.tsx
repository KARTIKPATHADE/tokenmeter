"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-[70vh] w-full max-w-xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6"
    >
      <div className="liquid-glass flex h-12 w-12 items-center justify-center rounded-2xl text-amber-700 dark:text-amber-300">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-5 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
        An unexpected error interrupted rendering. Your workload draft in local
        storage is preserved.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          suppressHydrationWarning
          onClick={() => retry()}
          className="liquid-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02] dark:text-zinc-950"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try Again
        </button>
        <Link
          href="/"
          className="liquid-pill inline-flex items-center rounded-full px-5 py-2.5 text-sm font-medium text-zinc-900 transition-transform hover:scale-[1.02] dark:text-zinc-100"
        >
          Back to Calculator
        </Link>
      </div>
    </main>
  );
}

import Link from "next/link";
import { ArrowRight, FileQuestion } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

export default function NotFound() {
  return (
    <>
      <Navbar showMethodologyLink={false} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6"
      >
        <div className="liquid-glass flex h-12 w-12 items-center justify-center rounded-2xl text-zinc-900 dark:text-zinc-100">
          <FileQuestion className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
          Report or page not found
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          This TokenMeter report link may have expired or the URL is incorrect.
          You can run a fresh deterministic LLM cost audit in under 30 seconds.
        </p>
        <Link
          href="/"
          className="liquid-btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02] dark:text-zinc-950"
        >
          Run New Cost Audit
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </main>
      <Footer />
    </>
  );
}

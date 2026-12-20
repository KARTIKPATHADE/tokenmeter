import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { AuthPageShell } from "@/components/AuthPageShell";
import { isClerkConfigured } from "@/lib/auth/clerk-config";

export default function SignInPage() {
  return (
    <AuthPageShell mode="sign-in">
      {isClerkConfigured() ? (
        <SignIn />
      ) : (
        <div className="space-y-3 p-6 text-center">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Optional sign-in is disabled in this environment.
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            TokenMeter requires no account to audit workloads or share reports.
          </p>
          <Link
            href="/"
            className="liquid-btn-primary inline-flex rounded-full px-5 py-2 text-xs font-semibold text-white dark:text-zinc-950"
          >
            Go to Calculator
          </Link>
        </div>
      )}
    </AuthPageShell>
  );
}

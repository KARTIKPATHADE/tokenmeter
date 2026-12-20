/**
 * Returns true only when both Clerk publishable and secret keys are configured.
 * Allows TokenMeter to run login-free when Clerk keys are absent (e.g. CI or preview).
 */
export function isClerkConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() &&
      process.env.CLERK_SECRET_KEY?.trim()
  );
}

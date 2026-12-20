import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isClerkConfigured } from "@/lib/auth/clerk-config";

const ENV_KEYS = [
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
] as const;

describe("Optional Clerk configuration guard", () => {
  const savedEnv: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> =
    {};

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      savedEnv[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (savedEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = savedEnv[key];
      }
    }
  });

  it("returns false when Clerk keys are missing or blank so root remains zero-login", () => {
    expect(isClerkConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_placeholder";
    process.env.CLERK_SECRET_KEY = "   ";
    expect(isClerkConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "   ";
    process.env.CLERK_SECRET_KEY = "sk_test_placeholder";
    expect(isClerkConfigured()).toBe(false);
  });

  it("returns true only when both Clerk publishable and secret keys are configured", () => {
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_placeholder";
    process.env.CLERK_SECRET_KEY = "sk_test_placeholder";
    expect(isClerkConfigured()).toBe(true);
  });
});

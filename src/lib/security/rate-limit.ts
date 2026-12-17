import { consumeRateLimitBucket } from "../db/store";

export function extractClientIp(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export async function checkEndpointRateLimit(
  endpoint: "intake" | "reports" | "spot_check",
  ip: string
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const sanitizedIp = ip.slice(0, 64);
  if (endpoint === "spot_check") {
    const hourly = await consumeRateLimitBucket(
      `spot:h:${sanitizedIp}`,
      3,
      60 * 60 * 1000
    );
    if (!hourly.allowed) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((hourly.resetAtMs - Date.now()) / 1000)
        ),
      };
    }

    const daily = await consumeRateLimitBucket(
      `spot:d:${sanitizedIp}`,
      8,
      24 * 60 * 60 * 1000
    );
    if (!daily.allowed) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((daily.resetAtMs - Date.now()) / 1000)
        ),
      };
    }

    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (endpoint === "intake") {
    const hourly = await consumeRateLimitBucket(
      `intake:h:${sanitizedIp}`,
      10,
      60 * 60 * 1000
    );
    if (!hourly.allowed) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((hourly.resetAtMs - Date.now()) / 1000)
        ),
      };
    }

    const daily = await consumeRateLimitBucket(
      `intake:d:${sanitizedIp}`,
      20,
      24 * 60 * 60 * 1000
    );
    if (!daily.allowed) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((daily.resetAtMs - Date.now()) / 1000)
        ),
      };
    }

    return { allowed: true, retryAfterSeconds: 0 };
  }

  // Lead / report submission endpoint: stricter limit (5 per hour per IP)
  const hourly = await consumeRateLimitBucket(
    `reports:h:${sanitizedIp}`,
    5,
    60 * 60 * 1000
  );
  if (!hourly.allowed) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((hourly.resetAtMs - Date.now()) / 1000)
      ),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

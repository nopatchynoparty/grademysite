import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

type Window = `${number} ${"s" | "m" | "h" | "d"}`;
type LimitResult = { success: boolean; reset: number };

function make(prefix: string, requests: number, window: Window) {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return null;
  }
  const limiter = new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(requests, window),
    prefix: `ratelimit:${prefix}`,
    analytics: false,
    timeout: 2000, // if Redis is slow, allow the request rather than hang
  });

  return {
    // Fail open: an expired or unreachable Redis must never take down the scan or login
    async limit(key: string): Promise<LimitResult> {
      try {
        return await limiter.limit(key);
      } catch (err) {
        console.error(`[rateLimit:${prefix}] Redis unavailable — allowing request`, err);
        return { success: true, reset: Date.now() };
      }
    },
  };
}

// 5 free scans per IP per hour
export const scanRatelimit = make("scan", 5, "1 h");

// 10 login attempts per IP per 15 minutes
export const loginRatelimit = make("login", 10, "15 m");

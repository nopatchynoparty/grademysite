import { unstable_cache } from "next/cache";
import { Redis } from "@upstash/redis";

// Total successful free scans, counted from 2026-12-15 (no earlier scans were recorded).
// Stores a single integer: no URLs, IPs or other personal data.
const KEY = "stats:scans_completed";

// Below this the hero shows nothing — a small number reads as "nobody uses this".
export const SCAN_COUNT_DISPLAY_THRESHOLD = 250;

const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? Redis.fromEnv()
    : null;

export async function incrementScanCount(): Promise<void> {
  try {
    await redis?.incr(KEY);
  } catch (err) {
    console.error("[scanCounter] increment failed", err);
  }
}

/**
 * Returns the count (cached for an hour so the homepage stays pre-rendered),
 * or null if Redis is unavailable.
 */
export const getScanCount = unstable_cache(
  async (): Promise<number | null> => {
    if (!redis) return null;
    try {
      const value = await redis.get<number>(KEY);
      return typeof value === "number" ? value : 0;
    } catch (err) {
      console.error("[scanCounter] read failed", err);
      return null;
    }
  },
  ["scans-completed"],
  { revalidate: 3600 }
);

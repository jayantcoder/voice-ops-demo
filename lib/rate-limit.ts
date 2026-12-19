/**
 * Fixed-window rate limiter kept in memory.
 *
 * Good enough for one server process. On serverless hosts each instance keeps
 * its own counts, so a production app would use a shared store (Redis, Upstash).
 */

type Window = { start: number; count: number };

export type RateLimitResult = { ok: true; remaining: number } | { ok: false; retryAfterSec: number };

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const windows = new Map<string, Window>();

  return function check(key: string, now = Date.now()): RateLimitResult {
    // Drop expired windows now and then, so the map can't grow without bound.
    if (windows.size > 10_000) {
      for (const [k, w] of windows) if (now - w.start >= windowMs) windows.delete(k);
    }
    const w = windows.get(key);
    if (!w || now - w.start >= windowMs) {
      windows.set(key, { start: now, count: 1 });
      return { ok: true, remaining: limit - 1 };
    }
    if (w.count >= limit) return { ok: false, retryAfterSec: Math.ceil((w.start + windowMs - now) / 1000) };
    w.count += 1;
    return { ok: true, remaining: limit - w.count };
  };
}

/** Best-effort client IP: the first address the proxy saw. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip") || "unknown";
}

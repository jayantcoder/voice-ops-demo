import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limit";
import { SESSION_TTL_SEC, createSessionValue, passcodeMatches, readSessionValue } from "./session";

const SECRET = "test-session-secret-at-least-32-characters";
const NOW = new Date("2026-12-19T10:00:00Z");

describe("session cookie", () => {
  it("round-trips the admin role", () => {
    const v = createSessionValue("admin", { secret: SECRET, now: NOW });
    expect(readSessionValue(v, { secret: SECRET, now: NOW })).toBe("admin");
  });

  it("falls back to agent for anything it can't trust", () => {
    const v = createSessionValue("admin", { secret: SECRET, now: NOW });
    const [body, sig] = v.split(".");
    const forgedBody = Buffer.from(JSON.stringify({ role: "admin", exp: 9_999_999_999 })).toString("base64url");
    expect(readSessionValue(`${forgedBody}.${sig}`, { secret: SECRET, now: NOW })).toBe("agent");
    expect(readSessionValue(v, { secret: `${SECRET}-other`, now: NOW })).toBe("agent");
    expect(readSessionValue(`${body}.${sig}.x`, { secret: SECRET, now: NOW })).toBe("agent");
    expect(readSessionValue(undefined, { secret: SECRET })).toBe("agent");
    expect(readSessionValue("garbage", { secret: SECRET })).toBe("agent");
    const later = new Date(NOW.getTime() + (SESSION_TTL_SEC + 1) * 1000);
    expect(readSessionValue(v, { secret: SECRET, now: later })).toBe("agent");
  });
});

describe("passcode", () => {
  it("matches only the exact passcode", () => {
    expect(passcodeMatches("open-sesame", "open-sesame")).toBe(true);
    expect(passcodeMatches("open-sesam", "open-sesame")).toBe(false);
    expect(passcodeMatches("", "open-sesame")).toBe(false);
  });
});

describe("rate limiter", () => {
  it("allows the limit, then refuses until the window resets", () => {
    const check = createRateLimiter({ limit: 2, windowMs: 60_000 });
    expect(check("ip", 0).ok).toBe(true);
    expect(check("ip", 1_000).ok).toBe(true);
    const third = check("ip", 2_000);
    expect(third).toEqual({ ok: false, retryAfterSec: 58 });
    expect(check("other-ip", 2_000).ok).toBe(true);
    expect(check("ip", 60_000).ok).toBe(true);
  });
});

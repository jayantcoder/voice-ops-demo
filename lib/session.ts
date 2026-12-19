import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import type { Role } from "./types";

/**
 * Demo sign-in: the server decides the role from a signed, httpOnly cookie.
 * Admin needs a passcode. Without a valid cookie every request is an agent,
 * so nothing in the URL or the request body can unmask data.
 */

export const SESSION_COOKIE = "vo_session";
export const SESSION_TTL_SEC = 8 * 60 * 60;

type Session = { role: Role; exp: number };

let warned = false;
function devFallback(name: string, value: string): string {
  if (process.env.NODE_ENV === "production") {
    throw new Error(`${name} is missing or too short. See .env.example.`);
  }
  if (!warned) {
    warned = true;
    console.warn(`${name} not set: using an insecure development value.`);
  }
  return value;
}

export function sessionSecret(): string {
  const s = process.env.SESSION_SECRET;
  return s && s.length >= 32 ? s : devFallback("SESSION_SECRET", "dev-only-insecure-session-secret-0000");
}

export function adminPasscode(): string {
  const p = process.env.DEMO_ADMIN_PASSCODE;
  return p && p.length >= 8 ? p : devFallback("DEMO_ADMIN_PASSCODE", "admin-demo");
}

const hmac = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest();

export function createSessionValue(role: Role, opts: { secret?: string; now?: Date } = {}): string {
  const now = Math.floor((opts.now ?? new Date()).getTime() / 1000);
  const body = Buffer.from(JSON.stringify({ role, exp: now + SESSION_TTL_SEC } satisfies Session)).toString(
    "base64url",
  );
  return `${body}.${hmac(body, opts.secret ?? sessionSecret()).toString("base64url")}`;
}

export function readSessionValue(value: string | undefined, opts: { secret?: string; now?: Date } = {}): Role {
  if (!value || value.length > 512) return "agent";
  const [body, sig, extra] = value.split(".");
  if (!body || !sig || extra !== undefined) return "agent";
  const expected = hmac(body, opts.secret ?? sessionSecret());
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return "agent";
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Session;
    const now = Math.floor((opts.now ?? new Date()).getTime() / 1000);
    return s.role === "admin" && typeof s.exp === "number" && now <= s.exp ? "admin" : "agent";
  } catch {
    return "agent";
  }
}

/** The role for this request. Defaults to the least privileged one. */
export function roleFrom(req: NextRequest): Role {
  try {
    return readSessionValue(req.cookies.get(SESSION_COOKIE)?.value);
  } catch {
    return "agent"; // no secret configured: fail closed, never unmask
  }
}

/** Compares in constant time, hashing first so different lengths leak nothing. */
export function passcodeMatches(given: string, expected = adminPasscode()): boolean {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/** State-changing requests must come from this site (with SameSite=Lax, a second line against CSRF). */
export function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_TTL_SEC,
};

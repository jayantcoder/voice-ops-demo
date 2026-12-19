import { NextResponse, type NextRequest } from "next/server";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import {
  SESSION_COOKIE,
  cookieOptions,
  createSessionValue,
  isSameOrigin,
  passcodeMatches,
  roleFrom,
} from "@/lib/session";

// Five passcode attempts per minute per IP slows down guessing.
const limitSignIn = createRateLimiter({ limit: 5, windowMs: 60_000 });

const json = (body: unknown, init?: ResponseInit) =>
  NextResponse.json(body, { ...init, headers: { "Cache-Control": "no-store", ...init?.headers } });

export function GET(req: NextRequest) {
  return json({ role: roleFrom(req) });
}

/** Sign in as admin with the demo passcode. */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return json({ error: "Cross-site request refused." }, { status: 403 });

  const limit = limitSignIn(clientIp(req.headers));
  if (!limit.ok) {
    return json(
      { error: `Too many attempts. Try again in ${limit.retryAfterSec} s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let passcode: unknown;
  try {
    passcode = ((await req.json()) as { passcode?: unknown }).passcode;
  } catch {
    return json({ error: "Send JSON with a passcode." }, { status: 400 });
  }
  if (typeof passcode !== "string" || passcode.length === 0 || passcode.length > 100) {
    return json({ error: "Enter the passcode." }, { status: 400 });
  }

  let ok: boolean;
  let value: string;
  try {
    ok = passcodeMatches(passcode);
    value = createSessionValue("admin");
  } catch (e) {
    console.error(e);
    return json({ error: "Admin sign-in isn't set up on this server." }, { status: 500 });
  }
  if (!ok) return json({ error: "Wrong passcode." }, { status: 401 });

  const res = json({ role: "admin" });
  res.cookies.set(SESSION_COOKIE, value, cookieOptions);
  return res;
}

/** Sign out: back to the agent view. */
export function DELETE(req: NextRequest) {
  if (!isSameOrigin(req)) return json({ error: "Cross-site request refused." }, { status: 403 });
  const res = json({ role: "agent" });
  res.cookies.set(SESSION_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return res;
}

"use client";

import { useEffect, useRef, useState } from "react";
import type { Role } from "@/lib/types";

type Props = { role: Role | null; onChange: (role: Role) => void };

/** Agent / admin switch. Becoming admin needs the demo passcode; the server sets the role. */
export function RoleSwitch({ role, onChange }: Props) {
  const [asking, setAsking] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (asking) inputRef.current?.focus();
  }, [asking]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json().catch(() => ({}))) as { role?: Role; error?: string };
      if (!res.ok) {
        setError(data.error ?? `Sign-in failed (${res.status}).`);
        return;
      }
      setAsking(false);
      setPasscode("");
      onChange("admin");
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/session", { method: "DELETE" });
      onChange("agent");
    } finally {
      setBusy(false);
    }
  }

  if (role === null) return <div className="shimmer" style={{ width: 190, height: 34 }} aria-label="Loading role" />;

  return (
    <div className="role-switch">
      <div className="segmented" role="group" aria-label="View as">
        <button
          type="button"
          aria-pressed={role === "agent"}
          className={role === "agent" ? "on" : ""}
          onClick={() => role === "admin" && signOut()}
          disabled={busy}
          title="Phone numbers and surnames are masked"
        >
          Agent view
        </button>
        <button
          type="button"
          aria-pressed={role === "admin"}
          className={role === "admin" ? "on" : ""}
          onClick={() => role === "agent" && setAsking((a) => !a)}
          disabled={busy}
          title="Full customer details (needs the demo passcode)"
        >
          Admin view
        </button>
      </div>

      {asking && role === "agent" && (
        <form className="card passcode" onSubmit={signIn}>
          <label className="field">
            <span>Admin passcode</span>
            <input
              ref={inputRef}
              type="password"
              autoComplete="current-password"
              value={passcode}
              maxLength={100}
              onChange={(e) => setPasscode(e.target.value)}
              aria-invalid={!!error}
            />
          </label>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className="passcode-actions">
            <button type="button" className="btn ghost" onClick={() => setAsking(false)}>
              Cancel
            </button>
            <button className="btn primary" disabled={busy || !passcode}>
              {busy ? "Checking…" : "Sign in"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

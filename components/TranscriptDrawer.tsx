"use client";

import { useEffect, useRef, useState } from "react";
import { OUTCOME_CLASS, formatDateTime, formatDuration, formatRupees } from "@/lib/format";
import type { Call, Role } from "@/lib/types";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; call: Call };

export function TranscriptDrawer({ id, role, onClose }: { id: string; role: Role; onClose: () => void }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    setState({ status: "loading" });
    // role is a dependency so the drawer refetches (masked or not) after signing in or out
    fetch(`/api/calls/${encodeURIComponent(id)}`, { signal: ctrl.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(r.status === 404 ? "This call no longer exists." : `Request failed (${r.status})`);
        return (await r.json()) as Call;
      })
      .then((call) => setState({ status: "ready", call }))
      .catch((e: Error) => {
        if (e.name !== "AbortError") setState({ status: "error", message: e.message });
      });
    return () => ctrl.abort();
  }, [id, role]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={`Call ${id}`}>
        <header className="drawer-head">
          <div>
            <div className="muted small">Call</div>
            <h2 className="mono">{id}</h2>
          </div>
          <button ref={closeRef} className="btn ghost" onClick={onClose} aria-label="Close (Esc)">
            Close ✕
          </button>
        </header>

        {state.status === "loading" && (
          <div className="drawer-body">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="shimmer" style={{ height: 40, marginBottom: 12 }} />
            ))}
          </div>
        )}
        {state.status === "error" && <div className="drawer-body error">{state.message}</div>}
        {state.status === "ready" && (
          <div className="drawer-body">
            <dl className="meta">
              <div>
                <dt>Customer</dt>
                <dd>{state.call.customerName}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd className="mono">{state.call.phone}</dd>
              </div>
              <div>
                <dt>Workflow</dt>
                <dd>{state.call.workflow}</dd>
              </div>
              <div>
                <dt>Language</dt>
                <dd>{state.call.language}</dd>
              </div>
              <div>
                <dt>Started</dt>
                <dd>{formatDateTime(state.call.startedAt)}</dd>
              </div>
              <div>
                <dt>Duration</dt>
                <dd>{formatDuration(state.call.durationSec)}</dd>
              </div>
              <div>
                <dt>Outcome</dt>
                <dd>
                  <span className={`badge ${OUTCOME_CLASS[state.call.outcome]}`}>{state.call.outcome}</span>
                </dd>
              </div>
              {state.call.amountDue !== null && (
                <div>
                  <dt>Amount due</dt>
                  <dd>{formatRupees(state.call.amountDue)}</dd>
                </div>
              )}
            </dl>

            <h3>
              Transcript <span className="muted small">(shown in English)</span>
            </h3>
            <ol className="transcript">
              {state.call.transcript.map((t, i) => (
                <li key={i} className={`turn ${t.speaker}`}>
                  <div className="turn-meta">
                    <span>{t.speaker === "agent" ? "AI agent" : "Customer"}</span>
                    <span className="mono">{formatDuration(t.atSec)}</span>
                  </div>
                  <p>{t.text}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </aside>
    </>
  );
}

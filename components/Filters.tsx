"use client";

import { useEffect, useState } from "react";
import { LANGUAGES, OUTCOMES, WORKFLOWS } from "@/lib/types";

export type FilterState = {
  q: string;
  workflow: string[];
  outcome: string[];
  language: string;
  from: string;
  to: string;
};

type Props = {
  value: FilterState;
  onChange: (next: Partial<FilterState>) => void;
  onReset: () => void;
};

function toggle(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function Filters({ value, onChange, onReset }: Props) {
  // Typing updates the box at once and the query after a short pause.
  const [q, setQ] = useState(value.q);
  useEffect(() => setQ(value.q), [value.q]);
  useEffect(() => {
    if (q === value.q) return;
    const t = setTimeout(() => onChange({ q }), 300);
    return () => clearTimeout(t);
  }, [q, value.q, onChange]);

  const active = value.q || value.workflow.length || value.outcome.length || value.language || value.from || value.to;

  return (
    <section className="card filters" aria-label="Filters">
      <div className="filter-row">
        <label className="field grow">
          <span>Search</span>
          <input type="search" placeholder="Call ID, name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="field">
          <span>Language</span>
          <select value={value.language} onChange={(e) => onChange({ language: e.target.value })}>
            <option value="">All</option>
            {LANGUAGES.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>From</span>
          <input
            type="date"
            value={value.from}
            max={value.to || undefined}
            onChange={(e) => onChange({ from: e.target.value })}
          />
        </label>
        <label className="field">
          <span>To</span>
          <input
            type="date"
            value={value.to}
            min={value.from || undefined}
            onChange={(e) => onChange({ to: e.target.value })}
          />
        </label>
        <button className="btn ghost" onClick={onReset} disabled={!active}>
          Reset
        </button>
      </div>

      <div className="chips" role="group" aria-label="Workflow">
        <span className="chips-label">Workflow</span>
        {WORKFLOWS.map((w) => (
          <button
            key={w}
            className={`chip ${value.workflow.includes(w) ? "on" : ""}`}
            aria-pressed={value.workflow.includes(w)}
            onClick={() => onChange({ workflow: toggle(value.workflow, w) })}
          >
            {w}
          </button>
        ))}
      </div>
      <div className="chips" role="group" aria-label="Outcome">
        <span className="chips-label">Outcome</span>
        {OUTCOMES.map((o) => (
          <button
            key={o}
            className={`chip ${value.outcome.includes(o) ? "on" : ""}`}
            aria-pressed={value.outcome.includes(o)}
            onClick={() => onChange({ outcome: toggle(value.outcome, o) })}
          >
            {o}
          </button>
        ))}
      </div>
    </section>
  );
}

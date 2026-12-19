"use client";

import { useState } from "react";
import { OUTCOME_CLASS, formatDay } from "@/lib/format";
import { OUTCOMES, type Stats } from "@/lib/types";

const W = 1120;
const H = 240;
const PAD = { top: 12, right: 8, bottom: 28, left: 32 };

/** Calls per day, stacked by outcome. Plain SVG, so no chart library is needed. */
export function OutcomeChart({ stats }: { stats: Stats | null }) {
  const [hover, setHover] = useState<number | null>(null);

  if (!stats)
    return (
      <div className="card chart">
        <div className="shimmer" style={{ height: H }} />
      </div>
    );
  if (stats.byDay.length === 0) return <div className="card chart empty">No calls match these filters.</div>;

  const totals = stats.byDay.map((d) => OUTCOMES.reduce((n, o) => n + d.counts[o], 0));
  const max = Math.max(...totals);
  const step = Math.max(5, Math.ceil(max / 4 / 5) * 5);
  const top = Math.ceil(max / step) * step;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / stats.byDay.length;
  const barW = Math.min(36, slot * 0.7);
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const hovered = hover === null ? null : stats.byDay[hover];

  return (
    <div className="card chart">
      <div className="chart-head">
        <h2>Calls per day by outcome</h2>
        <ul className="legend">
          {OUTCOMES.map((o) => (
            <li key={o}>
              <span className={`swatch ${OUTCOME_CLASS[o]}`} />
              {o}
            </li>
          ))}
        </ul>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Stacked bar chart of calls per day by outcome">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.left - 6} y={y(t) + 4} className="axis" textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        {stats.byDay.map((d, i) => {
          const x = PAD.left + i * slot + (slot - barW) / 2;
          let acc = 0;
          return (
            <g
              key={d.day}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              opacity={hover === null || hover === i ? 1 : 0.45}
            >
              <rect x={PAD.left + i * slot} y={PAD.top} width={slot} height={innerH} fill="transparent" />
              {OUTCOMES.map((o) => {
                const v = d.counts[o];
                if (!v) return null;
                const y0 = y(acc + v);
                const h = y(acc) - y0;
                acc += v;
                return (
                  <rect
                    key={o}
                    x={x}
                    y={y0}
                    width={barW}
                    height={Math.max(0, h - 1)}
                    rx={2}
                    className={OUTCOME_CLASS[o]}
                  />
                );
              })}
              {(stats.byDay.length <= 14 || i % 2 === 0) && (
                <text x={x + barW / 2} y={H - 8} className="axis" textAnchor="middle">
                  {formatDay(d.day)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="chart-tip" aria-live="polite">
        {hovered ? (
          <>
            <strong>{formatDay(hovered.day)}</strong>
            {OUTCOMES.map((o) => (
              <span key={o}>
                <span className={`swatch ${OUTCOME_CLASS[o]}`} />
                {o}: {hovered.counts[o]}
              </span>
            ))}
          </>
        ) : (
          <span className="muted">Hover a bar to see the day&rsquo;s breakdown.</span>
        )}
      </div>
    </div>
  );
}

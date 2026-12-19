import { formatCompactRupees, formatDuration } from "@/lib/format";
import type { Stats } from "@/lib/types";

export function KpiCards({ stats }: { stats: Stats | null }) {
  const items = stats
    ? [
        { label: "Calls", value: stats.total.toLocaleString("en-IN"), hint: "in the current filter" },
        { label: "Success rate", value: `${Math.round(stats.successRate * 100)}%`, hint: "resolved + promise to pay" },
        { label: "Avg handle time", value: formatDuration(stats.avgDurationSec), hint: "minutes:seconds" },
        {
          label: "Escalated to a human",
          value: stats.escalations.toLocaleString("en-IN"),
          hint: "needs an RM follow-up",
        },
        {
          label: "Amount promised",
          value: formatCompactRupees(stats.promisedAmount),
          hint: "collections, promise to pay",
        },
      ]
    : null;

  return (
    <section className="kpis" aria-label="Key numbers">
      {items
        ? items.map((k) => (
            <div className="card kpi" key={k.label}>
              <div className="kpi-label">{k.label}</div>
              <div className="kpi-value">{k.value}</div>
              <div className="kpi-hint">{k.hint}</div>
            </div>
          ))
        : Array.from({ length: 5 }, (_, i) => (
            <div className="card kpi" key={i} aria-busy="true">
              <div className="shimmer" style={{ width: "50%", height: 12 }} />
              <div className="shimmer" style={{ width: "70%", height: 28, marginTop: 10 }} />
              <div className="shimmer" style={{ width: "60%", height: 10, marginTop: 10 }} />
            </div>
          ))}
    </section>
  );
}

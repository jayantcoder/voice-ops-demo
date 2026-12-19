import type { Outcome } from "./types";

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatRupees(n: number): string {
  return `₹${n.toLocaleString("en-IN")}`;
}

export function formatCompactRupees(n: number): string {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return formatRupees(n);
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDay(day: string): string {
  return new Date(`${day}T00:00:00+05:30`).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
  });
}

/** One CSS class per outcome, shared by the chart, the legend and the table badges. */
export const OUTCOME_CLASS: Record<Outcome, string> = {
  Resolved: "o-resolved",
  "Promise to pay": "o-promise",
  "Callback scheduled": "o-callback",
  Escalated: "o-escalated",
  Failed: "o-failed",
};

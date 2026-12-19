import {
  LANGUAGES,
  OUTCOMES,
  WORKFLOWS,
  type Call,
  type CallQuery,
  type CallRow,
  type Outcome,
  type Page,
  type Role,
  type SortKey,
  type Stats,
} from "./types";

const SUCCESS: ReadonlySet<Outcome> = new Set(["Resolved", "Promise to pay"]);
const SORT_KEYS: readonly SortKey[] = ["startedAt", "durationSec", "amountDue"];
export const MAX_PAGE_SIZE = 100;

/** Calendar day of a call in India time, as YYYY-MM-DD. */
export function istDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function listParam<T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]): T[] | undefined {
  const raw = params.get(key);
  if (!raw) return undefined;
  const values = raw.split(",").filter((v): v is T => (allowed as readonly string[]).includes(v));
  return values.length ? values : undefined;
}

function dayParam(params: URLSearchParams, key: string): string | undefined {
  const v = params.get(key);
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined;
}

function intParam(params: URLSearchParams, key: string, fallback: number, min: number, max: number): number {
  const n = Number.parseInt(params.get(key) ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

/** Reads a query from URL search params, dropping anything invalid instead of failing. */
export function parseQuery(params: URLSearchParams): CallQuery {
  const sort = params.get("sort");
  return {
    q: params.get("q")?.trim() || undefined,
    workflows: listParam(params, "workflow", WORKFLOWS),
    outcomes: listParam(params, "outcome", OUTCOMES),
    languages: listParam(params, "language", LANGUAGES),
    from: dayParam(params, "from"),
    to: dayParam(params, "to"),
    sort: SORT_KEYS.includes(sort as SortKey) ? (sort as SortKey) : "startedAt",
    dir: params.get("dir") === "asc" ? "asc" : "desc",
    page: intParam(params, "page", 1, 1, 10_000),
    pageSize: intParam(params, "pageSize", 20, 1, MAX_PAGE_SIZE),
  };
}

export function parseRole(params: URLSearchParams): Role {
  return params.get("role") === "admin" ? "admin" : "agent";
}

export function filterCalls(calls: Call[], q: CallQuery): Call[] {
  const needle = q.q?.toLowerCase();
  return calls.filter((c) => {
    if (q.workflows && !q.workflows.includes(c.workflow)) return false;
    if (q.outcomes && !q.outcomes.includes(c.outcome)) return false;
    if (q.languages && !q.languages.includes(c.language)) return false;
    const day = istDay(c.startedAt);
    if (q.from && day < q.from) return false;
    if (q.to && day > q.to) return false;
    if (needle) {
      const hay = `${c.id} ${c.customerName} ${c.phone.replace(/\s/g, "")}`.toLowerCase();
      if (!hay.includes(needle.replace(/\s/g, ""))) return false;
    }
    return true;
  });
}

export function sortCalls(calls: Call[], key: SortKey = "startedAt", dir: "asc" | "desc" = "desc"): Call[] {
  const sign = dir === "asc" ? 1 : -1;
  return [...calls].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    // Calls without an amount always go last, whichever way the column is sorted.
    if (av === null && bv === null) return a.id.localeCompare(b.id);
    if (av === null) return 1;
    if (bv === null) return -1;
    const cmp = typeof av === "string" ? av.localeCompare(bv as string) : (av as number) - (bv as number);
    return cmp !== 0 ? cmp * sign : a.id.localeCompare(b.id);
  });
}

/** Field-level masking: agents never see a full phone number or surname. */
export function maskCall<T extends CallRow>(call: T, role: Role): T {
  if (role === "admin") return call;
  const digits = call.phone.replace(/\D/g, "");
  const [first, ...rest] = call.customerName.split(" ");
  return {
    ...call,
    phone: `+91 ${digits.slice(2, 4)}XXXXXX${digits.slice(-2)}`,
    customerName: rest.length ? `${first} ${rest.join(" ")[0]}.` : first,
  };
}

export function toRow({ transcript: _t, ...row }: Call): CallRow {
  return row;
}

export function paginate<T>(items: T[], page = 1, pageSize = 20): Page<T> {
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page: current, pageSize, pages };
}

export function listCalls(all: Call[], q: CallQuery, role: Role): Page<CallRow> {
  const sorted = sortCalls(filterCalls(all, q), q.sort, q.dir);
  const page = paginate(sorted, q.page, q.pageSize);
  return { ...page, items: page.items.map((c) => maskCall(toRow(c), role)) };
}

function emptyCounts(): Record<Outcome, number> {
  return Object.fromEntries(OUTCOMES.map((o) => [o, 0])) as Record<Outcome, number>;
}

export function computeStats(calls: Call[]): Stats {
  const byDay = new Map<string, Record<Outcome, number>>();
  const byWorkflow = new Map(WORKFLOWS.map((w) => [w, { workflow: w, total: 0, success: 0 }]));
  let success = 0;
  let duration = 0;
  let escalations = 0;
  let promisedAmount = 0;

  for (const c of calls) {
    const day = istDay(c.startedAt);
    const counts = byDay.get(day) ?? emptyCounts();
    counts[c.outcome] += 1;
    byDay.set(day, counts);

    const wf = byWorkflow.get(c.workflow)!;
    wf.total += 1;
    if (SUCCESS.has(c.outcome)) {
      success += 1;
      wf.success += 1;
    }
    if (c.outcome === "Escalated") escalations += 1;
    if (c.outcome === "Promise to pay" && c.amountDue) promisedAmount += c.amountDue;
    duration += c.durationSec;
  }

  return {
    total: calls.length,
    successRate: calls.length ? success / calls.length : 0,
    avgDurationSec: calls.length ? Math.round(duration / calls.length) : 0,
    escalations,
    promisedAmount,
    byDay: [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, counts]) => ({ day, counts })),
    byWorkflow: [...byWorkflow.values()].filter((w) => w.total > 0),
  };
}

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  // Quote when needed, and neutralise spreadsheet formulas (CSV injection).
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export const CSV_COLUMNS: (keyof CallRow)[] = [
  "id", "startedAt", "customerName", "phone", "workflow", "language", "outcome", "durationSec", "amountDue", "sentiment",
];

export function toCsv(rows: CallRow[]): string {
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of rows) {
    // Write phones without the leading "+", which spreadsheets would read as a formula.
    lines.push(CSV_COLUMNS.map((k) => csvCell(k === "phone" ? r.phone.replace(/^\+/, "") : r[k])).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

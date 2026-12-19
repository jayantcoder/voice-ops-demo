import { describe, expect, it } from "vitest";
import { buildCalls } from "./data";
import {
  computeStats,
  filterCalls,
  istDay,
  listCalls,
  maskCall,
  paginate,
  parseQuery,
  sortCalls,
  toCsv,
  toRow,
} from "./query";

const calls = buildCalls(240, new Date("2026-12-19T12:00:00Z"));

describe("data", () => {
  it("is deterministic for the same anchor", () => {
    const again = buildCalls(240, new Date("2026-12-19T12:00:00Z"));
    expect(again.map((c) => c.id)).toEqual(calls.map((c) => c.id));
    expect(again[0]).toEqual(calls[0]);
  });

  it("only gives amounts to collections calls", () => {
    for (const c of calls) expect(c.amountDue === null).toBe(c.workflow !== "Collections");
  });
});

describe("parseQuery", () => {
  it("drops unknown values and clamps numbers", () => {
    const q = parseQuery(
      new URLSearchParams("workflow=Collections,Nope&outcome=Bad&page=-3&pageSize=9999&sort=evil&from=2026-1-1"),
    );
    expect(q.workflows).toEqual(["Collections"]);
    expect(q.outcomes).toBeUndefined();
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(100);
    expect(q.sort).toBe("startedAt");
    expect(q.from).toBeUndefined();
  });
});

describe("filterCalls", () => {
  it("combines filters with AND", () => {
    const out = filterCalls(calls, { workflows: ["Collections"], outcomes: ["Promise to pay"] });
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((c) => c.workflow === "Collections" && c.outcome === "Promise to pay")).toBe(true);
  });

  it("filters by India-time day, inclusive", () => {
    const day = istDay(calls[0].startedAt);
    const out = filterCalls(calls, { from: day, to: day });
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((c) => istDay(c.startedAt) === day)).toBe(true);
  });

  it("searches id and phone, ignoring spaces", () => {
    const target = calls[5];
    expect(filterCalls(calls, { q: target.id.toLowerCase() }).map((c) => c.id)).toContain(target.id);
    expect(filterCalls(calls, { q: target.phone.replace(/\s/g, "").slice(-6) }).map((c) => c.id)).toContain(target.id);
  });
});

describe("sortCalls", () => {
  it("keeps calls without an amount last in both directions", () => {
    for (const dir of ["asc", "desc"] as const) {
      const sorted = sortCalls(calls, "amountDue", dir);
      const firstNull = sorted.findIndex((c) => c.amountDue === null);
      expect(sorted.slice(firstNull).every((c) => c.amountDue === null)).toBe(true);
    }
  });
});

describe("masking", () => {
  it("hides the phone and surname from agents but not admins", () => {
    const row = toRow(calls[0]);
    const agent = maskCall(row, "agent");
    expect(agent.phone).toMatch(/^\+91 \d{2}XXXXXX\d{2}$/);
    expect(agent.customerName).toMatch(/^\S+ \S\.$/);
    expect(maskCall(row, "admin")).toEqual(row);
  });

  it("never sends transcripts in list responses", () => {
    const page = listCalls(calls, { pageSize: 5 }, "agent");
    expect(page.items).toHaveLength(5);
    for (const item of page.items) expect("transcript" in item).toBe(false);
  });
});

describe("paginate", () => {
  it("clamps a page past the end to the last page", () => {
    const p = paginate([1, 2, 3, 4, 5], 9, 2);
    expect(p).toMatchObject({ page: 3, pages: 3, items: [5] });
  });
});

describe("stats", () => {
  it("counts every call once", () => {
    const s = computeStats(calls);
    const fromDays = s.byDay.reduce((n, d) => n + Object.values(d.counts).reduce((a, b) => a + b, 0), 0);
    expect(fromDays).toBe(calls.length);
    expect(s.byWorkflow.reduce((n, w) => n + w.total, 0)).toBe(calls.length);
    expect(s.successRate).toBeGreaterThan(0);
    expect(s.successRate).toBeLessThan(1);
  });
});

describe("toCsv", () => {
  it("quotes commas and neutralises formulas", () => {
    const row = { ...toRow(calls[0]), customerName: '=HYPERLINK("x"), Evil' };
    const csv = toCsv([row]);
    expect(csv).toContain(`"'=HYPERLINK(""x""), Evil"`);
    expect(csv.split("\r\n")[0]).toBe(
      "id,startedAt,customerName,phone,workflow,language,outcome,durationSec,amountDue,sentiment",
    );
  });
});

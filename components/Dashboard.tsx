"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CallsTable } from "./CallsTable";
import { Filters, type FilterState } from "./Filters";
import { KpiCards } from "./KpiCards";
import { OutcomeChart } from "./OutcomeChart";
import { RoleSwitch } from "./RoleSwitch";
import { TranscriptDrawer } from "./TranscriptDrawer";
import type { CallRow, Page, Role, SortKey, Stats } from "@/lib/types";

const FILTER_KEYS = ["q", "workflow", "outcome", "language", "from", "to"] as const;

/** Everything on screen lives in the URL, so a filtered view can be shared or reloaded. */
export function Dashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const filters: FilterState = {
    q: params.get("q") ?? "",
    workflow: params.get("workflow")?.split(",").filter(Boolean) ?? [],
    outcome: params.get("outcome")?.split(",").filter(Boolean) ?? [],
    language: params.get("language") ?? "",
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
  };
  const sort = (params.get("sort") as SortKey) || "startedAt";
  const dir = params.get("dir") === "asc" ? "asc" : "desc";
  const pageNo = Number(params.get("page") ?? "1") || 1;
  const openId = params.get("call");

  const update = useCallback(
    (changes: Record<string, string | string[] | number | null>, { resetPage = true } = {}) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(changes)) {
        const s = Array.isArray(v) ? v.join(",") : v === null ? "" : String(v);
        if (s) next.set(k, s);
        else next.delete(k);
      }
      if (resetPage) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  // The query the API sees: filters + sort + page, without UI-only keys.
  const apiQuery = useMemo(() => {
    const q = new URLSearchParams();
    for (const k of FILTER_KEYS) {
      const v = params.get(k);
      if (v) q.set(k, v);
    }
    return q;
  }, [params]);

  const [stats, setStats] = useState<Stats | null>(null);
  const [page, setPage] = useState<Page<CallRow> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  // The server decides the role from the session cookie; this only mirrors it for the UI.
  const [role, setRole] = useState<Role | null>(null);

  useEffect(() => {
    fetch("/api/session")
      .then((r) => (r.ok ? r.json() : { role: "agent" }))
      .then((d: { role: Role }) => setRole(d.role))
      .catch(() => setRole("agent"));
  }, []);

  useEffect(() => {
    if (role === null) return; // wait until we know the role, to avoid fetching twice
    const ctrl = new AbortController();
    const listQ = new URLSearchParams(apiQuery);
    listQ.set("sort", sort);
    listQ.set("dir", dir);
    listQ.set("page", String(pageNo));
    listQ.set("pageSize", "15");

    setLoading(true);
    setError(null);
    Promise.all([
      fetch(`/api/stats?${apiQuery}`, { signal: ctrl.signal }),
      fetch(`/api/calls?${listQ}`, { signal: ctrl.signal }),
    ])
      .then(async ([s, l]) => {
        if (!s.ok || !l.ok) throw new Error(`Couldn't load calls (${s.ok ? l.status : s.status}).`);
        setStats(await s.json());
        setPage(await l.json());
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [apiQuery, sort, dir, pageNo, role, reload]); // role: refetch masked or unmasked data

  const onFilters = useCallback((next: Partial<FilterState>) => update(next), [update]);
  const onReset = useCallback(() => update(Object.fromEntries(FILTER_KEYS.map((k) => [k, null]))), [update]);
  const onSort = (k: SortKey) => update({ sort: k, dir: sort === k && dir === "desc" ? "asc" : "desc" });
  const closeDrawer = useCallback(() => update({ call: null }, { resetPage: false }), [update]);

  const exportHref = `/api/export?${new URLSearchParams([...apiQuery, ["sort", sort], ["dir", dir]])}`;

  return (
    <main className="wrap">
      <header className="top">
        <div>
          <p className="eyebrow">Demo · mock data</p>
          <h1>Voice agent call log</h1>
          <p className="muted">
            What an AI voice agent did on each call: outcome, transcript and follow-ups, for an ops team at a lender or
            insurer.
          </p>
        </div>
        <div className="top-actions">
          <RoleSwitch role={role} onChange={setRole} />
          <a className="btn primary" href={exportHref} download>
            Export CSV
          </a>
        </div>
      </header>

      <p className="note">
        {role === "admin"
          ? "Admin view: full customer details. Signed in with the demo passcode for 8 hours."
          : "Agent view masks phone numbers and surnames on the server, so the API, the drawer and the CSV export never contain them."}
      </p>

      <Filters value={filters} onChange={onFilters} onReset={onReset} />

      {error ? (
        <div className="card error-card">
          <p>{error}</p>
          <button className="btn" onClick={() => setReload((n) => n + 1)}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <KpiCards stats={stats} />
          <OutcomeChart stats={stats} />
          <CallsTable
            page={page}
            loading={loading}
            sort={sort}
            dir={dir}
            onSort={onSort}
            onPage={(p) => update({ page: p }, { resetPage: false })}
            onOpen={(id) => update({ call: id }, { resetPage: false })}
            selectedId={openId}
          />
        </>
      )}

      {openId && role && <TranscriptDrawer id={openId} role={role} onClose={closeDrawer} />}

      <footer className="foot muted small">
        Built by Jayant Tyagi with Next.js, TypeScript and Node API routes. All names, numbers and calls are generated.
      </footer>
    </main>
  );
}

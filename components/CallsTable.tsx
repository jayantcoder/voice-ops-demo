"use client";

import { OUTCOME_CLASS, formatDateTime, formatDuration, formatRupees } from "@/lib/format";
import type { CallRow, Page, SortKey } from "@/lib/types";

type Props = {
  page: Page<CallRow> | null;
  loading: boolean;
  sort: SortKey;
  dir: "asc" | "desc";
  onSort: (key: SortKey) => void;
  onPage: (page: number) => void;
  onOpen: (id: string) => void;
  selectedId: string | null;
};

function SortHeader({
  label,
  k,
  sort,
  dir,
  onSort,
  align,
}: {
  label: string;
  k: SortKey;
  sort: SortKey;
  dir: "asc" | "desc";
  onSort: (k: SortKey) => void;
  align?: "right";
}) {
  const active = sort === k;
  return (
    <th aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"} style={{ textAlign: align }}>
      <button className="th-btn" onClick={() => onSort(k)}>
        {label} <span className="sort-arrow">{active ? (dir === "asc" ? "▲" : "▼") : "↕"}</span>
      </button>
    </th>
  );
}

export function CallsTable({ page, loading, sort, dir, onSort, onPage, onOpen, selectedId }: Props) {
  return (
    <section className="card table-card" aria-busy={loading}>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Call</th>
              <SortHeader label="Started" k="startedAt" sort={sort} dir={dir} onSort={onSort} />
              <th>Customer</th>
              <th>Workflow</th>
              <th>Language</th>
              <th>Outcome</th>
              <SortHeader label="Duration" k="durationSec" sort={sort} dir={dir} onSort={onSort} align="right" />
              <SortHeader label="Amount due" k="amountDue" sort={sort} dir={dir} onSort={onSort} align="right" />
            </tr>
          </thead>
          <tbody>
            {!page ? (
              Array.from({ length: 8 }, (_, i) => (
                <tr key={i}>
                  {Array.from({ length: 8 }, (_, j) => (
                    <td key={j}>
                      <div className="shimmer" style={{ height: 14 }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : page.items.length === 0 ? (
              <tr>
                <td colSpan={8} className="empty">
                  No calls match these filters. Try clearing one.
                </td>
              </tr>
            ) : (
              page.items.map((c) => (
                <tr
                  key={c.id}
                  className={`row ${selectedId === c.id ? "selected" : ""}`}
                  tabIndex={0}
                  onClick={() => onOpen(c.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onOpen(c.id);
                    }
                  }}
                >
                  <td className="mono">{c.id}</td>
                  <td>{formatDateTime(c.startedAt)}</td>
                  <td>
                    <div>{c.customerName}</div>
                    <div className="muted mono small">{c.phone}</div>
                  </td>
                  <td>{c.workflow}</td>
                  <td>{c.language}</td>
                  <td>
                    <span className={`badge ${OUTCOME_CLASS[c.outcome]}`}>{c.outcome}</span>
                  </td>
                  <td className="num">{formatDuration(c.durationSec)}</td>
                  <td className="num">
                    {c.amountDue === null ? <span className="muted">—</span> : formatRupees(c.amountDue)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {page && page.total > 0 && (
        <footer className="pager">
          <span className="muted">
            {(page.page - 1) * page.pageSize + 1}–{Math.min(page.page * page.pageSize, page.total)} of {page.total}
          </span>
          <div className="pager-btns">
            <button className="btn ghost" onClick={() => onPage(page.page - 1)} disabled={page.page <= 1 || loading}>
              Previous
            </button>
            <span className="muted">
              Page {page.page} of {page.pages}
            </span>
            <button
              className="btn ghost"
              onClick={() => onPage(page.page + 1)}
              disabled={page.page >= page.pages || loading}
            >
              Next
            </button>
          </div>
        </footer>
      )}
    </section>
  );
}

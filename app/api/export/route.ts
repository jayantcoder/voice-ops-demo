import type { NextRequest } from "next/server";
import { getCalls } from "@/lib/data";
import { filterCalls, maskCall, parseQuery, sortCalls, toCsv, toRow } from "@/lib/query";
import { roleFrom } from "@/lib/session";

const MAX_ROWS = 5000;

export function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const q = parseQuery(params);
  const role = roleFrom(req);
  const rows = sortCalls(filterCalls(getCalls(), q), q.sort, q.dir)
    .slice(0, MAX_ROWS)
    .map((c) => maskCall(toRow(c), role));

  const day = new Date().toISOString().slice(0, 10);
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="calls-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

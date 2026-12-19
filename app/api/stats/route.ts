import { NextResponse, type NextRequest } from "next/server";
import { getCalls } from "@/lib/data";
import { computeStats, filterCalls, parseQuery } from "@/lib/query";

export function GET(req: NextRequest) {
  const stats = computeStats(filterCalls(getCalls(), parseQuery(req.nextUrl.searchParams)));
  return NextResponse.json(stats, { headers: { "Cache-Control": "no-store" } });
}

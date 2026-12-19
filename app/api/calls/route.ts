import { NextResponse, type NextRequest } from "next/server";
import { getCalls } from "@/lib/data";
import { listCalls, parseQuery, parseRole } from "@/lib/query";

export function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const page = listCalls(getCalls(), parseQuery(params), parseRole(params));
  return NextResponse.json(page, { headers: { "Cache-Control": "no-store" } });
}

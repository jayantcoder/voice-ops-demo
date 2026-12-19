import { NextResponse, type NextRequest } from "next/server";
import { getCalls } from "@/lib/data";
import { listCalls, parseQuery } from "@/lib/query";
import { roleFrom } from "@/lib/session";

export function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const page = listCalls(getCalls(), parseQuery(params), roleFrom(req));
  return NextResponse.json(page, { headers: { "Cache-Control": "no-store" } });
}

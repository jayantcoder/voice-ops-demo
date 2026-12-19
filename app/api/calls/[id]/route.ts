import { NextResponse, type NextRequest } from "next/server";
import { getCalls } from "@/lib/data";
import { maskCall, parseRole } from "@/lib/query";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const call = getCalls().find((c) => c.id === id);
  if (!call) return NextResponse.json({ error: "Call not found" }, { status: 404 });

  const role = parseRole(req.nextUrl.searchParams);
  const masked = maskCall(call, role);
  // The transcript says the customer's full first name only, so it needs no masking.
  return NextResponse.json(masked, { headers: { "Cache-Control": "no-store" } });
}

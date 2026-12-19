import { NextResponse, type NextRequest } from "next/server";
import { getCalls } from "@/lib/data";
import { maskCall } from "@/lib/query";
import { roleFrom } from "@/lib/session";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const call = getCalls().find((c) => c.id === id);
  if (!call) return NextResponse.json({ error: "Call not found" }, { status: 404 });

  const masked = maskCall(call, roleFrom(req));
  // The transcript says the customer's full first name only, so it needs no masking.
  return NextResponse.json(masked, { headers: { "Cache-Control": "no-store" } });
}

import { NextResponse } from "next/server";
import { getByToken } from "@/lib/guidelines";
import { isValidToken } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Returns status only - never guideline content.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isValidToken(token)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const row = await getByToken(token);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ status: row.status, error: row.status === "failed" ? row.error : null });
}

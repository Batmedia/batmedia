import { NextResponse } from "next/server";
import { loadRow } from "@/lib/access";
import { readLogo, saveResult } from "@/lib/guidelines";
import { regenerateSection, GenerationError } from "@/lib/claude";
import { enrich } from "@/lib/enrich";
import { SECTIONS, type Guideline, type SectionKey } from "@/lib/schema";
import { getTier, tierIncludes } from "@/lib/tiers";

export const runtime = "nodejs";
export const maxDuration = 300;

const inFlight = new Set<string>();

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = (await req.json().catch(() => ({}))) as { section?: string; feedback?: string };
  const row = await loadRow(token);
  if (!row || row.status !== "paid" || !row.result) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const tier = getTier(row.tier);
  const key = SECTIONS.find((s) => s.key === body.section)?.key as SectionKey | undefined;
  if (!tier || !key || !tierIncludes(tier, key)) return NextResponse.json({ error: "Section not available" }, { status: 400 });
  if (row.regenUsed >= tier.regenerations) return NextResponse.json({ error: "You've used your free regenerations" }, { status: 403 });
  if (inFlight.has(row.id)) return NextResponse.json({ error: "A regeneration is already running" }, { status: 409 });

  inFlight.add(row.id);
  try {
    const fresh = await regenerateSection(row.inputs, await readLogo(row), row.result as unknown as Guideline, key, String(body.feedback ?? ""));
    // Re-run enrichment so colour maths stays computed in code.
    const merged = enrich({ ...(row.result as unknown as Guideline), [key]: fresh });
    await saveResult(row.id, merged, row.regenUsed + 1);
    return NextResponse.json({ ok: true, remaining: tier.regenerations - row.regenUsed - 1 });
  } catch (e) {
    console.error("[regen] failed", row.id, e);
    return NextResponse.json({ error: e instanceof GenerationError ? e.message : "Regeneration failed, please try again" }, { status: 500 });
  } finally {
    inFlight.delete(row.id);
  }
}

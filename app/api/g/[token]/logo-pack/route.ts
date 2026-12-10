import JSZip from "jszip";
import { loadRow, visibleGuideline } from "@/lib/access";
import { getLogoPng } from "@/lib/guidelines";
import { logoPack } from "@/lib/pdf";

export const runtime = "nodejs";

// Logo versions (full colour, black, white, brand dark) as a ZIP - Brand Kit and Studio only.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = await loadRow(token);
  if (!row || row.status !== "paid") return new Response("Not found", { status: 404 });
  const v = visibleGuideline(row);
  if (!v?.tier?.pdf) return new Response("The logo pack is included with Brand Kit and Studio", { status: 403 });
  const png = await getLogoPng(row);
  if (!png) return new Response("No logo was uploaded for this guideline", { status: 404 });
  const dark = [...(row.result?.colour.primary ?? []), ...(row.result?.colour.neutrals ?? [])].map((c) => c.hex).sort()[0] ?? "#111111";
  const zip = new JSZip();
  for (const [name, buf] of Object.entries(await logoPack(png, dark))) zip.file(name, buf);
  const out = await zip.generateAsync({ type: "arraybuffer" });
  const name = row.inputs.brandName.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand";
  return new Response(out, { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${name}-logo-pack.zip"`, "Cache-Control": "private, no-store" } });
}

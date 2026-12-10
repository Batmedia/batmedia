import { loadRow, visibleGuideline } from "@/lib/access";
import { getLogoPng } from "@/lib/guidelines";
import { renderGuidelinePdf } from "@/lib/pdf";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = await loadRow(token);
  if (!row || row.status !== "paid") return new Response("Not found", { status: 404 });
  const v = visibleGuideline(row);
  if (!v || !v.tier?.pdf) return new Response("PDF is included with Brand Kit and Studio", { status: 403 });

  const logo = await getLogoPng(row);
  const pdf = await renderGuidelinePdf(v.data as Parameters<typeof renderGuidelinePdf>[0], v.unlocked, logo);
  const name = row.inputs.brandName.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand";
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}-brand-guideline.pdf"`, "Cache-Control": "private, no-store" },
  });
}

import { loadRow } from "@/lib/access";
import { getLogoPng } from "@/lib/guidelines";

export const runtime = "nodejs";

// Serves the normalised PNG (never the original upload) to whoever holds the private token.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = await loadRow(token);
  const png = row ? await getLogoPng(row) : null;
  if (!png) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" } });
}

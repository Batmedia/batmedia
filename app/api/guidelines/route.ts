import { NextResponse, after } from "next/server";
import sharp from "sharp";
import { IntakeSchema } from "@/lib/schema";
import { clientIp, hashValue, newId, newToken } from "@/lib/security";
import { countFreePreviews, createGuideline, runGeneration } from "@/lib/guidelines";

export const runtime = "nodejs";
const MAX_LOGO_BYTES = 5 * 1024 * 1024;

async function logoToPng(file: File): Promise<Buffer> {
  if (file.size > MAX_LOGO_BYTES) throw new Error("Logo must be under 5 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const head = buf.subarray(0, 1024).toString("utf8").toLowerCase();
  const isSvg = !isPng && (head.includes("<svg") || head.startsWith("<?xml"));
  if (!isPng && !isSvg) throw new Error("Logo must be a PNG or SVG file");
  // Claude accepts PNG, not SVG - rasterise and normalise every logo to PNG. The original file is never stored or served.
  return sharp(buf, isSvg ? { density: 300 } : {})
    .resize(1200, 1200, { fit: "inside", withoutEnlargement: !isSvg })
    .png()
    .toBuffer();
}

export async function POST(req: Request) {
  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: "Invalid form" }, { status: 400 }); }

  let answers: unknown;
  try { answers = JSON.parse(String(form.get("answers") ?? "")); } catch { return NextResponse.json({ error: "Invalid answers" }, { status: 400 }); }
  const parsed = IntakeSchema.safeParse(answers);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid answers" }, { status: 400 });
  const intake = parsed.data;

  const emailHash = hashValue(intake.email);
  const ipHash = hashValue(clientIp(req.headers));
  const limit = Number(process.env.FREE_PREVIEW_LIMIT || 2);
  if ((await countFreePreviews(emailHash, ipHash)) >= limit) {
    return NextResponse.json({ error: `You've used your ${limit} free previews. Unlock one of your existing previews, or contact us on WhatsApp.` }, { status: 429 });
  }

  let logoPng: Buffer | null = null;
  const logo = form.get("logo");
  if (logo instanceof File && logo.size > 0) {
    try { logoPng = await logoToPng(logo); }
    catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Could not read logo" }, { status: 400 }); }
  }

  const id = newId(), token = newToken();
  await createGuideline({ id, token, intake, emailHash, ipHash, logoPng });
  after(() => runGeneration(id)); // 30-60s+; the preview page polls for status
  return NextResponse.json({ token });
}

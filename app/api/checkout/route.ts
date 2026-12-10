import { NextResponse } from "next/server";
import { getByToken } from "@/lib/guidelines";
import { isValidToken } from "@/lib/security";
import { appUrl, stripe } from "@/lib/stripe";
import { getTier } from "@/lib/tiers";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { token?: string; tier?: string };
  const tier = getTier(body.tier);
  if (!body.token || !isValidToken(body.token) || !tier) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const row = await getByToken(body.token);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (row.status === "paid") return NextResponse.json({ url: `${appUrl()}/g/${row.token}` });
  if (row.status !== "unpaid") return NextResponse.json({ error: "Your guideline isn't ready yet" }, { status: 409 });

  const price = process.env[tier.priceEnv];
  if (!price) return NextResponse.json({ error: "Payments are not configured yet" }, { status: 500 });

  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    line_items: [{ price, quantity: 1 }],
    customer_email: row.email,
    client_reference_id: row.id,
    metadata: { guidelineId: row.id, tier: tier.id },
    payment_intent_data: { metadata: { guidelineId: row.id, tier: tier.id } },
    success_url: `${appUrl()}/g/${row.token}?checkout=success`,
    cancel_url: `${appUrl()}/preview/${row.token}`,
  });
  return NextResponse.json({ url: session.url });
}

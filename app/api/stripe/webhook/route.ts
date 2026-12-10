import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { getById, logStripeEvent, markPaid } from "@/lib/guidelines";
import { getTier, TIERS } from "@/lib/tiers";
import { sendGuidelineEmail } from "@/lib/email";

export const runtime = "nodejs";

/** The ONLY place a guideline becomes "paid". Signature-verified; idempotent. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = req.headers.get("stripe-signature");
  if (!secret || !sig) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), sig, secret);
  } catch (e) {
    console.error("[stripe] bad signature", e);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status !== "paid") return NextResponse.json({ received: true }); // async methods settle later

    const guidelineId = session.metadata?.guidelineId;
    const tier = getTier(session.metadata?.tier);
    if (!guidelineId || !tier) return NextResponse.json({ received: true });

    // Cross-check the amount paid against the tier, so a tampered session can't unlock a bigger tier.
    const expected = tier.priceAed * 100;
    if (session.currency?.toLowerCase() !== "aed" || session.amount_total !== expected) {
      console.error("[stripe] amount mismatch", session.id, session.amount_total, session.currency, tier.id);
      return NextResponse.json({ received: true });
    }

    // markPaid only flips unpaid -> paid, so Stripe retries are safe and the email goes out once.
    const firstTime = await markPaid(guidelineId, tier.id, session.id);
    await logStripeEvent(event.id); // audit log of handled events
    if (firstTime) {
      const row = await getById(guidelineId);
      if (row) {
        try { await sendGuidelineEmail(row.email, row.inputs.brandName, row.token, TIERS.find((t) => t.id === tier.id)!.name); }
        catch (e) { console.error("[email] failed", e); }
      }
    }
  }
  return NextResponse.json({ received: true });
}

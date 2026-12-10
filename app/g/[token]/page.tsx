import { notFound, redirect } from "next/navigation";
import { loadRow, visibleGuideline } from "@/lib/access";
import { googleFontsHref } from "@/lib/enrich";
import { SECTIONS } from "@/lib/schema";
import { TIERS } from "@/lib/tiers";
import { Cover, Section, Toc } from "@/components/Sections";
import Regenerate from "@/components/Regenerate";
import AutoRefresh from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";
export const metadata = { title: "Brand guideline — Bat Media", robots: { index: false } };

export default async function GuidelinePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ checkout?: string }> }) {
  const { token } = await params;
  const { checkout } = await searchParams;
  const row = await loadRow(token);
  if (!row) notFound();

  if (row.status !== "paid") {
    // Back from Stripe before the webhook landed: wait for it, never trust the redirect.
    if (checkout === "success" && row.status === "unpaid") return (
      <main className="k-main"><div className="gen"><div>
        <img className="gen__bat" src="/assets/bat.png" alt="" />
        <p className="gen__msg">Confirming your payment…</p>
        <p className="gen__time" style={{ marginTop: 16 }}>This usually takes a few seconds.</p>
        <AutoRefresh every={3000} />
      </div></div></main>
    );
    redirect(`/preview/${token}`);
  }

  const v = visibleGuideline(row)!;
  const tier = v.tier!;
  const remaining = Math.max(0, tier.regenerations - row.regenUsed);
  const fonts = v.data.typography ? googleFontsHref([v.data.typography.heading.family, v.data.typography.body.family]) : null;
  const upgrade = TIERS.find((t) => t.id === "pro")!;

  return (
    <main className="k-main">
      {fonts && <link rel="stylesheet" href={fonts} />}
      <div className="paybar" style={{ marginTop: 0, marginBottom: 32 }}>
        <span className="mute">Unlocked: <b style={{ color: "var(--fg)", fontWeight: 500 }}>{tier.name}</b> · {remaining} regeneration{remaining === 1 ? "" : "s"} left · keep this link private</span>
        {tier.pdf ? <span style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{row.hasLogo && <a className="btn" href={`/api/g/${token}/logo-pack`}>Logo pack (.zip)</a>}<a className="btn btn--solid" href={`/api/g/${token}/pdf`}>Download brand guideline PDF</a></span> : <span className="mute" style={{ fontSize: 13 }}>PDF download is included with {upgrade.name}</span>}
      </div>
      <Cover g={v.data} logoUrl={row.hasLogo ? `/api/g/${token}/logo` : null} />
      <Toc unlocked={v.unlocked} />
      {SECTIONS.filter((s) => v.unlocked.includes(s.key)).map((s) => (
        <Section key={s.key} k={s.key} g={v.data} n={SECTIONS.indexOf(s) + 1} actions={<Regenerate token={token} section={s.key} remaining={remaining} />} />
      ))}
      {tier.id === "starter" && (
        <div className="paybar"><span className="mute">Want tone of voice, logo rules, templates and the PDF? Those are part of {upgrade.name}.</span><a className="btn" href="/#contact">Talk to us about upgrading</a></div>
      )}
    </main>
  );
}

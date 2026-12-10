"use client";
import { useState } from "react";
import { TIERS, type TierId } from "@/lib/tiers";

export default function Pricing({ token }: { token: string }) {
  const [sel, setSel] = useState<TierId>("pro"); // middle tier pre-selected
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const tier = TIERS.find((t) => t.id === sel)!;

  async function checkout(id: TierId) {
    setSel(id); setBusy(true); setErr("");
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, tier: id }) });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Could not start checkout");
      window.location.href = data.url;
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not start checkout"); setBusy(false); }
  }

  return (
    <section className="pricing" id="unlock">
      <p className="eyebrow">Unlock the full guideline</p>
      <h2 className="k-h2">Pick your kit.</h2>
      <div className="tiers" role="radiogroup" aria-label="Brand kit level">
        {TIERS.map((t) => (
          <div key={t.id} role="radio" aria-checked={sel === t.id} tabIndex={0}
            className={`tier${t.highlight ? " tier--pop" : ""}${sel === t.id ? " on" : ""}`}
            onClick={() => setSel(t.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(t.id); } }}>
            {t.highlight && <span className="tier__badge">Most popular · best value</span>}
            <span className="tier__name">{t.name}</span>
            <span className="mute" style={{ fontSize: 14 }}>{t.tagline}</span>
            <span className="tier__price"><small>AED</small>{t.priceAed.toLocaleString()}</span>
            <span className="mute" style={{ fontSize: 13 }}>One-time payment</span>
            <ul>{t.features.map((f) => <li key={f.text} className={f.included ? "" : "tier__x"}><span>{f.included ? "✓" : "–"}</span>{f.text}</li>)}</ul>
            <button className={`btn tier__cta${t.highlight ? "" : ""}`} disabled={busy} onClick={(e) => { e.stopPropagation(); checkout(t.id); }}>
              {busy && sel === t.id ? "Opening checkout…" : `Unlock ${t.name}`}
            </button>
          </div>
        ))}
      </div>
      <div className="paybar">
        <span className="mute">Selected: <b style={{ color: "var(--fg)", fontWeight: 500 }}>{tier.name} — AED {tier.priceAed}</b> · secure checkout by Stripe</span>
        <button className="btn btn--solid" disabled={busy} onClick={() => checkout(sel)}>{busy ? "Opening checkout…" : "Unlock full brand guideline"}</button>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
}

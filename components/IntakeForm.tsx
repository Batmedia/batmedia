"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const WORDS = ["Bold", "Premium", "Friendly", "Minimal", "Playful", "Trustworthy", "Innovative", "Warm", "Luxurious", "Rebellious", "Calm", "Energetic", "Expert", "Honest", "Elegant", "Down-to-earth"];
const STEPS = ["The basics", "Your audience", "Personality", "Your market", "Look & logo", "Where to send it"];

type Answers = { brandName: string; industry: string; offering: string; audience: string; personality: string[]; competitors: string; admiredBrands: string; preferredColours: string; email: string };
const empty: Answers = { brandName: "", industry: "", offering: "", audience: "", personality: [], competitors: "", admiredBrands: "", preferredColours: "", email: "" };

export default function IntakeForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>(empty);
  const [custom, setCustom] = useState("");
  const [logo, setLogo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Answers) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setA({ ...a, [k]: e.target.value });

  const valid = [
    a.brandName.trim() && a.industry.trim() && a.offering.trim().length >= 10,
    a.audience.trim().length >= 10,
    a.personality.length >= 3 && a.personality.length <= 5,
    true,
    true,
    /^\S+@\S+\.\S+$/.test(a.email),
  ][step];

  function toggle(w: string) {
    const has = a.personality.includes(w);
    if (!has && a.personality.length >= 5) return;
    setA({ ...a, personality: has ? a.personality.filter((x) => x !== w) : [...a.personality, w] });
  }
  function addCustom() {
    const w = custom.trim().slice(0, 30);
    if (w && !a.personality.includes(w) && a.personality.length < 5) setA({ ...a, personality: [...a.personality, w] });
    setCustom("");
  }
  function pickLogo(f: File | undefined) {
    setErr("");
    if (!f) return;
    if (!/\.(png|svg)$/i.test(f.name)) { setErr("Logo must be a PNG or SVG file"); return; }
    if (f.size > 5 * 1024 * 1024) { setErr("Logo must be under 5 MB"); return; }
    setLogo(f); setPreview(URL.createObjectURL(f));
  }

  async function submit() {
    setBusy(true); setErr("");
    const fd = new FormData();
    fd.append("answers", JSON.stringify(a));
    if (logo) fd.append("logo", logo);
    try {
      const res = await fetch("/api/guidelines", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      router.push(`/preview/${data.token}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong"); setBusy(false);
    }
  }

  const next = () => (step < STEPS.length - 1 ? setStep(step + 1) : submit());

  return (
    <div className="intake">
      <aside className="intake__side">
        <p className="eyebrow">Brand Kit generator</p>
        <h1 className="k-h1">Your brand,<br /><em>written down.</em></h1>
        <p className="k-lead">Answer six quick questions. In about two minutes you get a practical brand guideline: voice, colours, type, logo rules and real examples. Preview it free.</p>
        <div className="steps">{STEPS.map((_, i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
        <p className="steps__label">Step {step + 1} of {STEPS.length} — {STEPS[step]}</p>
      </aside>

      <form className="form-card" key={step} onSubmit={(e) => { e.preventDefault(); if (valid && !busy) next(); }}>
        {step === 0 && <>
          <h2>The basics</h2><p className="hint">What are we building a brand guideline for?</p>
          <label className="field"><span>Brand name</span><input value={a.brandName} onChange={set("brandName")} maxLength={80} autoFocus placeholder="e.g. Yaqoot Fruits" /></label>
          <label className="field"><span>Industry</span><input value={a.industry} onChange={set("industry")} maxLength={120} placeholder="e.g. Premium fresh produce" /></label>
          <label className="field"><span>What does the business sell, and what makes it different?</span><textarea rows={4} value={a.offering} onChange={set("offering")} maxLength={1200} placeholder="Products or services, price point, what you do better than others" /></label>
        </>}
        {step === 1 && <>
          <h2>Your audience</h2><p className="hint">Who buys from you? Be as specific as you can.</p>
          <label className="field"><span>Target audience</span><textarea rows={6} value={a.audience} onChange={set("audience")} maxLength={1200} autoFocus placeholder="Age, location, job, what they care about, why they choose you" /></label>
        </>}
        {step === 2 && <>
          <h2>Personality</h2><p className="hint">Pick 3 to 5 words that describe how your brand should feel. ({a.personality.length}/5)</p>
          <div className="chips">
            {[...new Set([...WORDS, ...a.personality])].map((w) => <button type="button" key={w} className={`chip${a.personality.includes(w) ? " on" : ""}`} onClick={() => toggle(w)}>{w}</button>)}
          </div>
          <div className="form-nav" style={{ marginTop: 20 }}>
            <label className="field" style={{ flex: 1, margin: 0 }}><input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Add your own word" maxLength={30} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }} /></label>
            <button type="button" className="btn" onClick={addCustom}>Add</button>
          </div>
        </>}
        {step === 3 && <>
          <h2>Your market</h2><p className="hint">Optional, but it makes the result much sharper.</p>
          <label className="field"><span>Main competitors</span><textarea rows={3} value={a.competitors} onChange={set("competitors")} maxLength={600} autoFocus placeholder="Names or websites" /></label>
          <label className="field"><span>Brands you admire (any industry)</span><textarea rows={3} value={a.admiredBrands} onChange={set("admiredBrands")} maxLength={600} placeholder="e.g. Aesop, Apple, Emirates — and why" /></label>
        </>}
        {step === 4 && <>
          <h2>Look &amp; logo</h2><p className="hint">Both optional. Upload your logo and the colour and logo rules are based on it.</p>
          <label className="field"><span>Preferred colours</span><input value={a.preferredColours} onChange={set("preferredColours")} maxLength={300} placeholder="e.g. deep green and gold, no red" /></label>
          <label className="drop">
            {preview ? <img src={preview} alt="Logo preview" /> : <span style={{ fontSize: 28 }}>↑</span>}
            <div><div>{logo ? logo.name : "Upload logo"}</div><div className="mute" style={{ fontSize: 13 }}>PNG or SVG, up to 5 MB</div></div>
            <input type="file" accept=".png,.svg,image/png,image/svg+xml" onChange={(e) => pickLogo(e.target.files?.[0])} />
          </label>
          {logo && <button type="button" className="btn" style={{ marginTop: 12 }} onClick={() => { setLogo(null); setPreview(null); }}>Remove logo</button>}
        </>}
        {step === 5 && <>
          <h2>Where should we send it?</h2><p className="hint">Your private link is emailed here once you unlock the full guideline.</p>
          <label className="field"><span>Email</span><input type="email" value={a.email} onChange={set("email")} maxLength={200} autoFocus placeholder="you@company.com" /></label>
          <p className="mute" style={{ fontSize: 13 }}>Free preview: cover, contents and the first section in full.</p>
        </>}

        {err && <p className="err" role="alert">{err}</p>}
        <div className="form-nav">
          <button type="button" className="btn" onClick={() => setStep(step - 1)} disabled={step === 0 || busy}>Back</button>
          <button type="submit" className="btn btn--solid" disabled={!valid || busy}>
            {busy ? "Starting…" : step === STEPS.length - 1 ? "Generate my free preview" : "Continue"}
          </button>
        </div>
      </form>
    </div>
  );
}

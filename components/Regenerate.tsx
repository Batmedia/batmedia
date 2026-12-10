"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Regenerate({ token, section, remaining }: { token: string; section: string; remaining: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (remaining <= 0) return null;

  async function go() {
    setBusy(true); setErr("");
    try {
      const res = await fetch(`/api/g/${token}/regenerate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ section, feedback }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setOpen(false); router.refresh();
    } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); }
    setBusy(false);
  }

  if (!open) return <button className="btn" onClick={() => setOpen(true)}>↻ Regenerate ({remaining} left)</button>;
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", maxWidth: 520 }}>
      <input className="field" style={{ flex: 1, minWidth: 220, background: "#070707", border: "1px solid var(--line)", borderRadius: 12, padding: "12px 14px", color: "var(--fg)", font: "inherit" }}
        placeholder="What should change? (optional)" value={feedback} onChange={(e) => setFeedback(e.target.value)} maxLength={500} disabled={busy} />
      <button className="btn btn--solid" onClick={go} disabled={busy}>{busy ? "Rewriting… (up to a minute)" : "Regenerate"}</button>
      <button className="btn" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
      {err && <p className="err" style={{ width: "100%" }}>{err}</p>}
    </div>
  );
}

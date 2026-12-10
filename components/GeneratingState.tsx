"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const MESSAGES = [
  "Reading your answers", "Finding your positioning", "Sketching your audience", "Tuning your tone of voice",
  "Writing taglines", "Studying your logo", "Mixing your colour palette", "Checking contrast", "Pairing your fonts",
  "Designing real-world examples", "Putting it all together",
];
const EXPECTED = 120; // seconds - progress bar eases toward this

export default function GeneratingState({ token }: { token: string }) {
  const router = useRouter();
  const [t, setT] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const clock = setInterval(() => setT((x) => x + 1), 1000);
    let stop = false;
    const poll = async () => {
      if (stop) return;
      try {
        const res = await fetch(`/api/guidelines/${token}/status`, { cache: "no-store" });
        const data = await res.json();
        if (data.status === "failed") { setError(data.error || "Generation failed"); return; }
        if (data.status !== "generating") { router.refresh(); return; }
      } catch { /* network blip - keep polling */ }
      setTimeout(poll, 3000);
    };
    const first = setTimeout(poll, 3000);
    return () => { stop = true; clearInterval(clock); clearTimeout(first); };
  }, [token, router]);

  if (error) return (
    <div className="gen"><div><h1 className="k-h2">That didn't work.</h1><p className="k-lead" style={{ margin: "16px auto" }}>{error}</p><a className="btn btn--solid" href="/brand-kit">Try again</a></div></div>
  );

  const pct = Math.min(95, (1 - Math.exp(-t / (EXPECTED / 2.2))) * 100);
  return (
    <div className="gen" aria-live="polite">
      <div>
        <img className="gen__bat" src="/assets/bat.png" alt="" />
        <p className="gen__msg">{MESSAGES[Math.min(MESSAGES.length - 1, Math.floor(t / 11))]}…</p>
        <div className="gen__bar"><i style={{ width: `${pct}%` }} /></div>
        <p className="gen__time">{t}s · usually 1–2 minutes. You can keep this tab open.</p>
      </div>
    </div>
  );
}

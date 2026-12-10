import { notFound, redirect } from "next/navigation";
import { loadRow, visibleGuideline } from "@/lib/access";
import { SECTIONS } from "@/lib/schema";
import { Cover, LockedSection, Section, Toc } from "@/components/Sections";
import GeneratingState from "@/components/GeneratingState";
import Pricing from "@/components/Pricing";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your brand guideline preview — Bat Media", robots: { index: false } };

export default async function PreviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = await loadRow(token);
  if (!row) notFound();
  if (row.status === "paid") redirect(`/g/${token}`);
  if (row.status === "generating" || row.status === "failed") return <main className="k-main"><GeneratingState token={token} /></main>;

  const v = visibleGuideline(row)!; // unpaid: cover + free section only
  const unlockBtn = <a className="btn btn--solid" href="#unlock">Unlock full brand guideline</a>;
  return (
    <main className="k-main">
      <Cover g={v.data} logoUrl={row.hasLogo ? `/api/g/${token}/logo` : null} />
      <Toc unlocked={v.unlocked} />
      {SECTIONS.map((s, i) => v.unlocked.includes(s.key)
        ? <Section key={s.key} k={s.key} g={v.data} n={i + 1} />
        : <LockedSection key={s.key} k={s.key} n={i + 1} cta={unlockBtn} />)}
      <Pricing token={token} />
    </main>
  );
}

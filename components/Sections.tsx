import { SECTIONS, type SectionKey, type StoredGuideline } from "@/lib/schema";

type G = Partial<StoredGuideline>;

const L = ({ items }: { items: string[] }) => <ul className="list">{items.map((t, i) => <li key={i}>{t}</li>)}</ul>;

function Body({ k, g }: { k: SectionKey; g: G }) {
  switch (k) {
    case "essence": { const e = g.essence!; return (<>
      <div className="grid2"><div className="box"><h4>Mission</h4><p className="big">{e.mission}</p></div><div className="box"><h4>Vision</h4><p className="big">{e.vision}</p></div></div>
      <div className="box" style={{ marginTop: 16 }}><h4>Positioning statement</h4><p className="big">{e.positioning}</p></div>
      <div className="grid3" style={{ marginTop: 16 }}>{e.values.map((v, i) => <div className="box" key={i}><h4>Value {i + 1}</h4><p style={{ fontSize: 20 }}>{v.name}</p><p className="mute">{v.meaning}</p><p><span className="mute">In practice: </span>{v.inPractice}</p></div>)}</div>
    </>); }
    case "audience": return <div className="grid2">{g.audience!.personas.map((p, i) => <div className="box" key={i}>
      <p style={{ fontSize: 24, letterSpacing: "-.02em" }}>{p.name}</p><p className="mute">{p.snapshot}</p>
      <p className="big" style={{ fontFamily: "var(--serif)", fontStyle: "italic", margin: "16px 0" }}>“{p.quote}”</p>
      <h4 style={{ marginTop: 16 }}>Goals</h4><L items={p.goals} /><h4 style={{ marginTop: 16 }}>Frustrations</h4><L items={p.frustrations} /><h4 style={{ marginTop: 16 }}>Where to reach them</h4><L items={p.whereToReachThem} /></div>)}</div>;
    case "tonality": { const t = g.tonality!; return (<>
      <div className="grid3">{t.voiceTraits.map((v, i) => <div className="box" key={i}><p style={{ fontSize: 20 }}>{v.trait}</p><p className="mute">{v.description}</p></div>)}</div>
      <table className="tbl" style={{ marginTop: 28 }}><thead><tr><th>We are</th><th>We are not</th></tr></thead><tbody>{t.weAreWeAreNot.map((r, i) => <tr key={i}><td>{r.weAre}</td><td className="mute">{r.weAreNot}</td></tr>)}</tbody></table>
      <table className="tbl" style={{ marginTop: 28 }}><thead><tr><th>Channel</th><th>Tone</th></tr></thead><tbody>{(["website", "social", "email", "support"] as const).map((c) => <tr key={c}><td style={{ textTransform: "capitalize", width: 140 }}>{c}</td><td>{t.toneByChannel[c]}</td></tr>)}</tbody></table>
      <div className="grid2" style={{ marginTop: 28 }}>{t.writingExamples.map((w, i) => <div className="box" key={i}><h4>{w.context}</h4><p><span className="pill pill--ok">Do</span> {w.do}</p><p className="mute"><span className="pill pill--bad">Don't</span> {w.dont}</p></div>)}</div>
    </>); }
    case "messaging": { const m = g.messaging!; return (<>
      <div className="grid3">{m.taglines.map((t, i) => <div className="box" key={i}><h4>Tagline option {i + 1}</h4><p className="big">{t}</p></div>)}</div>
      <div className="box" style={{ marginTop: 16 }}><h4>Elevator pitch</h4><p className="big">{m.elevatorPitch}</p></div>
      <table className="tbl" style={{ marginTop: 28 }}><thead><tr><th>Key message</th><th>Proof point</th></tr></thead><tbody>{m.keyMessages.map((x, i) => <tr key={i}><td>{x.message}</td><td className="mute">{x.proofPoint}</td></tr>)}</tbody></table>
    </>); }
    case "logoUsage": { const l = g.logoUsage!; return (<>
      <p className="box" style={{ marginBottom: 16 }}><span className={`pill ${l.basedOnUploadedLogo ? "pill--ok" : "pill--warn"}`}>{l.basedOnUploadedLogo ? "Based on your logo" : "Rules for a future logo"}</span> <span className="mute">{l.note}</span></p>
      <div className="grid3"><div className="box"><h4>Clear space</h4><p>{l.clearSpace}</p></div><div className="box"><h4>Minimum size — digital</h4><p>{l.minimumSizeDigital}</p></div><div className="box"><h4>Minimum size — print</h4><p>{l.minimumSizePrint}</p></div></div>
      <div className="grid3" style={{ marginTop: 16 }}>{l.approvedBackgrounds.map((b, i) => <div className="sw" key={i}><div className="sw__chip" style={{ background: b.hex }} /><div className="sw__info"><b>{b.name}</b>{b.hex}<p className="mute">{b.guidance}</p></div></div>)}</div>
      <table className="tbl" style={{ marginTop: 28 }}><thead><tr><th>Version</th><th>Description</th><th>When to use</th></tr></thead><tbody>{l.colourVersions.map((v, i) => <tr key={i}><td style={{ textTransform: "capitalize" }}>{v.version}</td><td>{v.description}</td><td className="mute">{v.whenToUse}</td></tr>)}</tbody></table>
    </>); }
    case "logoRestrictions": return <table className="tbl"><thead><tr><th>Never</th><th>Why</th></tr></thead><tbody>{g.logoRestrictions!.donts.map((d, i) => <tr key={i}><td><span className="pill pill--bad">✕</span> {d.rule}</td><td className="mute">{d.reason}</td></tr>)}</tbody></table>;
    case "colour": { const c = g.colour!; const all = [...c.primary, ...c.secondary, ...c.neutrals];
      const group = (title: string, list: typeof c.primary) => <><h4 className="mute" style={{ margin: "24px 0 12px", fontWeight: 400 }}>{title}</h4><div className="grid3">{list.map((x, i) => <div className="sw" key={i}><div className="sw__chip" style={{ background: x.hex }} /><div className="sw__info"><b>{x.name}</b>HEX {x.hex}<br />RGB {x.rgb}<br />CMYK {x.cmyk}<p className="mute" style={{ marginTop: 6 }}>{x.usage}</p></div></div>)}</div></>;
      return (<>
        {group("Primary", c.primary)}{group("Secondary", c.secondary)}{group("Neutrals", c.neutrals)}
        <h4 className="mute" style={{ margin: "32px 0 4px", fontWeight: 400 }}>Usage ratio</h4>
        <div className="ratio">{c.usageRatios.map((u, i) => <div key={i} title={`${u.name} ${u.percent}%`} style={{ width: `${u.percent}%`, background: all.find((x) => x.name === u.name)?.hex ?? (i % 2 ? "#666" : "#999") }} />)}</div>
        <p className="mute" style={{ fontSize: 14 }}>{c.usageRatios.map((u) => `${u.name} ${u.percent}%`).join(" · ")}</p>
        <table className="tbl" style={{ marginTop: 28 }}><thead><tr><th>Sample</th><th>Pair</th><th>Use</th><th>Contrast (WCAG AA)</th></tr></thead><tbody>
          {c.textPairs.map((p, i) => <tr key={i}><td><span style={{ background: p.backgroundHex, color: p.foregroundHex, padding: "6px 12px", borderRadius: 6, fontWeight: 600 }}>Aa</span></td><td>{p.foregroundHex} on {p.backgroundHex}</td><td className="mute">{p.usage}</td>
            <td>{p.ratio}:1 <span className={`pill ${p.aaNormal ? "pill--ok" : p.aaLarge ? "pill--warn" : "pill--bad"}`}>{p.aaNormal ? "Pass" : p.aaLarge ? "Large text only" : "Fail"}</span></td></tr>)}
        </tbody></table>
        <p className="mute" style={{ fontSize: 12, marginTop: 10 }}>RGB, CMYK and contrast are calculated from the HEX values. Confirm CMYK with your printer.</p>
      </>); }
    case "typography": { const t = g.typography!; return (<>
      <div className="grid2">{([["Headings", t.heading], ["Body", t.body]] as const).map(([lab, f]) => <div className="box" key={lab}><h4>{lab}</h4><p className="type-sample" style={{ fontFamily: `'${f.family}', system-ui` }}>{f.family}</p><p className="mute">Weights {f.weights.join(", ")}</p><p style={{ marginTop: 8 }}>{f.why}</p><p style={{ marginTop: 8 }}><a className="mute" href={`https://fonts.google.com/specimen/${encodeURIComponent(f.family).replace(/%20/g, "+")}`} target="_blank" rel="noopener">Get it on Google Fonts ↗</a></p></div>)}</div>
      <table className="tbl" style={{ marginTop: 28 }}><thead><tr><th>Level</th><th>Sample</th><th>Spec</th><th>Use</th></tr></thead><tbody>
        {t.scale.map((x, i) => { const fam = x.font === "heading" ? t.heading.family : t.body.family; return <tr key={i}><td>{x.level}</td><td style={{ fontFamily: `'${fam}', system-ui`, fontSize: Math.min(x.sizePx, 48), lineHeight: x.lineHeight, fontWeight: Number(x.weight) || undefined }}>Brand</td><td className="mute">{fam} · {x.weight} · {x.sizePx}px / {x.lineHeight}</td><td className="mute">{x.usage}</td></tr>; })}
      </tbody></table>
      <div className="box" style={{ marginTop: 16 }}><h4>Rules</h4><L items={t.rules} /></div>
    </>); }
    case "imagery": { const m = g.imagery!; return (<>
      <div className="box"><h4>Photography style</h4><p className="big">{m.photographyStyle}</p></div>
      <div className="grid2" style={{ marginTop: 16 }}><div className="box"><h4>Do</h4><L items={m.dos} /></div><div className="box"><h4>Don't</h4><L items={m.donts} /></div></div>
      <div className="box" style={{ marginTop: 16 }}><h4>Iconography</h4><p>{m.iconography}</p></div>
    </>); }
    case "applications": { const a = g.applications!; return <div className="grid3">
      <div className="box"><h4>Social post · {a.socialPost.format}</h4><p>{a.socialPost.layout}</p><p style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: 18 }}>{a.socialPost.exampleCaption}</p><L items={a.socialPost.notes} /></div>
      <div className="box"><h4>Business card</h4><p><span className="mute">Front: </span>{a.businessCard.front}</p><p><span className="mute">Back: </span>{a.businessCard.back}</p><L items={a.businessCard.notes} /></div>
      <div className="box"><h4>Email signature</h4><p>{a.emailSignature.layout}</p><pre style={{ whiteSpace: "pre-wrap", fontSize: 13, margin: "10px 0", color: "var(--mute)" }}>{a.emailSignature.example}</pre><L items={a.emailSignature.notes} /></div>
    </div>; }
  }
}

export function Cover({ g, logoUrl }: { g: G; logoUrl: string | null }) {
  return (
    <section className="g-cover">
      {logoUrl && <div className="g-cover__logos"><img className="g-cover__logo g-cover__logo--light" src={logoUrl} alt="Logo on light" /><img className="g-cover__logo g-cover__logo--dark" src={logoUrl} alt="Logo on dark" /></div>}
      <p className="eyebrow">Brand guideline</p>
      <h1>{g.cover!.brandName}</h1>
      <p className="tag">{g.cover!.tagline}</p>
      <p className="sum">{g.cover!.summary}</p>
    </section>
  );
}

export function Toc({ unlocked }: { unlocked: SectionKey[] }) {
  return <nav className="toc">{SECTIONS.map((s, i) => <a key={s.key} href={`#${s.key}`}><b>{String(i + 1).padStart(2, "0")}</b>{s.title}{!unlocked.includes(s.key) && <span className="lock">Locked</span>}</a>)}</nav>;
}

export function Section({ k, g, n, actions }: { k: SectionKey; g: G; n: number; actions?: React.ReactNode }) {
  const meta = SECTIONS.find((s) => s.key === k)!;
  return (
    <section className="sec" id={k}>
      <div className="sec__head"><div><p className="sec__num">{String(n).padStart(2, "0")}</p><h2 className="k-h2">{meta.title}</h2></div>{actions}</div>
      <Body k={k} g={g} />
    </section>
  );
}

/** Placeholder only - the real section content is never sent to the browser before payment. */
export function LockedSection({ k, n, cta }: { k: SectionKey; n: number; cta: React.ReactNode }) {
  const meta = SECTIONS.find((s) => s.key === k)!;
  return (
    <section className="sec" id={k}>
      <p className="sec__num">{String(n).padStart(2, "0")}</p><h2 className="k-h2">{meta.title}</h2>
      <div className="locked">
        <div className="locked__fake" aria-hidden="true">{[90, 70, 84, 60, 76].map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}</div>
        <div className="locked__badge"><div><p style={{ marginBottom: 14 }} className="mute">{meta.blurb}</p>{cta}</div></div>
      </div>
    </section>
  );
}

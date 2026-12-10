import "server-only";
import React from "react";
import { Document, Page, Text, View, Image, StyleSheet, renderToBuffer, Svg, Path, Circle, Rect, Line, Defs, RadialGradient, LinearGradient, Stop, Ellipse } from "@react-pdf/renderer";
import type { SectionKey, StoredGuideline, EnrichedColor } from "./schema";
import { registerGoogleFont, fontFile } from "./fonts";
import { prepareLogo, placeholderWordmark, restrictionVisuals, type LogoSet } from "./logo";

/* ================================================================== */
/* Professional landscape brand guideline, themed by the brand itself */
/* ================================================================== */

const PW = 960, PH = 540, M = 56; // 16:9 slide format, points

const rgb = (hex: string) => { const h = hex.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0); };
const lum = (hex: string) => { const [r, g, b] = rgb(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const sat = (hex: string) => { const [r, g, b] = rgb(hex).map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; };
const on = (hex: string) => (lum(hex) > 0.45 ? "#111111" : "#FFFFFF");
const mute = (hex: string) => (lum(hex) > 0.45 ? "#6E6E6E" : "#A7A7A7");

type Theme = { dark: string; light: string; accent: string; ink: string; head: string; body: string; headBold: number };

function deriveTheme(c: StoredGuideline["colour"], head: string, body: string): Theme {
  const all = [...c.primary, ...c.secondary, ...c.neutrals].map((x) => x.hex).filter((h) => /^#[0-9A-F]{6}$/i.test(h));
  const byLum = [...all].sort((a, b) => lum(a) - lum(b));
  const dark = byLum[0] && lum(byLum[0]) < 0.06 ? byLum[0] : "#0B0B10";
  const light = byLum.at(-1) && lum(byLum.at(-1)!) > 0.8 ? byLum.at(-1)! : "#F7F6F2";
  const vivid = [...all].filter((h) => lum(h) > 0.04 && lum(h) < 0.95).sort((a, b) => sat(b) - sat(a))[0];
  const accent = vivid && sat(vivid) > 0.25 ? vivid : c.primary[0]?.hex && c.primary[0].hex !== dark ? c.primary[0].hex : "#8A8A8A";
  return { dark, light, accent, ink: "#151515", head, body, headBold: 700 };
}

type Ctx = { g: StoredGuideline; t: Theme; logo: LogoSet; logoOnDark: Buffer; logoOnLight: Buffer; hasRealLogo: boolean; restrict: Record<string, Buffer>; month: string; page: { n: number } };

/* ---------------- shared building blocks ---------------- */
function mkStyles(t: Theme) {
  return StyleSheet.create({
    page: { width: PW, height: PH, backgroundColor: "#FFFFFF", color: t.ink, fontFamily: t.body, fontSize: 9.5, lineHeight: 1.5, padding: M, position: "relative" },
    dark: { backgroundColor: t.dark, color: "#FFFFFF" },
    h: { fontFamily: t.head },
    label: { fontFamily: t.body, fontSize: 13, fontWeight: 700, marginBottom: 2 },
    sub: { fontSize: 8.5, color: "#777777" },
    pageNo: { position: "absolute", right: M, bottom: 26, fontSize: 7.5, color: "#9A9A9A" },
    body: { fontSize: 9.5, lineHeight: 1.6 },
    small: { fontSize: 8, lineHeight: 1.5, color: "#666666" },
  });
}

const PageNo = ({ ctx, s, dark }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; dark?: boolean }) => (
  <Text style={[s.pageNo, dark ? { color: "#8A8A8A" } : {}]} render={({ pageNumber }) => `Page. ${String(pageNumber).padStart(2, "0")}`} fixed />
);

/** White content page with the reference-style header. */
const Content = ({ ctx, s, title, subtitle, children, bg }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; title: string; subtitle?: string; children: React.ReactNode; bg?: string }) => (
  <Page size={{ width: PW, height: PH }} style={[s.page, bg ? { backgroundColor: bg, color: on(bg) } : {}]}>
    <View style={{ marginBottom: 26 }}>
      <Text style={[s.label, bg ? { color: on(bg) } : {}]}>{title}</Text>
      {subtitle ? <Text style={[s.sub, bg ? { color: mute(bg) } : {}]}>{subtitle}</Text> : null}
    </View>
    <View style={{ flex: 1 }}>{children}</View>
    <PageNo ctx={ctx} s={s} dark={!!bg && lum(bg) < 0.45} />
  </Page>
);

/** Chapter divider: big thin numeral in the accent colour. */
const Divider = ({ ctx, s, n, title }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; n: number; title: string }) => (
  <Page size={{ width: PW, height: PH }} style={[s.page, s.dark, { justifyContent: "center", paddingLeft: 150 }]}>
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <Text style={{ fontFamily: ctx.t.head, fontWeight: 300, fontSize: 150, color: ctx.t.accent, lineHeight: 1, width: n > 9 ? 190 : 110 }}>{n}</Text>
      <Text style={{ fontFamily: ctx.t.head, fontSize: 40, color: "#FFFFFF", maxWidth: 480, lineHeight: 1.15, marginLeft: 26 }}>{title}</Text>
    </View>
    <PageNo ctx={ctx} s={s} dark />
  </Page>
);

const Bullet = ({ children, color = "#999" }: { children: React.ReactNode; color?: string }) => (
  <View style={{ flexDirection: "row", marginBottom: 5 }}><Text style={{ width: 12, color }}>—</Text><Text style={{ flex: 1 }}>{children}</Text></View>
);
const Cross = () => (
  <Svg width={16} height={16} viewBox="0 0 16 16"><Line x1="3" y1="3" x2="13" y2="13" stroke="#E11D2E" strokeWidth={2.4} /><Line x1="13" y1="3" x2="3" y2="13" stroke="#E11D2E" strokeWidth={2.4} /></Svg>
);
const Check = () => (
  <Svg width={14} height={14} viewBox="0 0 16 16"><Path d="M3 8.5l3.2 3.2L13 5" stroke="#16A34A" strokeWidth={2.4} fill="none" /></Svg>
);

/* Logo image fitted inside a box. */
const LogoImg = ({ src, w, h }: { src: Buffer; w: number; h: number }) => <Image src={src} style={{ width: w, height: h, objectFit: "contain" }} />;

/* ---------------- simple line icons (iconography page) ---------------- */
const ICONS = [
  "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  "M3 6h18v12H3z M3 7l9 6 9-6",
  "M6 3h3l2 5-2 1a11 11 0 0 0 5 5l1-2 5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z",
  "M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  "M3 4h2l2.4 11h11L21 7H6.2 M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z M18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
];

/* ================================================================== */
/* Chapters                                                           */
/* ================================================================== */

function Cover({ ctx, s }: { ctx: Ctx; s: ReturnType<typeof mkStyles> }) {
  const { t, logo } = ctx;
  const lw = 240, lh = Math.min(110, (lw * logo.height) / logo.width);
  return (
    <Page size={{ width: PW, height: PH }} style={[s.page, s.dark, { padding: 0, alignItems: "center" }]}>
      <Svg width={PW} height={PH} style={{ position: "absolute", top: 0, left: 0 }}>
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="100%" r="55%"><Stop offset="0%" stopColor={t.accent} stopOpacity={0.55} /><Stop offset="100%" stopColor={t.dark} stopOpacity={0} /></RadialGradient>
          <LinearGradient id="rim" x1="0" y1="0" x2="1" y2="0"><Stop offset="0%" stopColor={t.accent} stopOpacity={0} /><Stop offset="50%" stopColor="#FFFFFF" stopOpacity={0.95} /><Stop offset="100%" stopColor={t.accent} stopOpacity={0} /></LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={PW} height={PH} fill="url(#glow)" />
        <Ellipse cx={PW / 2} cy={PH + 330} rx={760} ry={400} fill={t.dark} stroke="url(#rim)" strokeWidth={2.2} />
      </Svg>
      <View style={{ marginTop: 92, alignItems: "center" }}>
        <LogoImg src={ctx.logoOnDark} w={lw} h={lh} />
        <Text style={{ fontFamily: t.head, fontSize: 34, letterSpacing: 2, marginTop: 64, color: "#FFFFFF", textTransform: "uppercase", lineHeight: 1.2 }}>Brand Guidelines</Text>
        <Text style={{ fontFamily: t.body, fontSize: 12, letterSpacing: 2.4, marginTop: 14, lineHeight: 1.2, color: "#D8D8D8", textTransform: "uppercase" }}>{ctx.month}</Text>
      </View>
    </Page>
  );
}

function Contents({ ctx, s, chapters }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; chapters: string[] }) {
  return (
    <Page size={{ width: PW, height: PH }} style={[s.page, s.dark, { paddingTop: 70, paddingHorizontal: 110 }]}>
      <Text style={{ fontSize: 8.5, letterSpacing: 2, color: "#CFCFCF", marginBottom: 50 }}>CONTENT</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {chapters.map((c, i) => (
          <View key={c} style={{ width: "33.3%", flexDirection: "row", alignItems: "flex-start", marginBottom: 34 }}>
            <Text style={{ fontFamily: ctx.t.head, fontSize: 30, color: ctx.t.accent, width: i >= 9 ? 44 : 28, lineHeight: 1 }}>{i + 1}</Text>
            <Text style={{ fontSize: 11, color: "#FFFFFF", maxWidth: 150, marginTop: 4, lineHeight: 1.25 }}>{c}</Text>
          </View>
        ))}
      </View>
      <View style={{ position: "absolute", left: 110, bottom: 46, flexDirection: "row", alignItems: "center" }}>
        <Text style={{ fontSize: 7.5, color: "#9A9A9A" }}>Brand guideline prepared with Bat Media · batmedia.ae</Text>
      </View>
      <PageNo ctx={ctx} s={s} dark />
    </Page>
  );
}

function Introduction({ ctx, s, n, withAudience }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; n: number; withAudience: boolean }) {
  const { g, t } = ctx; const e = g.essence;
  const story = e.brandStory || g.cover.summary;
  return (<>
    <Divider ctx={ctx} s={s} n={n} title="Introduction" />
    {/* Brand story */}
    <Page size={{ width: PW, height: PH }} style={[s.page, { padding: 0, flexDirection: "row" }]}>
      <View style={{ width: "46%", backgroundColor: t.dark, padding: M, justifyContent: "flex-end" }}>
        <Text style={{ fontFamily: t.head, fontSize: 44, color: "#FFFFFF", lineHeight: 1.15 }}>{g.cover.brandName}</Text>
        <Text style={{ fontFamily: t.head, fontSize: 16, color: t.accent, marginTop: 14, fontStyle: "italic" }}>{g.cover.tagline}</Text>
      </View>
      <View style={{ flex: 1, padding: M, justifyContent: "center" }}>
        <Text style={s.label}>Our story</Text>
        <Text style={{ fontSize: 13, lineHeight: 1.65, marginTop: 10 }}>{story}</Text>
        <Text style={[s.small, { marginTop: 22 }]}>This guideline is the blueprint for how {g.cover.brandName} looks, sounds and behaves everywhere it appears.</Text>
      </View>
      <PageNo ctx={ctx} s={s} />
    </Page>
    {/* Purpose / positioning */}
    <Page size={{ width: PW, height: PH }} style={[s.page, s.dark, { justifyContent: "center", paddingHorizontal: 130 }]}>
      <Svg width={420} height={420} style={{ position: "absolute", right: -60, top: 60 }}><Defs><RadialGradient id="p" cx="50%" cy="50%" r="50%"><Stop offset="0%" stopColor={t.accent} stopOpacity={0.5} /><Stop offset="100%" stopColor={t.dark} stopOpacity={0} /></RadialGradient></Defs><Circle cx="210" cy="210" r="210" fill="url(#p)" /></Svg>
      <Text style={{ fontSize: 11, fontWeight: 700, color: "#FFFFFF", marginBottom: 14 }}>Brand Purpose</Text>
      <Text style={{ fontFamily: t.head, fontSize: e.positioning.length > 380 ? 16 : 22, lineHeight: 1.4, color: "#FFFFFF", maxWidth: 580 }}>{e.positioning}</Text>
      <PageNo ctx={ctx} s={s} dark />
    </Page>
    {/* Personality / archetype */}
    {e.archetype ? (
      <Page size={{ width: PW, height: PH }} style={[s.page, s.dark, { justifyContent: "center", alignItems: "flex-end", paddingRight: 110 }]}>
        <View style={{ width: 430 }}>
          <Text style={{ fontSize: 11, fontWeight: 700, color: "#FFFFFF", marginBottom: 10 }}>Brand Personality</Text>
          <Text style={{ fontFamily: t.head, fontSize: 40, color: t.accent, lineHeight: 1.15 }}>{e.archetype.primary}</Text>
          <Text style={{ fontFamily: t.head, fontSize: 40, color: "#FFFFFF", lineHeight: 1.15 }}>&amp; {e.archetype.secondary}</Text>
          <Text style={{ fontSize: 10, color: "#D0D0D0", marginTop: 18, lineHeight: 1.6 }}>{e.archetype.description}</Text>
        </View>
        <PageNo ctx={ctx} s={s} dark />
      </Page>
    ) : null}
    {/* Mission, vision, values */}
    <Content ctx={ctx} s={s} title="Brand Essence" subtitle="Mission, vision and values">
      <View style={{ flexDirection: "row", gap: 24, marginBottom: 26 }}>
        {[["Mission", e.mission], ["Vision", e.vision]].map(([k, v]) => (
          <View key={k} style={{ flex: 1, borderTopWidth: 2, borderTopColor: t.accent, paddingTop: 12 }}>
            <Text style={{ fontSize: 8, letterSpacing: 1.5, color: "#888", marginBottom: 6 }}>{k.toUpperCase()}</Text>
            <Text style={{ fontFamily: t.head, fontSize: 17, lineHeight: 1.35 }}>{v}</Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 16 }}>
        {e.values.slice(0, 4).map((v, i) => (
          <View key={i} style={{ flex: 1, backgroundColor: "#F4F4F2", padding: 14, borderRadius: 4 }}>
            <Text style={{ fontFamily: t.head, fontSize: 20, color: t.accent, marginBottom: 4 }}>{String(i + 1).padStart(2, "0")}</Text>
            <Text style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>{v.name}</Text>
            <Text style={s.small}>{v.meaning}</Text>
            <Text style={[s.small, { marginTop: 6, color: "#333" }]}>In practice: {v.inPractice}</Text>
          </View>
        ))}
      </View>
    </Content>
    {withAudience && g.audience ? (
      <Content ctx={ctx} s={s} title="Audience" subtitle="The people we build for">
        <View style={{ flexDirection: "row", gap: 22 }}>
          {g.audience.personas.slice(0, 2).map((p, i) => (
            <View key={i} style={{ flex: 1, borderWidth: 1, borderColor: "#E4E4E4", borderRadius: 6, padding: 18 }}>
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: i ? t.accent : t.dark, marginRight: 10, alignItems: "center", justifyContent: "center" }}><Text style={{ color: on(i ? t.accent : t.dark), fontSize: 13, fontWeight: 700 }}>{p.name.charAt(0)}</Text></View>
                <View style={{ flex: 1 }}><Text style={{ fontSize: 12, fontWeight: 700 }}>{p.name}</Text><Text style={s.small}>{p.snapshot}</Text></View>
              </View>
              <Text style={{ fontFamily: t.head, fontSize: 12.5, fontStyle: "italic", marginBottom: 10, lineHeight: 1.4 }}>“{p.quote}”</Text>
              <View style={{ flexDirection: "row", gap: 14 }}>
                <View style={{ flex: 1 }}><Text style={{ fontSize: 8, color: "#888", marginBottom: 4, letterSpacing: 1 }}>GOALS</Text>{p.goals.slice(0, 4).map((x, j) => <Bullet key={j} color={t.accent}>{x}</Bullet>)}</View>
                <View style={{ flex: 1 }}><Text style={{ fontSize: 8, color: "#888", marginBottom: 4, letterSpacing: 1 }}>FRUSTRATIONS</Text>{p.frustrations.slice(0, 4).map((x, j) => <Bullet key={j}>{x}</Bullet>)}</View>
              </View>
              <Text style={[s.small, { marginTop: 8 }]}>Reach them: {p.whereToReachThem.join(" · ")}</Text>
            </View>
          ))}
        </View>
      </Content>
    ) : null}
  </>);
}

function LogoGuide({ ctx, s, n }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; n: number }) {
  const { g, t, logo } = ctx; const l = g.logoUsage;
  const fit = (maxW: number, maxH: number) => { const r = logo.width / logo.height; return r > maxW / maxH ? [maxW, maxW / r] : [maxH * r, maxH]; };
  const [w1, h1] = fit(380, 170);
  const [w2, h2] = fit(320, 140);
  const x = Math.round(h2 * 0.25);
  const versions = [
    { bg: t.light, src: ctx.logoOnLight, cap: "Primary logo on light backgrounds" },
    { bg: t.dark, src: ctx.logoOnDark, cap: "Reversed logo on dark backgrounds" },
    { bg: "#FFFFFF", src: null as Buffer | null, mono: "#111111", cap: "Single-colour black, for one-colour print" },
    { bg: t.accent, src: null as Buffer | null, mono: on(t.accent), cap: "Single-colour on the accent colour" },
  ];
  return (<>
    <Divider ctx={ctx} s={s} n={n} title="Logo Guide" />
    <Content ctx={ctx} s={s} title="Logo Guide" subtitle={`${g.cover.brandName} — Primary logo`}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: ctx.logo.isLight ? t.dark : "#FFFFFF", borderRadius: 4, marginBottom: 18 }}>
        <LogoImg src={ctx.logo.isLight ? ctx.logoOnDark : ctx.logoOnLight} w={w1} h={h1} />
      </View>
      <Text style={[s.body, { maxWidth: 520 }]}>{l.note}</Text>
    </Content>
    <Content ctx={ctx} s={s} title="Logo Guide" subtitle="Logo ratio">
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <View style={{ position: "relative", width: w2 + 60, height: h2 + 60, alignItems: "center", justifyContent: "center" }}>
          {/* grid */}
          <Svg width={w2 + 60} height={h2 + 60} style={{ position: "absolute", top: 0, left: 0 }}>
            {Array.from({ length: 11 }, (_, i) => <Line key={"v" + i} x1={30 + (w2 / 10) * i} y1={30} x2={30 + (w2 / 10) * i} y2={30 + h2} stroke="#D6D6D6" strokeWidth={0.5} />)}
            {Array.from({ length: 5 }, (_, i) => <Line key={"h" + i} x1={30} y1={30 + (h2 / 4) * i} x2={30 + w2} y2={30 + (h2 / 4) * i} stroke="#D6D6D6" strokeWidth={0.5} />)}
            <Line x1={30} y1={14} x2={30 + w2} y2={14} stroke={t.accent} strokeWidth={0.8} />
            <Line x1={14} y1={30} x2={14} y2={30 + h2} stroke={t.accent} strokeWidth={0.8} />
          </Svg>
          <LogoImg src={ctx.logoOnLight} w={w2} h={h2} />
          <Text style={{ position: "absolute", top: 2, left: 0, right: 0, textAlign: "center", fontSize: 8, color: t.accent }}>{logo.ratio.split(" : ")[1]}x</Text>
          <Text style={{ position: "absolute", left: -2, top: (h2 + 60) / 2 - 6, fontSize: 8, color: t.accent }}>{logo.ratio.split(" : ")[0]}x</Text>
        </View>
      </View>
      <Text style={{ fontSize: 11, fontWeight: 700 }}>Logo ratio</Text>
      <Text style={{ fontSize: 13 }}>{logo.ratio}</Text>
      <Text style={[s.small, { marginTop: 4 }]}>Always scale the logo with its proportions locked.</Text>
    </Content>
    <Content ctx={ctx} s={s} title="Logo Guide" subtitle="Clear space">
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <View style={{ padding: x, borderWidth: 0.8, borderColor: "#BDBDBD", borderStyle: "dashed", position: "relative" }}>
          {[{ top: 0, left: 0 }, { top: 0, right: 0 }, { bottom: 0, left: 0 }, { bottom: 0, right: 0 }].map((p, i) => <View key={i} style={[{ position: "absolute", width: x, height: x, backgroundColor: "#CFCFCF", opacity: 0.85 }, p]} />)}
          <LogoImg src={ctx.logoOnLight} w={w2} h={h2} />
          <Text style={{ position: "absolute", top: x / 2 - 4, left: x + 3, fontSize: 7, color: "#777" }}>x</Text>
        </View>
      </View>
      <Text style={[s.body, { maxWidth: 560 }]}><Text style={{ fontWeight: 700 }}>x = </Text>{l.clearSpace}</Text>
    </Content>
    <Content ctx={ctx} s={s} title="Logo Guide" subtitle="Logo colour versions">
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, flex: 1 }}>
        {versions.map((v, i) => (
          <View key={i} style={{ width: (PW - M * 2 - 14) / 2, height: 168 }}>
            <View style={{ flex: 1, backgroundColor: v.bg, borderWidth: v.bg === "#FFFFFF" ? 0.8 : 0, borderColor: "#E2E2E2", alignItems: "center", justifyContent: "center" }}>
              <LogoImg src={v.src ?? (v.mono === "#111111" ? ctx.restrict.__monoBlack : ctx.restrict.__monoOnAccent)} w={200} h={70} />
            </View>
            <Text style={[s.small, { marginTop: 5 }]}>{l.colourVersions[i]?.whenToUse ? `${v.cap}. ${l.colourVersions[i].whenToUse}` : v.cap}</Text>
          </View>
        ))}
      </View>
    </Content>
  </>);
}

function LogoUsage({ ctx, s, n }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; n: number }) {
  const { g, t, logo } = ctx; const l = g.logoUsage;
  const fitW = (h: number) => Math.min(220, (h * logo.width) / logo.height);
  const src = ctx.logoOnLight;
  const allowed = (l.placement?.allowed?.length ? l.placement.allowed : ["bottom-left", "top-left", "centre"]).slice(0, 3);
  type Pos = { top?: number; bottom?: number; left?: number; right?: number; alignItems?: "center"; justifyContent?: "center" };
  const POS: Record<string, Pos> = { "top-left": { top: 12, left: 12 }, "top-right": { top: 12, right: 12 }, "bottom-left": { bottom: 12, left: 12 }, "bottom-right": { bottom: 12, right: 12 }, centre: { top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center" } };
  const pos = (p: string): Pos => POS[p] ?? POS["bottom-left"];
  return (<>
    <Divider ctx={ctx} s={s} n={n} title="Brand Usage Guide" />
    <Content ctx={ctx} s={s} title="Brand Usage Guide" subtitle="Logo usage — minimum size">
      <View style={{ flex: 1, justifyContent: "center" }}>
        <View style={{ flexDirection: "row", borderBottomWidth: 0.8, borderBottomColor: "#DDD", paddingBottom: 8, marginBottom: 18 }}>
          <Text style={{ flex: 1.2 }} /><Text style={{ flex: 1, textAlign: "center", fontSize: 8.5, color: "#666" }}>Recommended minimum for print</Text><Text style={{ flex: 1, textAlign: "center", fontSize: 8.5, color: "#666" }}>Recommended minimum for web</Text>
        </View>
        {[44, 26].map((h, i) => (
          <View key={h} style={{ flexDirection: "row", alignItems: "center", marginBottom: 26 }}>
            <View style={{ flex: 1.2 }}><View style={{ alignSelf: "flex-start", padding: 6 }}><LogoImg src={src} w={fitW(h)} h={h} /></View></View>
            <View style={{ flex: 1, paddingHorizontal: 10 }}><Text style={{ textAlign: "center", fontSize: 9.5 }}>{i === 0 ? l.minimumSizePrint : "Never smaller"}</Text></View>
            <View style={{ flex: 1, paddingHorizontal: 10 }}><Text style={{ textAlign: "center", fontSize: 9.5 }}>{i === 0 ? l.minimumSizeDigital : "Never smaller"}</Text></View>
          </View>
        ))}
      </View>
    </Content>
    <Content ctx={ctx} s={s} title="Brand Usage Guide" subtitle="Logo placement">
      <View style={{ flexDirection: "row", gap: 30, justifyContent: "center", flex: 1 }}>
        {allowed.map((p) => (
          <View key={p} style={{ alignItems: "center" }}>
            <View style={{ width: 150, height: 212, backgroundColor: "#ECECEC", position: "relative" }}>
              <View style={{ position: "absolute", ...pos(p) }}><View style={{ padding: 3 }}><LogoImg src={src} w={52} h={22} /></View></View>
            </View>
            <Text style={[s.small, { marginTop: 6, textTransform: "capitalize" }]}>{p.replace("-", " ")}</Text>
          </View>
        ))}
      </View>
      <Text style={[s.body, { maxWidth: 620, marginTop: 10 }]}>{l.placement?.guidance ?? "Place the logo in a corner or centred, with comfortable margins. It should be clearly visible but never dominate the layout."}</Text>
    </Content>
    {l.approvedBackgrounds?.length ? (
      <Content ctx={ctx} s={s} title="Brand Usage Guide" subtitle="Approved backgrounds">
        <View style={{ flexDirection: "row", gap: 14, flex: 1 }}>
          {l.approvedBackgrounds.slice(0, 4).map((b, i) => (
            <View key={i} style={{ flex: 1 }}>
              <View style={{ height: 190, backgroundColor: b.hex, borderWidth: lum(b.hex) > 0.9 ? 0.8 : 0, borderColor: "#E2E2E2", alignItems: "center", justifyContent: "center" }}>
                <LogoImg src={lum(b.hex) > 0.45 ? (ctx.logo.isLight ? ctx.restrict.__monoBlack : ctx.logoOnLight) : ctx.logoOnDark} w={150} h={56} />
              </View>
              <Text style={{ fontSize: 10, fontWeight: 700, marginTop: 8 }}>{b.name} · {b.hex}</Text>
              <Text style={s.small}>{b.guidance}</Text>
            </View>
          ))}
        </View>
      </Content>
    ) : null}
    {l.coBranding?.length ? (
      <Content ctx={ctx} s={s} title="Co-Branding Guide" subtitle="Logo placement next to partners">
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", flex: 1 }}>
          <View style={{ borderWidth: 0.8, borderColor: "#CCC", borderStyle: "dashed", padding: 18 }}><LogoImg src={src} w={170} h={64} /></View>
          <View style={{ width: 1, height: 90, backgroundColor: "#BBB", marginHorizontal: 22 }} />
          <View style={{ borderWidth: 0.8, borderColor: "#CCC", borderStyle: "dashed", width: 210, height: 100, alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 10, color: "#999" }}>Partner logo</Text></View>
        </View>
        <View style={{ maxWidth: 640 }}>{l.coBranding.slice(0, 5).map((r, i) => <Bullet key={i} color={t.accent}>{r}</Bullet>)}</View>
      </Content>
    ) : null}
  </>);
}

function LogoRestrictions({ ctx, s, n }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; n: number }) {
  const rules = ctx.g.logoRestrictions.donts.map((d) => ({ ...d, type: d.type ?? guessType(d.rule) }));
  const visual = rules.filter((r) => r.type !== "other" && ctx.restrict[r.type]);
  const other = rules.filter((r) => r.type === "other" || !ctx.restrict[r.type]);
  const pages: (typeof visual)[] = [];
  for (let i = 0; i < visual.length; i += 3) pages.push(visual.slice(i, i + 3));
  return (<>
    <Divider ctx={ctx} s={s} n={n} title="Brand Usage Restrictions" />
    {pages.map((pg, pi) => (
      <Content key={pi} ctx={ctx} s={s} title="Brand Usage" subtitle="Restrictions">
        <View style={{ flexDirection: "row", gap: 18, flex: 1 }}>
          {pg.map((r, i) => (
            <View key={i} style={{ width: (PW - M * 2 - 36) / 3 }}>
              <Image src={ctx.restrict[r.type]} style={{ width: "100%", height: 160, objectFit: "cover", borderWidth: 0.6, borderColor: "#E2E2E2" }} />
              <View style={{ flexDirection: "row", alignItems: "flex-start", marginTop: 12 }}>
                <Cross />
                <View style={{ flex: 1, marginLeft: 8 }}><Text style={{ fontSize: 10, fontWeight: 700, marginBottom: 3 }}>{r.rule}</Text><Text style={s.small}>{r.reason}</Text></View>
              </View>
            </View>
          ))}
        </View>
      </Content>
    ))}
    {other.length ? (
      <Content ctx={ctx} s={s} title="Brand Usage" subtitle="More restrictions">
        <View style={{ maxWidth: 700 }}>
          {other.map((r, i) => (
            <View key={i} style={{ flexDirection: "row", paddingVertical: 10, borderBottomWidth: 0.6, borderBottomColor: "#E5E5E5" }}>
              <Cross /><View style={{ width: 280, marginLeft: 10, paddingRight: 16 }}><Text style={{ fontSize: 10, fontWeight: 700 }}>{r.rule}</Text></View><View style={{ flex: 1 }}><Text style={s.small}>{r.reason}</Text></View>
            </View>
          ))}
        </View>
      </Content>
    ) : null}
  </>);
}
const guessType = (rule: string) => {
  const r = rule.toLowerCase();
  if (/stretch|squash|distort|proportion/.test(r)) return "stretch";
  if (/colou?r/.test(r)) return "recolour";
  if (/rotat|tilt|angle/.test(r)) return "rotate";
  if (/shadow|glow|effect|bevel|outline/.test(r)) return "effects";
  if (/busy|photo|pattern|background/.test(r)) return "busy-background";
  if (/crowd|clear space|text|clutter/.test(r)) return "crowd";
  return "other";
};

function Colour({ ctx, s, n }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; n: number }) {
  const { g, t } = ctx; const c = g.colour;
  const groups: [string, EnrichedColor[]][] = [["Primary", c.primary], ["Secondary", c.secondary], ["Neutral", c.neutrals]];
  const all = groups.flatMap(([k, list]) => list.map((x) => ({ ...x, group: k })));
  const colW = (PW - M * 2 - (all.length - 1) * 8) / all.length;
  return (<>
    <Divider ctx={ctx} s={s} n={n} title="Brand Colours" />
    <Content ctx={ctx} s={s} title="Brand Colours" subtitle="Colour palette">
      <View style={{ flexDirection: "row", gap: 8, flex: 1 }}>
        {all.map((x, i) => (
          <View key={i} style={{ width: colW, backgroundColor: x.hex, padding: 10, justifyContent: "flex-end", borderWidth: lum(x.hex) > 0.9 ? 0.8 : 0, borderColor: "#E2E2E2" }}>
            <Text style={{ fontSize: 7, letterSpacing: 1.2, color: mute(x.hex), marginBottom: 4 }}>{x.group.toUpperCase()}</Text>
            <Text style={{ fontSize: 11, fontWeight: 700, color: on(x.hex), marginBottom: 6 }}>{x.name}</Text>
            {[`HEX ${x.hex}`, `RGB ${x.rgb}`, `CMYK ${x.cmyk}`].map((v) => <Text key={v} style={{ fontSize: 7.5, color: on(x.hex), lineHeight: 1.5 }}>{v}</Text>)}
          </View>
        ))}
      </View>
    </Content>
    <Content ctx={ctx} s={s} title="Brand Colours" subtitle="How each colour is used">
      <View style={{ flexDirection: "row", height: 30, marginBottom: 6 }}>
        {c.usageRatios.map((u, i) => <View key={i} style={{ width: `${u.percent}%`, backgroundColor: all.find((x) => x.name === u.name)?.hex ?? (i % 2 ? "#999" : "#555") }} />)}
      </View>
      <View style={{ flexDirection: "row", marginBottom: 22 }}>{c.usageRatios.map((u, i) => <Text key={i} style={{ width: `${u.percent}%`, fontSize: 8, color: "#666" }}>{u.name} {u.percent}%</Text>)}</View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {all.slice(0, 8).map((x, i) => (
          <View key={i} style={{ width: (PW - M * 2 - 30) / 4, flexDirection: "row", marginBottom: 8 }}>
            <View style={{ width: 14, height: 14, backgroundColor: x.hex, marginRight: 8, borderWidth: 0.5, borderColor: "#DDD" }} />
            <View style={{ flex: 1 }}><Text style={{ fontSize: 9, fontWeight: 700 }}>{x.name}</Text><Text style={s.small}>{x.usage}</Text></View>
          </View>
        ))}
      </View>
    </Content>
    <Content ctx={ctx} s={s} title="Brand Colours" subtitle="Logo colour options">
      <View style={{ flexDirection: "row", gap: 14, flex: 1 }}>
        {[...c.primary, ...c.secondary].slice(0, 4).map((x, i) => (
          <View key={i} style={{ flex: 1 }}>
            <View style={{ flex: 1, backgroundColor: x.hex, alignItems: "center", justifyContent: "center", borderWidth: lum(x.hex) > 0.9 ? 0.8 : 0, borderColor: "#E2E2E2" }}>
              <LogoImg src={lum(x.hex) > 0.45 ? (ctx.logo.isLight ? ctx.restrict.__monoBlack : ctx.logoOnLight) : ctx.logoOnDark} w={140} h={56} />
            </View>
            <Text style={[s.small, { marginTop: 6 }]}>Logo on {x.name}</Text>
          </View>
        ))}
      </View>
    </Content>
    <Content ctx={ctx} s={s} title="Brand Colours" subtitle="Accessible text pairs (WCAG AA, calculated)">
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {c.textPairs.slice(0, 8).map((p, i) => (
          <View key={i} style={{ width: (PW - M * 2 - 36) / 4 }}>
            <View style={{ height: 92, backgroundColor: p.backgroundHex, padding: 12, justifyContent: "space-between", borderWidth: lum(p.backgroundHex) > 0.9 ? 0.8 : 0, borderColor: "#E2E2E2" }}>
              <Text style={{ fontFamily: t.head, fontSize: 26, color: p.foregroundHex }}>Aa</Text>
              <Text style={{ fontSize: 7.5, color: p.foregroundHex }}>{p.foregroundHex} on {p.backgroundHex}</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6 }}>
              {p.aaNormal ? <Check /> : <Cross />}
              <Text style={{ fontSize: 8.5, marginLeft: 6, fontWeight: 700 }}>{p.ratio}:1 · {p.aaNormal ? "Pass" : p.aaLarge ? "Large text only" : "Fail"}</Text>
            </View>
            <Text style={s.small}>{p.usage}</Text>
          </View>
        ))}
      </View>
      <Text style={[s.small, { position: "absolute", bottom: 0 }]}>RGB, CMYK and contrast ratios are calculated from the HEX values. Confirm CMYK with your printer before production.</Text>
    </Content>
  </>);
}

function Typography({ ctx, s, n }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; n: number }) {
  const { g, t } = ctx; const ty = g.typography;
  const specimen = (label: string, family: string, pdfFamily: string, weights: string[], why: string, dark: boolean) => (
    <Page key={label} size={{ width: PW, height: PH }} style={[s.page, dark ? s.dark : {}]}>
      <Text style={[s.label, dark ? { color: "#FFF" } : {}]}>Font Specifications</Text>
      <Text style={[s.sub, { marginBottom: 20 }, dark ? { color: "#AAA" } : {}]}>{label}</Text>
      <View style={{ flexDirection: "row", flex: 1 }}>
        <View style={{ width: 300, justifyContent: "center" }}>
          <Text style={{ fontFamily: pdfFamily, fontSize: 150, lineHeight: 1.05, color: dark ? "#FFF" : t.ink }}>Aa</Text>
          <Text style={{ fontFamily: pdfFamily, fontSize: 22, marginTop: 14, lineHeight: 1.25, color: dark ? "#FFF" : t.ink }}>{family}</Text>
          <Text style={{ fontSize: 8.5, color: dark ? "#BBB" : "#777", marginTop: 6 }}>Weights: {weights.join(", ")} · Google Fonts</Text>
          <Text style={{ fontSize: 9, color: dark ? "#CCC" : "#555", marginTop: 12, maxWidth: 260 }}>{why}</Text>
        </View>
        <View style={{ flex: 1, justifyContent: "center", paddingLeft: 30 }}>
          {[700, 400, 300].map((w) => (
            <View key={w} style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 7.5, color: dark ? "#AAA" : "#888", marginBottom: 3 }}>{family} {w === 700 ? "Bold" : w === 400 ? "Regular" : "Light"}</Text>
              <Text style={{ fontFamily: pdfFamily, fontWeight: w, fontSize: 15, letterSpacing: 1.2, color: dark ? "#FFF" : t.ink }}>ABCDEFGHIJKLMNOPQRSTUVWXYZ</Text>
              <Text style={{ fontFamily: pdfFamily, fontWeight: w, fontSize: 15, letterSpacing: 1.2, color: dark ? "#FFF" : t.ink }}>abcdefghijklmnopqrstuvwxyz</Text>
              <Text style={{ fontFamily: pdfFamily, fontWeight: w, fontSize: 15, letterSpacing: 1.2, color: dark ? "#FFF" : t.ink }}>1234567890 !@#$%&amp;*()</Text>
            </View>
          ))}
        </View>
      </View>
      <PageNo ctx={ctx} s={s} dark={dark} />
    </Page>
  );
  return (<>
    <Divider ctx={ctx} s={s} n={n} title="Typography" />
    {specimen("Headings and display", ty.heading.family, t.head, ty.heading.weights, ty.heading.why, false)}
    {specimen("Body and sub-headings", ty.body.family, t.body, ty.body.weights, ty.body.why, true)}
    <Content ctx={ctx} s={s} title="Font Specifications" subtitle="Type hierarchy">
      {ty.scale.slice(0, 7).map((x, i) => (
        <View key={i} style={{ flexDirection: "row", alignItems: "center", borderBottomWidth: 0.6, borderBottomColor: "#E6E6E6", paddingVertical: 3 }}>
          <Text style={{ width: 70, fontSize: 8.5, color: "#888" }}>{x.level}</Text>
          <Text style={{ flex: 1, fontFamily: x.font === "heading" ? t.head : t.body, fontSize: Math.min(28, Math.max(8, x.sizePx * 0.45)), lineHeight: 1.2, fontWeight: Number(x.weight) || 400 }}>{g.cover.brandName}</Text>
          <Text style={{ width: 300, fontSize: 7.5, color: "#666" }}>{(x.font === "heading" ? ty.heading.family : ty.body.family)} · {x.weight} · {x.sizePx}px / {x.lineHeight} — {x.usage}</Text>
        </View>
      ))}
      {ty.rules?.length ? <View style={{ marginTop: 10, maxWidth: 760 }}>{ty.rules.slice(0, 3).map((r, i) => <Bullet key={i} color={t.accent}>{r}</Bullet>)}</View> : null}
    </Content>
  </>);
}

function Tonality({ ctx, s, n }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; n: number }) {
  const { g, t } = ctx; const v = g.tonality;
  return (<>
    <Divider ctx={ctx} s={s} n={n} title="Brand Tonality" />
    <Page size={{ width: PW, height: PH }} style={[s.page, s.dark, { justifyContent: "center" }]}>
      <Text style={{ fontSize: 11, fontWeight: 700, color: "#FFF", marginBottom: 20 }}>Content Tonality</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 28 }}>
        {v.voiceTraits.slice(0, 4).map((x, i) => (
          <View key={i} style={{ width: (PW - M * 2 - 28) / 2 }}>
            <Text style={{ fontFamily: t.head, fontSize: 30, lineHeight: 1.2, color: i % 2 ? "#FFFFFF" : t.accent }}>{x.trait}</Text>
            <Text style={{ fontSize: 9.5, color: "#CFCFCF", marginTop: 6, maxWidth: 380 }}>{x.description}</Text>
          </View>
        ))}
      </View>
      <PageNo ctx={ctx} s={s} dark />
    </Page>
    <Content ctx={ctx} s={s} title="Brand Tonality" subtitle="We are / we are not">
      <View style={{ flexDirection: "row", borderBottomWidth: 1.5, borderBottomColor: t.ink, paddingBottom: 6, marginBottom: 4 }}>
        <Text style={{ flex: 1, fontSize: 10, fontWeight: 700 }}>We are</Text><Text style={{ flex: 1, fontSize: 10, fontWeight: 700, color: "#999" }}>We are not</Text>
      </View>
      {v.weAreWeAreNot.slice(0, 7).map((r, i) => (
        <View key={i} style={{ flexDirection: "row", paddingVertical: 9, borderBottomWidth: 0.6, borderBottomColor: "#E6E6E6" }}>
          <Text style={{ flex: 1, fontFamily: t.head, fontSize: 15 }}>{r.weAre}</Text><Text style={{ flex: 1, fontFamily: t.head, fontSize: 15, color: "#A5A5A5" }}>{r.weAreNot}</Text>
        </View>
      ))}
    </Content>
    <Content ctx={ctx} s={s} title="Brand Tonality" subtitle="Tone by channel">
      <View style={{ flexDirection: "row", gap: 14, flex: 1 }}>
        {(["website", "social", "email", "support"] as const).map((c, i) => (
          <View key={c} style={{ flex: 1, backgroundColor: i === 0 ? t.dark : "#F4F4F2", padding: 16 }}>
            <Text style={{ fontFamily: t.head, fontSize: 20, textTransform: "capitalize", color: i === 0 ? t.accent : t.ink, marginBottom: 10 }}>{c}</Text>
            <Text style={{ fontSize: 9.5, lineHeight: 1.6, color: i === 0 ? "#E5E5E5" : "#333" }}>{v.toneByChannel[c]}</Text>
          </View>
        ))}
      </View>
    </Content>
    <Content ctx={ctx} s={s} title="Brand Tonality" subtitle="Writing examples">
      {v.writingExamples.slice(0, 5).map((w, i) => (
        <View key={i} style={{ flexDirection: "row", paddingVertical: 8, borderBottomWidth: 0.6, borderBottomColor: "#E6E6E6", alignItems: "flex-start" }}>
          <View style={{ width: 120, paddingRight: 10 }}><Text style={{ fontSize: 8, color: "#888" }}>{w.context}</Text></View>
          <View style={{ flex: 1, flexDirection: "row", paddingRight: 16 }}><Check /><View style={{ flex: 1, marginLeft: 6 }}><Text style={{ fontSize: 8.5 }}>{w.do}</Text></View></View>
          <View style={{ flex: 1, flexDirection: "row" }}><Cross /><View style={{ flex: 1, marginLeft: 6 }}><Text style={{ fontSize: 8.5, color: "#888" }}>{w.dont}</Text></View></View>
        </View>
      ))}
    </Content>
  </>);
}

function Messaging({ ctx, s, n }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; n: number }) {
  const { g, t } = ctx; const m = g.messaging;
  return (<>
    <Divider ctx={ctx} s={s} n={n} title="Messaging" />
    <Page size={{ width: PW, height: PH }} style={[s.page, { backgroundColor: t.accent, color: on(t.accent), justifyContent: "center", paddingHorizontal: 110 }]}>
      <Text style={{ fontSize: 10, fontWeight: 700, color: on(t.accent), marginBottom: 14 }}>Primary tagline</Text>
      <Text style={{ fontFamily: t.head, fontSize: (m.taglines[0] ?? "").length > 40 ? 38 : 52, lineHeight: 1.12, color: on(t.accent) }}>{m.taglines[0]}</Text>
      <View style={{ marginTop: 34 }}>{m.taglines.slice(1, 4).map((x, i) => <Text key={i} style={{ fontFamily: t.head, fontSize: 15, color: on(t.accent), opacity: 0.75, marginBottom: 4 }}>{x}</Text>)}</View>
      <PageNo ctx={ctx} s={s} dark={lum(t.accent) < 0.45} />
    </Page>
    <Content ctx={ctx} s={s} title="Messaging" subtitle="Elevator pitch and key messages">
      <Text style={{ fontFamily: t.head, fontSize: m.elevatorPitch.length > 420 ? 13 : 17, lineHeight: 1.45, maxWidth: 780, marginBottom: 24 }}>{m.elevatorPitch}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
        {m.keyMessages.slice(0, 4).map((k, i) => (
          <View key={i} style={{ width: (PW - M * 2 - 14) / 2, borderLeftWidth: 2, borderLeftColor: t.accent, paddingLeft: 12, marginBottom: 6 }}>
            <Text style={{ fontSize: 11, fontWeight: 700, marginBottom: 3 }}>{k.message}</Text><Text style={s.small}>{k.proofPoint}</Text>
          </View>
        ))}
      </View>
    </Content>
  </>);
}

function Imagery({ ctx, s, n }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; n: number }) {
  const { g, t } = ctx; const im = g.imagery;
  return (<>
    <Divider ctx={ctx} s={s} n={n} title="Visual Tonality" />
    <Page size={{ width: PW, height: PH }} style={[s.page, s.dark, { padding: 0, flexDirection: "row" }]}>
      <View style={{ width: "50%", position: "relative" }}>
        <Svg width={PW / 2} height={PH}>
          <Defs><LinearGradient id="ph" x1="0" y1="0" x2="1" y2="1"><Stop offset="0%" stopColor={t.accent} stopOpacity={0.9} /><Stop offset="100%" stopColor={t.dark} stopOpacity={1} /></LinearGradient></Defs>
          <Rect x="0" y="0" width={PW / 2} height={PH} fill="url(#ph)" />
          <Circle cx={PW / 4} cy={PH / 2} r={120} fill="#FFFFFF" fillOpacity={0.08} />
          <Circle cx={PW / 4 + 40} cy={PH / 2 - 30} r={46} fill="#FFFFFF" fillOpacity={0.22} />
        </Svg>
        <Text style={{ position: "absolute", left: M, bottom: M, fontSize: 8, color: "#FFFFFF", opacity: 0.8 }}>Mood: {(im.photoSearchTerms ?? []).slice(0, 4).join(" · ")}</Text>
      </View>
      <View style={{ flex: 1, padding: M, justifyContent: "center" }}>
        <Text style={{ fontSize: 11, fontWeight: 700, color: "#FFF", marginBottom: 12 }}>Photography</Text>
        <Text style={{ fontFamily: t.head, fontSize: im.photographyStyle.length > 600 ? 10.5 : im.photographyStyle.length > 350 ? 12.5 : 18, lineHeight: 1.45, color: "#FFF" }}>{im.photographyStyle}</Text>
      </View>
      <PageNo ctx={ctx} s={s} dark />
    </Page>
    <Content ctx={ctx} s={s} title="Visual Tonality" subtitle="Photography do's and don'ts">
      <View style={{ flexDirection: "row", gap: 30 }}>
        <View style={{ flex: 1 }}><View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}><Check /><Text style={{ marginLeft: 6, fontSize: 12, fontWeight: 700 }}>Do</Text></View>{im.dos.slice(0, 6).map((x, i) => <Bullet key={i} color="#16A34A">{x}</Bullet>)}</View>
        <View style={{ flex: 1 }}><View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}><Cross /><Text style={{ marginLeft: 6, fontSize: 12, fontWeight: 700 }}>Don't</Text></View>{im.donts.slice(0, 6).map((x, i) => <Bullet key={i} color="#E11D2E">{x}</Bullet>)}</View>
      </View>
    </Content>
    <Content ctx={ctx} s={s} title="Visual Tonality" subtitle="Iconography">
      <View style={{ flexDirection: "row", gap: 18, marginBottom: 26 }}>
        {ICONS.map((d, i) => (
          <View key={i} style={{ width: 92, height: 92, backgroundColor: i % 2 ? "#F4F4F2" : t.dark, alignItems: "center", justifyContent: "center" }}>
            <Svg width={40} height={40} viewBox="0 0 24 24"><Path d={d} stroke={i % 2 ? t.ink : t.accent} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
          </View>
        ))}
      </View>
      <Text style={[s.body, { maxWidth: 620 }]}>{im.iconography}</Text>
      <Text style={[s.small, { marginTop: 8 }]}>Sample icons drawn in the recommended style and brand colours.</Text>
    </Content>
  </>);
}

function Collaterals({ ctx, s, n }: { ctx: Ctx; s: ReturnType<typeof mkStyles>; n: number }) {
  const { g, t } = ctx; const a = g.applications;
  const card = (front: boolean) => (
    <View style={{ width: 280, height: 160, backgroundColor: front ? t.dark : t.light, borderRadius: 4, padding: 18, justifyContent: front ? "center" : "space-between", alignItems: front ? "center" : "flex-start" }}>
      {front ? <LogoImg src={ctx.logoOnDark} w={150} h={60} /> : (<>
        <LogoImg src={ctx.logoOnLight} w={80} h={30} />
        <View>
          <Text style={{ fontFamily: t.head, fontSize: 13, color: on(t.light) }}>Name Surname</Text>
          <Text style={{ fontSize: 7.5, color: t.accent, marginBottom: 6 }}>Job Title</Text>
          <Text style={{ fontSize: 6.5, color: mute(t.light) }}>+000 00 000 0000 · name@{g.cover.brandName.toLowerCase().replace(/[^a-z0-9]/g, "")}.com</Text>
        </View>
      </>)}
    </View>
  );
  const post = (bg: string, headline: string, sub: string, i: number) => (
    <View key={i} style={{ width: 210, height: 262, backgroundColor: bg, padding: 16, justifyContent: "space-between", borderWidth: lum(bg) > 0.9 ? 0.8 : 0, borderColor: "#E2E2E2" }}>
      <LogoImg src={lum(bg) > 0.45 ? (ctx.logo.isLight ? ctx.restrict.__monoBlack : ctx.logoOnLight) : ctx.logoOnDark} w={70} h={26} />
      <View>
        <Text style={{ fontFamily: t.head, fontSize: headline.length > 60 ? 14 : 19, lineHeight: 1.18, color: on(bg) }}>{headline}</Text>
        <Text style={{ fontSize: 7.5, color: mute(bg), marginTop: 8 }}>{sub}</Text>
      </View>
    </View>
  );
  return (<>
    <Divider ctx={ctx} s={s} n={n} title="Brand Collaterals" />
    <Page size={{ width: PW, height: PH }} style={[s.page, { backgroundColor: "#2A2A2A", justifyContent: "center", alignItems: "center" }]}>
      <View style={{ flexDirection: "row", gap: 40, alignItems: "center" }}>
        <View style={{ transform: "rotate(-6deg)" }}>{card(true)}</View>
        <View style={{ transform: "rotate(4deg)" }}>{card(false)}</View>
      </View>
      <View style={{ position: "absolute", left: M, bottom: M }}>
        <Text style={{ fontSize: 10, fontWeight: 700, color: "#FFF" }}>Brand Collaterals</Text>
        <Text style={{ fontSize: 8, color: "#BBB" }}>Business card design reference · {a.businessCard.notes?.[0] ?? ""}</Text>
      </View>
      <PageNo ctx={ctx} s={s} dark />
    </Page>
    <Content ctx={ctx} s={s} title="Brand Collaterals" subtitle={`Social media · ${a.socialPost.format}`}>
      <View style={{ flexDirection: "row", gap: 22, justifyContent: "center" }}>
        {post(t.dark, g.messaging.taglines[0] ?? g.cover.tagline, g.cover.brandName, 0)}
        {post(t.accent, g.messaging.keyMessages[0]?.message ?? "", g.messaging.keyMessages[0]?.proofPoint ?? "", 1)}
        {post(t.light, g.messaging.keyMessages[1]?.message ?? g.cover.tagline, a.socialPost.exampleCaption.split("\n")[0].slice(0, 90), 2)}
      </View>
      <Text style={[s.small, { marginTop: 14, maxWidth: 820 }]}>{a.socialPost.layout.slice(0, 420)}</Text>
    </Content>
    <Content ctx={ctx} s={s} title="Brand Collaterals" subtitle="Email signature">
      <View style={{ width: 620, alignSelf: "center", borderWidth: 0.8, borderColor: "#DDD", borderRadius: 6 }}>
        <View style={{ flexDirection: "row", gap: 5, padding: 9, borderBottomWidth: 0.8, borderBottomColor: "#EEE" }}>{["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <View key={c} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />)}</View>
        <View style={{ padding: 22 }}>
          {[90, 76, 84].map((w, i) => <View key={i} style={{ width: `${w}%`, height: 6, backgroundColor: "#EFEFEF", borderRadius: 3, marginBottom: 7 }} />)}
          <View style={{ flexDirection: "row", marginTop: 18, paddingTop: 14, borderTopWidth: 0.8, borderTopColor: "#EEE", alignItems: "center" }}>
            <View style={{ padding: 6, marginRight: 14 }}><LogoImg src={ctx.logoOnLight} w={90} h={34} /></View>
            <View style={{ borderLeftWidth: 1.5, borderLeftColor: t.accent, paddingLeft: 12 }}>
              {a.emailSignature.example.split("\n").slice(0, 5).map((l, i) => <Text key={i} style={{ fontSize: i === 0 ? 10 : 8, fontWeight: i === 0 ? 700 : 400, color: i === 0 ? t.ink : "#666" }}>{l}</Text>)}
            </View>
          </View>
        </View>
      </View>
      <Text style={[s.small, { marginTop: 14, alignSelf: "center", maxWidth: 620 }]}>{a.emailSignature.layout.slice(0, 380)}</Text>
    </Content>
    <Page size={{ width: PW, height: PH }} style={[s.page, { backgroundColor: "#3A3530", alignItems: "center", justifyContent: "center" }]}>
      <View style={{ width: 250, height: 354, backgroundColor: "#FFFFFF", padding: 22, transform: "rotate(-3deg)" }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 26 }}>
          <View style={{ padding: 4 }}><LogoImg src={ctx.logoOnLight} w={70} h={26} /></View>
          <Text style={{ fontSize: 5, color: "#999" }}>Date · Reference</Text>
        </View>
        {Array.from({ length: 13 }, (_, i) => <View key={i} style={{ width: i % 4 === 3 ? "60%" : "100%", height: 3.2, backgroundColor: "#ECECEC", marginBottom: 6 }} />)}
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 16, backgroundColor: t.dark, flexDirection: "row" }}><View style={{ width: "30%", backgroundColor: t.accent }} /></View>
      </View>
      <View style={{ position: "absolute", left: M, bottom: M }}>
        <Text style={{ fontSize: 10, fontWeight: 700, color: "#FFF" }}>Brand Collaterals</Text>
        <Text style={{ fontSize: 8, color: "#CCC" }}>Letterhead design reference</Text>
      </View>
      <PageNo ctx={ctx} s={s} dark />
    </Page>
  </>);
}

function Closing({ ctx, s }: { ctx: Ctx; s: ReturnType<typeof mkStyles> }) {
  return (
    <Page size={{ width: PW, height: PH }} style={[s.page, s.dark, { alignItems: "center", justifyContent: "center" }]}>
      <LogoImg src={ctx.logoOnDark} w={200} h={80} />
      <Text style={{ fontFamily: ctx.t.head, fontSize: 14, color: "#FFF", marginTop: 26 }}>{ctx.g.cover.tagline}</Text>
      <Text style={{ fontSize: 7.5, color: "#9A9A9A", marginTop: 60 }}>Brand guideline prepared with Bat Media · batmedia.ae</Text>
      <Text style={{ fontSize: 6.5, color: "#777", marginTop: 6 }}>{ctx.hasRealLogo ? "" : "Logo pages show a placeholder wordmark; apply these rules to the final logo."}</Text>
    </Page>
  );
}

/* ================================================================== */
export async function renderGuidelinePdf(g: Partial<StoredGuideline> & { cover: StoredGuideline["cover"] }, unlocked: SectionKey[], logoPng: Buffer | null) {
  const full = g as StoredGuideline;
  const has = (k: SectionKey) => unlocked.includes(k) && !!full[k];
  const colour = full.colour ?? { primary: [], secondary: [], neutrals: [], usageRatios: [], textPairs: [] };
  const [head, body] = full.typography
    ? await Promise.all([registerGoogleFont(full.typography.heading.family), registerGoogleFont(full.typography.body.family)])
    : ["Helvetica", "Helvetica"];
  const t = deriveTheme(colour as StoredGuideline["colour"], head, body);
  const logo = logoPng ? await prepareLogo(logoPng) : await placeholderWordmark(g.cover.brandName, t.light, full.typography ? fontFile(full.typography.heading.family, 600) : null);
  const logoOnDark = logo.isLight ? logo.original : await logo.mono("#FFFFFF");
  const logoOnLight = logo.isLight ? await logo.mono(t.dark) : logo.original;
  const palette = [...colour.primary, ...colour.secondary, ...colour.neutrals].map((c) => c.hex);
  const restrict: Record<string, Buffer> = has("logoRestrictions") ? await restrictionVisuals(logo, palette, t.dark, t.light) : {};
  restrict.__monoBlack = await logo.mono("#111111");
  restrict.__monoOnAccent = await logo.mono(on(t.accent));

  const ctx: Ctx = { g: full, t, logo, logoOnDark, logoOnLight, hasRealLogo: !!logoPng, restrict, month: new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" }), page: { n: 0 } };
  const s = mkStyles(t);

  const chapters: { title: string; render: (n: number) => React.ReactNode }[] = [];
  if (has("essence")) chapters.push({ title: "Introduction", render: (n) => <Introduction key="i" ctx={ctx} s={s} n={n} withAudience={has("audience")} /> });
  if (has("logoUsage")) chapters.push({ title: "Logo Guide", render: (n) => <LogoGuide key="lg" ctx={ctx} s={s} n={n} /> });
  if (has("logoUsage")) chapters.push({ title: "Brand Usage Guide", render: (n) => <LogoUsage key="lu" ctx={ctx} s={s} n={n} /> });
  if (has("logoRestrictions")) chapters.push({ title: "Brand Usage Restrictions", render: (n) => <LogoRestrictions key="lr" ctx={ctx} s={s} n={n} /> });
  if (has("colour")) chapters.push({ title: "Brand Colours", render: (n) => <Colour key="c" ctx={ctx} s={s} n={n} /> });
  if (has("typography")) chapters.push({ title: "Typography", render: (n) => <Typography key="t" ctx={ctx} s={s} n={n} /> });
  if (has("tonality")) chapters.push({ title: "Brand Tonality", render: (n) => <Tonality key="to" ctx={ctx} s={s} n={n} /> });
  if (has("messaging")) chapters.push({ title: "Messaging", render: (n) => <Messaging key="m" ctx={ctx} s={s} n={n} /> });
  if (has("imagery")) chapters.push({ title: "Visual Tonality", render: (n) => <Imagery key="im" ctx={ctx} s={s} n={n} /> });
  if (has("applications") && has("messaging")) chapters.push({ title: "Brand Collaterals", render: (n) => <Collaterals key="co" ctx={ctx} s={s} n={n} /> });

  const doc = (
    <Document title={`${g.cover.brandName} — Brand Guidelines`} author="Bat Media" creator="Bat Media Brand Kit">
      <Cover ctx={ctx} s={s} />
      <Contents ctx={ctx} s={s} chapters={chapters.map((c) => c.title)} />
      {chapters.map((c, i) => c.render(i + 1))}
      <Closing ctx={ctx} s={s} />
    </Document>
  );
  return renderToBuffer(doc);
}

/** Logo pack for download: PNG versions of the logo. */
export async function logoPack(logoPng: Buffer, darkHex: string) {
  const logo = await prepareLogo(logoPng);
  return {
    "logo-full-colour.png": logo.original,
    "logo-black.png": await logo.mono("#000000"),
    "logo-white.png": await logo.mono("#FFFFFF"),
    "logo-brand-dark.png": await logo.mono(darkHex),
  };
}

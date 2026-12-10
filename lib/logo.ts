import "server-only";
import sharp from "sharp";

/* Logo processing for the guideline: clean cut-out, colour versions and the "don't" examples. */

type Raw = { data: Buffer; width: number; height: number };
const hexRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
};
const lum = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

async function toRaw(png: Buffer): Promise<Raw> {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
const fromRaw = (r: Raw) => sharp(r.data, { raw: { width: r.width, height: r.height, channels: 4 } }).png().toBuffer();

/** If the logo has a solid background (no transparency), cut it out using the corner colour. */
function cutOutBackground(r: Raw) {
  const { data, width, height } = r;
  const px = (x: number, y: number) => (y * width + x) * 4;
  const corners = [px(0, 0), px(width - 1, 0), px(0, height - 1), px(width - 1, height - 1)];
  if (corners.some((i) => data[i + 3] < 250)) return; // already transparent
  const [br, bg, bb] = [0, 1, 2].map((c) => Math.round(corners.reduce((s, i) => s + data[i + c], 0) / 4));
  for (let i = 0; i < data.length; i += 4) {
    const d = Math.max(Math.abs(data[i] - br), Math.abs(data[i + 1] - bg), Math.abs(data[i + 2] - bb));
    data[i + 3] = d < 18 ? 0 : d < 60 ? Math.round(((d - 18) / 42) * 255) : data[i + 3];
  }
}

export type LogoSet = {
  original: Buffer; mono: (hex: string) => Promise<Buffer>;
  width: number; height: number; isLight: boolean; ratio: string;
};

export async function prepareLogo(png: Buffer): Promise<LogoSet> {
  const raw = await toRaw(png);
  cutOutBackground(raw);
  const trimmed = await sharp(await fromRaw(raw)).trim({ threshold: 1 }).png().toBuffer().catch(() => fromRaw(raw));
  const t = await toRaw(trimmed);
  let sum = 0, n = 0;
  for (let i = 0; i < t.data.length; i += 4) if (t.data[i + 3] > 128) { sum += lum(t.data[i], t.data[i + 1], t.data[i + 2]); n++; }
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  const d = g(t.width, t.height) || 1;
  let rw = t.width / d, rh = t.height / d;
  if (rw > 40 || rh > 40) { const s = Math.max(rw, rh) / 20; rw = Math.round(rw / s); rh = Math.round(rh / s); }
  return {
    original: trimmed, width: t.width, height: t.height, isLight: n ? sum / n > 0.7 : false, ratio: `${rh} : ${rw}`,
    async mono(hex) {
      const m = await toRaw(trimmed);
      const [r, gg, b] = hexRgb(hex);
      for (let i = 0; i < m.data.length; i += 4) { m.data[i] = r; m.data[i + 1] = gg; m.data[i + 2] = b; }
      return fromRaw(m);
    },
  };
}

/** Placeholder wordmark when no logo was uploaded - drawn from the brand's heading font outlines when available. */
export async function placeholderWordmark(name: string, hex: string, ttfPath?: string | null) {
  const text = name.replace(/[<&>"']/g, "").slice(0, 28) || "Brand";
  if (ttfPath) {
    try {
      const fontkit: { openSync: (p: string) => any } = await import("fontkit");
      const font = fontkit.openSync(ttfPath);
      const size = 140, scale = size / font.unitsPerEm, baseline = font.ascent * scale + 20;
      const run = font.layout(text);
      let x = 20; const paths: string[] = [];
      run.glyphs.forEach((gl: any, i: number) => {
        const pos = run.positions[i];
        paths.push(gl.path.scale(scale, -scale).translate(x + pos.xOffset * scale, baseline - pos.yOffset * scale).toSVG());
        x += pos.xAdvance * scale + size * 0.01;
      });
      const h = Math.ceil((font.ascent - font.descent) * scale + 40);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(x + 20)}" height="${h}"><path d="${paths.join(" ")}" fill="${hex}"/></svg>`;
      return prepareLogo(await sharp(Buffer.from(svg), { density: 200 }).png().toBuffer());
    } catch (e) { console.warn("[logo] wordmark font fallback", e instanceof Error ? e.message : e); }
  }
  const w = Math.max(600, text.length * 64);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="180"><text x="50%" y="62%" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="120" letter-spacing="-3" fill="${hex}">${text}</text></svg>`;
  return prepareLogo(await sharp(Buffer.from(svg)).png().toBuffer());
}

/* ---------------- "Don't" examples ---------------- */
const pad = (png: Buffer, w: number, h: number, bg = { r: 0, g: 0, b: 0, alpha: 0 }) =>
  sharp(png).resize(w, h, { fit: "contain", background: bg }).png().toBuffer();

export async function restrictionVisuals(logo: LogoSet, palette: string[], darkHex: string, lightHex: string) {
  const [br, bgc, bb] = hexRgb(logo.isLight ? darkHex : lightHex);
  const tileBg = { r: br, g: bgc, b: bb, alpha: 1 };
  const ink = logo.isLight ? "#FFFFFF" : "#111111";
  const W = 900, H = 520, inner = 560;
  const base = await sharp(logo.original).resize(inner, Math.round(H * 0.5), { fit: "inside" }).png().toBuffer();
  const meta = await sharp(base).metadata();
  const bw = meta.width ?? inner, bh = meta.height ?? 200;
  const canvas = (layers: import("sharp").OverlayOptions[], bg = tileBg) =>
    sharp({ create: { width: W, height: H, channels: 4, background: bg } }).composite(layers).png().toBuffer();
  const centre = (w: number, h: number) => ({ left: Math.round((W - w) / 2), top: Math.round((H - h) / 2) });

  // Stretch: distort proportions.
  const sw = Math.min(W - 60, Math.round(bw * 1.55)), sh = Math.round(bh * 0.7);
  const stretched = await sharp(base).resize(sw, sh, { fit: "fill" }).png().toBuffer();
  // Rotate.
  const rotatedImg = await sharp(base).rotate(-16, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const rm = await sharp(rotatedImg).metadata();
  const rotated = await sharp(rotatedImg).resize(Math.min(rm.width!, W - 40), Math.min(rm.height!, H - 40), { fit: "inside" }).png().toBuffer();
  const rmm = await sharp(rotated).metadata();
  // Recolour: an off-brand colour.
  const offBrand = ["#22C55E", "#F97316", "#A855F7", "#EF4444", "#06B6D4"].find((c) => !palette.some((p) => p.toUpperCase() === c)) ?? "#22C55E";
  const recoloured = await sharp(await logo.mono(offBrand)).resize(bw, bh, { fit: "inside" }).png().toBuffer();
  // Effects: heavy drop shadow + glow.
  const shadowSrc = await sharp(await logo.mono(logo.isLight ? "#000000" : "#000000")).resize(bw, bh, { fit: "inside" }).png().toBuffer();
  const shadow = await sharp(shadowSrc).blur(14).png().toBuffer();
  const glow = await sharp(await logo.mono(offBrand)).resize(bw, bh, { fit: "inside" }).blur(22).png().toBuffer();
  // Busy background: loud generated pattern.
  const cols = [...palette, "#FF3D7F", "#FFD23F", "#3DFFB5", "#3D5AFF"].slice(0, 6);
  const shapes = Array.from({ length: 70 }, (_, i) => {
    const c = cols[i % cols.length], x = (i * 137) % W, y = (i * 89) % H, r = 20 + ((i * 53) % 70);
    return i % 3 ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".85"/>` : `<rect x="${x}" y="${y}" width="${r * 2}" height="${r}" fill="${c}" transform="rotate(${i * 23} ${x} ${y})" opacity=".85"/>`;
  }).join("");
  const busyBg = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="${cols[0]}"/>${shapes}</svg>`)).png().toBuffer();
  // Crowd: other elements inside the clear space.
  const crowdSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <text x="${W / 2}" y="${(H - bh) / 2 - 4}" text-anchor="middle" font-family="Helvetica, Arial" font-size="44" font-weight="700" fill="#E11D48">SALE 50% OFF</text>
    <text x="${W / 2}" y="${(H + bh) / 2 + 40}" text-anchor="middle" font-family="Helvetica, Arial" font-size="34" fill="${ink}">Call now · www.example.com</text>
    <circle cx="${(W - bw) / 2 + 10}" cy="${H / 2}" r="34" fill="#FACC15"/></svg>`);

  return {
    stretch: await canvas([{ input: stretched, ...centre(sw, sh) }]),
    rotate: await canvas([{ input: rotated, ...centre(rmm.width!, rmm.height!) }]),
    recolour: await canvas([{ input: recoloured, ...centre(bw, bh) }]),
    effects: await canvas([
      { input: glow, ...centre(bw, bh) },
      { input: shadow, left: centre(bw, bh).left + 18, top: centre(bw, bh).top + 22 },
      { input: base, ...centre(bw, bh) },
    ]),
    "busy-background": await canvas([{ input: busyBg, left: 0, top: 0 }, { input: base, ...centre(bw, bh) }]),
    crowd: await canvas([{ input: base, ...centre(bw, bh) }, { input: crowdSvg, left: 0, top: 0 }]),
  } as Record<string, Buffer>;
}

export { pad };

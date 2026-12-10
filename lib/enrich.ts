import type { EnrichedPair, Guideline, StoredGuideline } from "./schema";

/* Colour maths is done in code, not by the model, so the numbers are always right. */

export function normHex(hex: string) {
  let h = hex.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split("").map((c) => c + c).join("");
  return /^[0-9a-f]{6}$/i.test(h) ? "#" + h.toUpperCase() : null;
}
function rgbOf(hex: string): [number, number, number] {
  const h = (normHex(hex) ?? "#000000").slice(1);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function toCmyk(hex: string) {
  const [r, g, b] = rgbOf(hex).map((v) => v / 255);
  const k = 1 - Math.max(r, g, b);
  if (k >= 1) return "0 / 0 / 0 / 100";
  const c = (1 - r - k) / (1 - k), m = (1 - g - k) / (1 - k), y = (1 - b - k) / (1 - k);
  return [c, m, y, k].map((v) => Math.round(v * 100)).join(" / ");
}
function luminance(hex: string) {
  const [r, g, b] = rgbOf(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;
}

export function enrich(g: Guideline): StoredGuideline {
  const color = (c: { name: string; hex: string; usage: string }) => {
    const hex = normHex(c.hex) ?? c.hex;
    const [r, gg, b] = rgbOf(hex);
    return { ...c, hex, rgb: `${r} / ${gg} / ${b}`, cmyk: toCmyk(hex) };
  };
  const textPairs: EnrichedPair[] = g.colour.textPairs.map((p) => {
    const fg = normHex(p.foregroundHex) ?? p.foregroundHex, bg = normHex(p.backgroundHex) ?? p.backgroundHex;
    const ratio = contrast(fg, bg);
    return { ...p, foregroundHex: fg, backgroundHex: bg, ratio, aaNormal: ratio >= 4.5, aaLarge: ratio >= 3 };
  });
  return {
    ...g,
    colour: {
      ...g.colour,
      primary: g.colour.primary.map(color),
      secondary: g.colour.secondary.map(color),
      neutrals: g.colour.neutrals.map(color),
      textPairs,
    },
  };
}

/** Only safe characters reach a Google Fonts URL. */
export const safeFamily = (f: string) => f.replace(/[^A-Za-z0-9 ]/g, "").trim().slice(0, 60);
export const googleFontsHref = (families: string[]) =>
  "https://fonts.googleapis.com/css2?" +
  [...new Set(families.map(safeFamily).filter(Boolean))].map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@300;400;500;600;700`).join("&") +
  "&display=swap";

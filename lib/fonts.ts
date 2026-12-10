import "server-only";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Font } from "@react-pdf/renderer";
import { safeFamily } from "./enrich";

/**
 * Downloads a Google Font as TTF (Google serves TTF to non-browser clients),
 * caches it on disk and registers it with react-pdf. Falls back to Helvetica.
 */
const cacheDir = path.join(os.tmpdir(), "batmedia-fonts");
const registered = new Map<string, string>();
const files = new Map<string, { weight: number; path: string }[]>();

/** Path of the downloaded TTF closest to the weight (used to draw wordmarks). */
export function fontFile(family: string, weight = 700) {
  const list = files.get(safeFamily(family));
  if (!list?.length) return null;
  return [...list].sort((a, b) => Math.abs(a.weight - weight) - Math.abs(b.weight - weight))[0].path;
}

async function download(url: string) {
  await fs.mkdir(cacheDir, { recursive: true });
  const file = path.join(cacheDir, url.replace(/[^a-z0-9]+/gi, "_").slice(-120));
  try { await fs.access(file); return file; } catch { /* not cached */ }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`font download ${res.status}`);
  await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

async function cssFor(family: string) {
  const fam = encodeURIComponent(family).replace(/%20/g, "+");
  for (const q of [`family=${fam}:ital,wght@0,300;0,400;0,700;1,400`, `family=${fam}:wght@300;400;700`, `family=${fam}:wght@400;700`, `family=${fam}`]) {
    const res = await fetch(`https://fonts.googleapis.com/css2?${q}`);
    if (res.ok) return res.text();
  }
  return null;
}

/** Returns the react-pdf family name to use, or the fallback. */
export async function registerGoogleFont(family: string, fallback = "Helvetica"): Promise<string> {
  const clean = safeFamily(family);
  if (!clean) return fallback;
  if (registered.has(clean)) return registered.get(clean)!;
  try {
    const css = await cssFor(clean);
    if (!css) throw new Error("not on Google Fonts");
    const faces = [...css.matchAll(/@font-face\s*{([^}]+)}/g)].map((m) => m[1]);
    const fonts: { src: string; fontWeight: number; fontStyle: "normal" | "italic" }[] = [];
    for (const f of faces) {
      const url = f.match(/url\((https:[^)]+\.ttf)\)/)?.[1];
      if (!url) continue;
      // Latin subset only (Google may split by unicode-range; the first TTF per weight is the full file).
      const weight = Number(f.match(/font-weight:\s*(\d+)/)?.[1] ?? 400);
      const style = /font-style:\s*italic/.test(f) ? "italic" : "normal";
      if (fonts.some((x) => x.fontWeight === weight && x.fontStyle === style)) continue;
      fonts.push({ src: await download(url), fontWeight: weight, fontStyle: style });
    }
    if (!fonts.length) throw new Error("no TTF faces");
    const name = `BM-${clean}`;
    Font.register({ family: name, fonts });
    files.set(clean, fonts.filter((f) => f.fontStyle === "normal").map((f) => ({ weight: f.fontWeight, path: f.src })));
    registered.set(clean, name);
    return name;
  } catch (e) {
    console.warn("[fonts] using fallback for", clean, e instanceof Error ? e.message : e);
    registered.set(clean, fallback);
    return fallback;
  }
}

// Never hyphenate brand copy mid-word.
Font.registerHyphenationCallback((word) => [word]);

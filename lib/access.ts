import "server-only";
import { getByToken, type GuidelineRow } from "./guidelines";
import { isValidToken } from "./security";
import { FREE_SECTION, SECTIONS, type SectionKey, type StoredGuideline } from "./schema";
import { getTier, tierIncludes } from "./tiers";

export async function loadRow(token: string) {
  return isValidToken(token) ? getByToken(token) : null;
}

/**
 * The single gate for guideline content. Everything rendered or downloaded goes
 * through this: unpaid -> cover + free section only; paid -> the tier's sections.
 * Locked sections are removed from the object, so they never reach the browser.
 */
export function visibleGuideline(row: GuidelineRow) {
  const r = row.result;
  if (!r) return null;
  const tier = row.status === "paid" ? getTier(row.tier) : null;
  const unlocked: SectionKey[] = SECTIONS.map((s) => s.key).filter((k) => (tier ? tierIncludes(tier, k) : k === FREE_SECTION));
  const out: Partial<StoredGuideline> = { cover: r.cover };
  for (const k of unlocked) (out as Record<string, unknown>)[k] = r[k];
  return { data: out, unlocked, tier };
}

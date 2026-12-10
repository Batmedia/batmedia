import type { SectionKey } from "./schema";

export type TierId = "starter" | "pro" | "studio";

export type Tier = {
  id: TierId;
  name: string;
  priceAed: number;
  tagline: string;
  sections: SectionKey[] | "all";
  regenerations: number;
  pdf: boolean;
  highlight?: boolean;
  features: { text: string; included: boolean }[];
  priceEnv: "STRIPE_PRICE_STARTER" | "STRIPE_PRICE_PRO" | "STRIPE_PRICE_STUDIO";
};

/**
 * Pricing is built so the middle tier is the obvious choice:
 * Starter visibly misses the parts people care about (voice, logo rules,
 * real-world applications); Studio is the premium anchor that makes Pro look
 * like the smart buy. Edit features here - the pricing UI renders from this.
 */
export const TIERS: Tier[] = [
  {
    id: "starter",
    name: "Starter",
    priceAed: 99,
    tagline: "The basics, to get going",
    sections: ["essence", "audience", "messaging", "colour", "typography"],
    regenerations: 0,
    pdf: false,
    priceEnv: "STRIPE_PRICE_STARTER",
    features: [
      { text: "Brand essence & positioning", included: true },
      { text: "Audience personas", included: true },
      { text: "Messaging & taglines", included: true },
      { text: "Colour palette & typography", included: true },
      { text: "Tone of voice & writing rules", included: false },
      { text: "Logo usage & restrictions", included: false },
      { text: "Imagery, social, card & email templates", included: false },
      { text: "Agency-style PDF & logo pack", included: false },
    ],
  },
  {
    id: "pro",
    name: "Brand Kit",
    priceAed: 399,
    tagline: "Everything a freelancer needs to stay on-brand",
    sections: "all",
    regenerations: 1,
    pdf: true,
    highlight: true,
    priceEnv: "STRIPE_PRICE_PRO",
    features: [
      { text: "All 10 sections, full guideline", included: true },
      { text: "Tone of voice with do & don't examples", included: true },
      { text: "Logo rules based on your real logo", included: true },
      { text: "Colours with HEX, RGB, CMYK + contrast checks", included: true },
      { text: "Social post, business card & email signature specs", included: true },
      { text: "45+ page agency-style brand guideline PDF", included: true },
      { text: "Logo pack: full colour, black & white PNGs", included: true },
      { text: "1 free section regeneration", included: true },
      { text: "Private link, emailed to you", included: true },
    ],
  },
  {
    id: "studio",
    name: "Studio",
    priceAed: 1099,
    tagline: "Your kit, reviewed and refined by our designers",
    sections: "all",
    regenerations: 3,
    pdf: true,
    priceEnv: "STRIPE_PRICE_STUDIO",
    features: [
      { text: "Everything in Brand Kit", included: true },
      { text: "Reviewed & refined by a Bat Media designer", included: true },
      { text: "30-minute brand call", included: true },
      { text: "3 free section regenerations", included: true },
      { text: "Priority delivery within 3 business days", included: true },
    ],
  },
];

export const getTier = (id: string | null | undefined) => TIERS.find((t) => t.id === id) ?? null;

export function tierIncludes(tier: Tier | null, key: SectionKey) {
  if (!tier) return key === "essence";
  return tier.sections === "all" || tier.sections.includes(key);
}

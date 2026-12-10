import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Intake answers                                                      */
/* ------------------------------------------------------------------ */
const short = (max: number) => z.string().trim().max(max);

export const IntakeSchema = z.object({
  brandName: short(80).min(1, "Brand name is required"),
  industry: short(120).min(1, "Industry is required"),
  offering: short(1200).min(10, "Tell us a bit more about what you sell"),
  audience: short(1200).min(10, "Tell us a bit more about your audience"),
  personality: z.array(short(30).min(1)).min(3, "Pick at least 3 words").max(5, "Pick up to 5 words"),
  competitors: short(600).default(""),
  admiredBrands: short(600).default(""),
  preferredColours: short(300).default(""),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200),
});
export type Intake = z.infer<typeof IntakeSchema>;

/* ------------------------------------------------------------------ */
/* What Claude returns. Kept free of numeric/length constraints so it  */
/* maps 1:1 onto the structured-outputs JSON Schema subset.            */
/* ------------------------------------------------------------------ */
const Color = z.object({
  name: z.string(),
  hex: z.string().describe("#RRGGBB"),
  usage: z.string().describe("Exactly where this colour is used"),
});

export const SectionSchemas = {
  essence: z.object({
    brandStory: z.string().describe("Introduction paragraph: who the brand is and why this guideline exists (3-4 sentences)"),
    mission: z.string(),
    vision: z.string(),
    values: z.array(z.object({ name: z.string(), meaning: z.string(), inPractice: z.string() })),
    positioning: z.string().describe("For [audience] who [need], [brand] is the [category] that [benefit], unlike [alternative]."),
    archetype: z.object({
      primary: z.string().describe("A brand archetype, e.g. The Magician, The Sage, The Explorer"),
      secondary: z.string(),
      description: z.string().describe("How the two archetypes combine in this brand (2-3 sentences)"),
    }),
  }),
  audience: z.object({
    personas: z.array(z.object({
      name: z.string(),
      snapshot: z.string().describe("Age range, role, situation in one line"),
      goals: z.array(z.string()),
      frustrations: z.array(z.string()),
      whereToReachThem: z.array(z.string()),
      quote: z.string(),
    })),
  }),
  tonality: z.object({
    voiceTraits: z.array(z.object({ trait: z.string(), description: z.string() })),
    weAreWeAreNot: z.array(z.object({ weAre: z.string(), weAreNot: z.string() })),
    toneByChannel: z.object({ website: z.string(), social: z.string(), email: z.string(), support: z.string() }),
    writingExamples: z.array(z.object({ context: z.string(), do: z.string(), dont: z.string() })),
  }),
  messaging: z.object({
    taglines: z.array(z.string()),
    elevatorPitch: z.string(),
    keyMessages: z.array(z.object({ message: z.string(), proofPoint: z.string() })),
  }),
  logoUsage: z.object({
    basedOnUploadedLogo: z.boolean(),
    note: z.string().describe("If no logo was uploaded, say clearly that these are rules for a future logo"),
    clearSpace: z.string(),
    minimumSizeDigital: z.string(),
    minimumSizePrint: z.string(),
    approvedBackgrounds: z.array(z.object({ name: z.string(), hex: z.string(), guidance: z.string() })),
    placement: z.object({
      allowed: z.array(z.enum(["top-left", "top-right", "bottom-left", "bottom-right", "centre"])),
      guidance: z.string(),
    }),
    coBranding: z.array(z.string()).describe("Rules for placing the logo next to partner logos"),
    colourVersions: z.array(z.object({
      version: z.enum(["full colour", "mono", "reversed"]),
      description: z.string(),
      whenToUse: z.string(),
    })),
  }),
  logoRestrictions: z.object({
    donts: z.array(z.object({
      type: z.enum(["stretch", "recolour", "rotate", "effects", "crowd", "busy-background", "other"]),
      rule: z.string(),
      reason: z.string(),
    })),
  }),
  colour: z.object({
    primary: z.array(Color),
    secondary: z.array(Color),
    neutrals: z.array(Color),
    usageRatios: z.array(z.object({ name: z.string(), percent: z.number() })),
    textPairs: z.array(z.object({ foregroundHex: z.string(), backgroundHex: z.string(), usage: z.string() })),
  }),
  typography: z.object({
    heading: z.object({ family: z.string().describe("A Google Fonts family name, exactly as listed on fonts.google.com"), weights: z.array(z.string()), why: z.string() }),
    body: z.object({ family: z.string().describe("A Google Fonts family name, exactly as listed on fonts.google.com"), weights: z.array(z.string()), why: z.string() }),
    scale: z.array(z.object({
      level: z.string().describe("e.g. H1, H2, Body, Caption"),
      font: z.enum(["heading", "body"]),
      sizePx: z.number(),
      lineHeight: z.number(),
      weight: z.string(),
      usage: z.string(),
    })),
    rules: z.array(z.string()),
  }),
  imagery: z.object({
    photographyStyle: z.string(),
    dos: z.array(z.string()),
    donts: z.array(z.string()),
    iconography: z.string(),
    photoSearchTerms: z.array(z.string()).describe("4 short stock-photo search phrases that match the photography style"),
  }),
  applications: z.object({
    socialPost: z.object({ format: z.string(), layout: z.string(), exampleCaption: z.string(), notes: z.array(z.string()) }),
    businessCard: z.object({ front: z.string(), back: z.string(), notes: z.array(z.string()) }),
    emailSignature: z.object({ layout: z.string(), example: z.string(), notes: z.array(z.string()) }),
  }),
} as const;

export type SectionKey = keyof typeof SectionSchemas;

export const GuidelineSchema = z.object({
  cover: z.object({ brandName: z.string(), tagline: z.string(), summary: z.string().describe("Two sentences on what this brand stands for") }),
  ...SectionSchemas,
});
export type Guideline = z.infer<typeof GuidelineSchema>;

/* Ordered section list - drives the table of contents, page and PDF. */
export const SECTIONS: { key: SectionKey; title: string; blurb: string }[] = [
  { key: "essence", title: "Brand essence", blurb: "Mission, vision, values and positioning" },
  { key: "audience", title: "Audience", blurb: "Two personas you are building for" },
  { key: "tonality", title: "Brand tonality", blurb: "Voice traits, tone by channel, do & don't" },
  { key: "messaging", title: "Messaging", blurb: "Taglines, elevator pitch, key messages" },
  { key: "logoUsage", title: "Logo usage", blurb: "Clear space, sizes, backgrounds, versions" },
  { key: "logoRestrictions", title: "Logo restrictions", blurb: "What never to do with the logo" },
  { key: "colour", title: "Colour palette", blurb: "HEX, RGB, CMYK, ratios, contrast checks" },
  { key: "typography", title: "Typography", blurb: "Google Fonts, sizes and hierarchy" },
  { key: "imagery", title: "Imagery & iconography", blurb: "Photo direction and icon style" },
  { key: "applications", title: "Applications", blurb: "Social post, business card, email signature" },
];
export const FREE_SECTION: SectionKey = "essence";

/* ------------------------------------------------------------------ */
/* Server-side enrichment added after validation (never from Claude)   */
/* ------------------------------------------------------------------ */
export type EnrichedColor = z.infer<typeof Color> & { rgb: string; cmyk: string };
export type EnrichedPair = { foregroundHex: string; backgroundHex: string; usage: string; ratio: number; aaNormal: boolean; aaLarge: boolean };
export type StoredGuideline = Omit<Guideline, "colour"> & {
  colour: Omit<Guideline["colour"], "primary" | "secondary" | "neutrals" | "textPairs"> & {
    primary: EnrichedColor[]; secondary: EnrichedColor[]; neutrals: EnrichedColor[]; textPairs: EnrichedPair[];
  };
};

import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { GuidelineSchema, SectionSchemas, SECTIONS, type Guideline, type Intake, type SectionKey } from "./schema";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

// Reads ANTHROPIC_API_KEY from the server environment. Never imported by client code.
const client = new Anthropic({ timeout: 10 * 60 * 1000 });

const SYSTEM_PROMPT = `You are a senior brand strategist. Using only the client's answers, write a specific, practical brand guideline. Every rule must be concrete enough for a freelancer to follow without asking questions. No generic filler, no invented facts about the business. Output only valid JSON matching the schema provided.

Guidance for specific fields:
- Personas: exactly 2. Writing examples: exactly 5 do/don't pairs. Tone by channel covers website, social, email and support.
- Colours: give real #RRGGBB values. Provide 1-2 primary, 1-3 secondary and 2-4 neutral colours. Usage ratios should add up to 100. List the text/background pairs the brand will actually use (at least 4); contrast is checked separately in code, so choose pairs you expect to meet WCAG AA.
- Typography: Google Fonts families only, named exactly as on fonts.google.com. Give a full type scale from H1 to caption with pixel sizes.
- Logo sections: if a logo image is attached, base clear space, minimum sizes, backgrounds, colour versions and restrictions on that actual logo and its colours, and set basedOnUploadedLogo to true. If no logo is attached, set basedOnUploadedLogo to false and write the logo sections as rules for a future logo, saying so clearly in the note.
- Logo restrictions: give exactly one rule for each type (stretch, recolour, rotate, effects, crowd, busy-background), plus up to 3 "other" rules, each with a one-line reason.
- Brand archetype: choose two classic brand archetypes that genuinely fit the answers.
- Where the client's answers do not give you a fact (prices, locations, years, awards), do not invent one.`;

export type LogoInput = { base64: string; mediaType: "image/png" };

function intakeText(intake: Intake) {
  const { email: _email, ...answers } = intake; // the email is never sent to the model
  return `Client answers (JSON):\n${JSON.stringify(answers, null, 2)}`;
}

function userContent(intake: Intake, logo: LogoInput | null, task: string): Anthropic.Beta.BetaContentBlockParam[] {
  const blocks: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (logo) {
    blocks.push({ type: "image", source: { type: "base64", media_type: logo.mediaType, data: logo.base64 } });
    blocks.push({ type: "text", text: "The image above is the client's current logo." });
  }
  blocks.push({ type: "text", text: `${intakeText(intake)}\n\n${task}` });
  return blocks;
}

export class GenerationError extends Error {}

/** One call with structured outputs, then strict local validation. Retries once on invalid output. */
async function callStructured<T extends z.ZodType>(schema: T, content: Anthropic.Beta.BetaContentBlockParam[], maxTokens: number): Promise<z.infer<T>> {
  let lastError = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    const msg = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: maxTokens,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default", // a declined request is re-run on Anthropic's recommended fallback model
        system: SYSTEM_PROMPT,
        output_config: { effort: "high", format: betaZodOutputFormat(schema) },
        messages: [{ role: "user", content: attempt === 1 ? content : [...content, { type: "text", text: `Your previous output failed validation (${lastError}). Return JSON that matches the schema exactly.` }] }],
      })
      .finalMessage();

    if (msg.stop_reason === "refusal") throw new GenerationError("The request was declined. Please rephrase your answers and try again.");
    if (msg.stop_reason === "max_tokens") { lastError = "output was cut off"; continue; }

    const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    try {
      const parsed = schema.safeParse(JSON.parse(text));
      if (parsed.success) return parsed.data;
      lastError = parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    } catch {
      lastError = "invalid JSON";
    }
  }
  throw new GenerationError(`Could not produce a valid guideline (${lastError}).`);
}

/*
 * The full guideline schema is too large to compile as one structured-output grammar,
 * so it is generated in parts: verbal + identity in parallel, then applications,
 * which sees both so imagery, social post, card and signature use the real voice, colours and fonts.
 */
const pick = <K extends keyof typeof SectionSchemas>(keys: K[]) => Object.fromEntries(keys.map((k) => [k, SectionSchemas[k]])) as Pick<typeof SectionSchemas, K>;
const VerbalSchema = GuidelineSchema.pick({ cover: true, essence: true, audience: true, messaging: true, tonality: true });
const VisualSchema = z.object(pick(["colour", "typography"]));
const LogoSchema = z.object(pick(["logoUsage", "logoRestrictions"]));
const ApplySchema = z.object(pick(["imagery", "applications"]));
const titles = (keys: string[]) => keys.map((k) => SECTIONS.find((s) => s.key === k)?.title ?? k).join(", ");

export async function generateGuideline(intake: Intake, logo: LogoInput | null): Promise<Guideline> {
  const part = (keys: string[], extra = "") =>
    `Write only these parts of the brand guideline: ${keys.includes("cover") ? "cover, " : ""}${titles(keys.filter((k) => k !== "cover"))}. The other sections are written separately from the same answers.${extra}`;
  // Stage 1: words and visual identity in parallel.
  const [verbal, visual] = await Promise.all([
    callStructured(VerbalSchema, userContent(intake, logo, part(["cover", "essence", "audience", "messaging", "tonality"])), 32000),
    callStructured(VisualSchema, userContent(intake, logo, part(["colour", "typography"])), 24000),
  ]);
  // Stage 2: everything that must match the palette, fonts and voice.
  const context = `\n\nUse the brand's existing voice and visual identity so everything is consistent:\n${JSON.stringify({ cover: verbal.cover, essence: verbal.essence, tonality: verbal.tonality, colour: visual.colour, typography: visual.typography })}`;
  const [logoRules, apply] = await Promise.all([
    callStructured(LogoSchema, userContent(intake, logo, part(["logoUsage", "logoRestrictions"], context)), 20000),
    callStructured(ApplySchema, userContent(intake, logo, part(["imagery", "applications"], context)), 16000),
  ]);
  const merged = GuidelineSchema.safeParse({ ...verbal, ...visual, ...logoRules, ...apply });
  if (!merged.success) throw new GenerationError("Could not assemble the guideline. Please try again.");
  return merged.data;
}

export async function regenerateSection(intake: Intake, logo: LogoInput | null, current: Guideline, key: SectionKey, feedback: string) {
  const title = SECTIONS.find((s) => s.key === key)?.title ?? key;
  const others = Object.fromEntries(Object.entries(current).filter(([k]) => k !== key));
  const task = `Here is the rest of the existing guideline, for consistency:\n${JSON.stringify(others)}\n\nRewrite only the "${title}" section with a fresh take.${feedback ? ` Client feedback for this rewrite: ${feedback.slice(0, 500)}` : ""}`;
  return callStructured(SectionSchemas[key] as z.ZodType, userContent(intake, logo, task), 16000);
}

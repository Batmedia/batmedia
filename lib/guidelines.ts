import "server-only";
import { repo, type Raw } from "./repo";
import { enrich } from "./enrich";
import { generateGuideline, GenerationError, type LogoInput } from "./claude";
import { IntakeSchema, type Intake, type StoredGuideline } from "./schema";

export type Status = "generating" | "unpaid" | "paid" | "failed";
export type GuidelineRow = Omit<Raw, "status" | "inputs" | "result"> & { status: Status; inputs: Intake; result: StoredGuideline | null };

const mapRow = (r: Raw | null): GuidelineRow | null =>
  r ? { ...r, status: r.status as Status, inputs: IntakeSchema.parse(r.inputs), result: (r.result as StoredGuideline) ?? null } : null;

export const getByToken = async (token: string) => mapRow(await (await repo()).findBy("token", token));
export const getById = async (id: string) => mapRow(await (await repo()).findBy("id", id));

/** Unpaid previews (generating or ready) already created by this email or IP. */
export const countFreePreviews = async (emailHash: string, ipHash: string) => (await repo()).countFree(emailHash, ipHash);

export async function createGuideline(p: { id: string; token: string; intake: Intake; emailHash: string; ipHash: string; logoPng: Buffer | null }) {
  const r = await repo();
  if (p.logoPng) await r.putLogo(p.id, p.logoPng);
  await r.insert({ id: p.id, token: p.token, email: p.intake.email, emailHash: p.emailHash, ipHash: p.ipHash, inputs: p.intake, hasLogo: !!p.logoPng });
}

export async function getLogoPng(row: Pick<GuidelineRow, "id" | "hasLogo">) {
  return row.hasLogo ? (await repo()).getLogo(row.id) : null;
}
export async function readLogo(row: Pick<GuidelineRow, "id" | "hasLogo">): Promise<LogoInput | null> {
  const png = await getLogoPng(row);
  return png ? { base64: png.toString("base64"), mediaType: "image/png" } : null;
}

/** Runs after the HTTP response is sent (see `after()` in the route). */
export async function runGeneration(id: string) {
  const r = await repo();
  const row = await getById(id);
  if (!row) return;
  try {
    const result = enrich(await generateGuideline(row.inputs, await readLogo(row)));
    await r.setGenerated(id, result);
  } catch (e) {
    console.error("[guideline] generation failed", id, e);
    await r.setFailed(id, e instanceof GenerationError ? e.message : "Something went wrong while generating. Please try again.");
  }
}

export const saveResult = async (id: string, result: StoredGuideline, regenUsed: number) => (await repo()).saveResult(id, result, regenUsed);

/** Called only from the verified Stripe webhook. True the first time a guideline is marked paid. */
export const markPaid = async (id: string, tier: string, sessionId: string) => (await repo()).markPaid(id, tier, sessionId);
export const logStripeEvent = async (eventId: string) => (await repo()).logStripeEvent(eventId);

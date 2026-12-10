import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { db } from "./db";

/**
 * Storage backend, picked from DATABASE_URL:
 *   mongodb+srv://... or mongodb://...  -> MongoDB Atlas (guidelines, logos, stripe_events collections)
 *   mysql://...                         -> MySQL
 *   file:./data/dev.db                  -> SQLite (local development)
 */
export type Raw = {
  id: string; token: string; email: string; status: string; tier: string | null;
  inputs: unknown; hasLogo: boolean; result: unknown | null; error: string | null;
  regenUsed: number; createdAt: number; paidAt: number | null;
};
export type NewRow = { id: string; token: string; email: string; emailHash: string; ipHash: string; inputs: unknown; hasLogo: boolean };

export interface Repo {
  insert(r: NewRow): Promise<void>;
  findBy(field: "token" | "id", value: string): Promise<Raw | null>;
  countFree(emailHash: string, ipHash: string): Promise<number>;
  setGenerated(id: string, result: unknown): Promise<void>;
  setFailed(id: string, error: string): Promise<void>;
  saveResult(id: string, result: unknown, regenUsed: number): Promise<void>;
  markPaid(id: string, tier: string, sessionId: string): Promise<boolean>;
  logStripeEvent(eventId: string): Promise<void>;
  putLogo(id: string, png: Buffer): Promise<void>;
  getLogo(id: string): Promise<Buffer | null>;
}

/* ------------------------------ MongoDB ------------------------------ */
async function mongoRepo(url: string): Promise<Repo> {
  const { MongoClient, Binary } = await import("mongodb");
  const client = new MongoClient(url, { appName: "batmedia-brand-kit", maxPoolSize: 10 });
  await client.connect();
  const dbName = process.env.MONGODB_DB || "batmedia";
  const database = client.db(dbName);
  type Doc = Omit<Raw, "id"> & { _id: string; emailHash: string; ipHash: string; stripeSessionId?: string };
  const guidelines = database.collection<Doc>("guidelines");
  const logos = database.collection<{ _id: string; png: InstanceType<typeof Binary>; createdAt: number }>("logos");
  const events = database.collection<{ _id: string; createdAt: number }>("stripe_events");
  await Promise.all([
    guidelines.createIndex({ token: 1 }, { unique: true }),
    guidelines.createIndex({ emailHash: 1, status: 1 }),
    guidelines.createIndex({ ipHash: 1, status: 1 }),
  ]);
  const toRaw = (d: Doc | null): Raw | null => (d ? {
    id: d._id, token: d.token, email: d.email, status: d.status, tier: d.tier ?? null, inputs: d.inputs,
    hasLogo: !!d.hasLogo, result: d.result ?? null, error: d.error ?? null, regenUsed: d.regenUsed ?? 0,
    createdAt: d.createdAt, paidAt: d.paidAt ?? null,
  } : null);
  return {
    async insert(r) {
      await guidelines.insertOne({ _id: r.id, token: r.token, email: r.email, emailHash: r.emailHash, ipHash: r.ipHash, status: "generating",
        tier: null, inputs: r.inputs, hasLogo: r.hasLogo, result: null, error: null, regenUsed: 0, createdAt: Date.now(), paidAt: null });
    },
    async findBy(field, value) { return toRaw(await guidelines.findOne(field === "id" ? { _id: value } : { token: value })); },
    async countFree(emailHash, ipHash) {
      return guidelines.countDocuments({ status: { $in: ["generating", "unpaid"] }, $or: [{ emailHash }, { ipHash }] });
    },
    async setGenerated(id, result) { await guidelines.updateOne({ _id: id, status: "generating" }, { $set: { status: "unpaid", result, error: null } }); },
    async setFailed(id, error) { await guidelines.updateOne({ _id: id }, { $set: { status: "failed", error } }); },
    async saveResult(id, result, regenUsed) { await guidelines.updateOne({ _id: id }, { $set: { result, regenUsed } }); },
    async markPaid(id, tier, sessionId) {
      const res = await guidelines.updateOne({ _id: id, status: "unpaid" }, { $set: { status: "paid", tier, stripeSessionId: sessionId, paidAt: Date.now() } });
      return res.modifiedCount > 0;
    },
    async logStripeEvent(eventId) { await events.updateOne({ _id: eventId }, { $setOnInsert: { createdAt: Date.now() } }, { upsert: true }); },
    async putLogo(id, png) { await logos.updateOne({ _id: id }, { $set: { png: new Binary(png), createdAt: Date.now() } }, { upsert: true }); },
    async getLogo(id) { const d = await logos.findOne({ _id: id }); return d ? Buffer.from(d.png.buffer) : null; },
  };
}

/* --------------------------- SQL (MySQL / SQLite) --------------------------- */
const uploadDir = () => path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./data/uploads");
const logoFile = (id: string) => path.join(uploadDir(), `${id}.png`);

function sqlRepo(): Repo {
  const toRaw = (r: Record<string, unknown> | undefined): Raw | null => (r ? {
    id: String(r.id), token: String(r.token), email: String(r.email), status: String(r.status), tier: (r.tier as string) ?? null,
    inputs: JSON.parse(String(r.inputs)), hasLogo: Number(r.has_logo) === 1, result: r.result ? JSON.parse(String(r.result)) : null,
    error: (r.error as string) ?? null, regenUsed: Number(r.regen_used ?? 0), createdAt: Number(r.created_at),
    paidAt: r.paid_at == null ? null : Number(r.paid_at),
  } : null);
  return {
    async insert(r) {
      await (await db()).run(
        `INSERT INTO guidelines (id, token, email, email_hash, ip_hash, status, inputs, has_logo, created_at) VALUES (?, ?, ?, ?, ?, 'generating', ?, ?, ?)`,
        [r.id, r.token, r.email, r.emailHash, r.ipHash, JSON.stringify(r.inputs), r.hasLogo ? 1 : 0, Date.now()]);
    },
    async findBy(field, value) {
      const rows = await (await db()).all(`SELECT * FROM guidelines WHERE ${field === "id" ? "id" : "token"} = ?`, [value]);
      return toRaw(rows[0]);
    },
    async countFree(emailHash, ipHash) {
      const rows = await (await db()).all<{ n: number }>(
        "SELECT COUNT(*) AS n FROM guidelines WHERE status IN ('generating', 'unpaid') AND (email_hash = ? OR ip_hash = ?)", [emailHash, ipHash]);
      return Number(rows[0]?.n ?? 0);
    },
    async setGenerated(id, result) { await (await db()).run("UPDATE guidelines SET status = 'unpaid', result = ?, error = NULL WHERE id = ? AND status = 'generating'", [JSON.stringify(result), id]); },
    async setFailed(id, error) { await (await db()).run("UPDATE guidelines SET status = 'failed', error = ? WHERE id = ?", [error, id]); },
    async saveResult(id, result, regenUsed) { await (await db()).run("UPDATE guidelines SET result = ?, regen_used = ? WHERE id = ?", [JSON.stringify(result), regenUsed, id]); },
    async markPaid(id, tier, sessionId) {
      const res = await (await db()).run("UPDATE guidelines SET status = 'paid', tier = ?, stripe_session_id = ?, paid_at = ? WHERE id = ? AND status = 'unpaid'", [tier, sessionId, Date.now(), id]);
      return res.changes > 0;
    },
    async logStripeEvent(eventId) {
      const d = await db();
      if ((await d.all("SELECT id FROM stripe_events WHERE id = ?", [eventId])).length) return;
      await d.run("INSERT INTO stripe_events (id, created_at) VALUES (?, ?)", [eventId, Date.now()]).catch(() => {});
    },
    async putLogo(id, png) { await fs.mkdir(uploadDir(), { recursive: true }); await fs.writeFile(logoFile(id), png); },
    async getLogo(id) { return fs.readFile(logoFile(id)).catch(() => null); },
  };
}

const g = globalThis as unknown as { __bmrepo?: Promise<Repo> };
export function repo(): Promise<Repo> {
  if (!g.__bmrepo) {
    const url = process.env.DATABASE_URL || "file:./data/dev.db";
    g.__bmrepo = /^mongodb(\+srv)?:\/\//.test(url) ? mongoRepo(url) : Promise.resolve(sqlRepo());
    g.__bmrepo.catch(() => { g.__bmrepo = undefined; }); // retry the connection on the next request
  }
  return g.__bmrepo;
}

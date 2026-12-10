import "server-only";
import crypto from "node:crypto";

function secret() {
  const s = process.env.LINK_SECRET;
  if (!s || s.length < 16) throw new Error("LINK_SECRET is not set (use a long random string)");
  return s;
}

/** Unguessable token used in the private preview/guideline URLs. */
export const newToken = () => crypto.randomBytes(24).toString("base64url");
export const newId = () => crypto.randomUUID();

/** Keyed hash so raw IPs are never stored. */
export const hashValue = (v: string) => crypto.createHmac("sha256", secret()).update(v).digest("hex");

export function clientIp(headers: Headers) {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return headers.get("x-real-ip") || "unknown";
}

export const isValidToken = (t: string) => /^[A-Za-z0-9_-]{20,64}$/.test(t);

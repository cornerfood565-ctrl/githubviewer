import crypto from "crypto";
import { env } from "./env";

const KEY = crypto.createHash("sha256").update(env.sessionSecret + "::gpi-encryption").digest();

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", KEY, iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:${iv.toString("base64")}:${tag.toString("base64")}:${body.toString("base64")}`;
}
export function decryptSecret(stored: string | null): string | null {
  if (!stored) return null;
  if (!stored.startsWith("enc:")) return null; // never trust legacy plaintext
  try {
    const [, ivB64, tagB64, bodyB64] = stored.split(":");
    const decipher = crypto.createDecipheriv("aes-256-gcm", KEY, Buffer.from(ivB64, "base64"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(bodyB64, "base64")), decipher.final()]).toString("utf8");
  } catch { return null; }
}
export function maskWebhook(url: string | null): string | null {
  if (!url) return null;
  const parts = url.split("/");
  return parts.length >= 7 ? `${parts.slice(0, 5).join("/")}…/${parts[6]?.slice(0, 4)}••••` : "•••• (configured)";
}
export function hashPassword(password: string, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { hash, salt };
}
export function verifyPassword(password: string, salt: string, hash: string) {
  try { return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(crypto.scryptSync(password, salt, 64).toString("hex"), "hex")); }
  catch { return false; }
}
export function signToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString("base64url");
  const sig = crypto.createHmac("sha256", env.sessionSecret).update(body).digest("base64url");
  return `${body}.${sig}`;
}
export function verifyToken(token: string): Record<string, unknown> | null {
  try {
    const [body, sig] = token.split(".");
    const expected = crypto.createHmac("sha256", env.sessionSecret).update(body).digest("base64url");
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch { return null; }
}
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString("hex");
export const uid = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();

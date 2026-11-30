import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "./env";

/** 256-bit random token, URL-safe. */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Tokens are stored hashed: a database leak does not expose usable links. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Keyed hash used for rate-limit keys (no raw IP or email is ever stored). */
export function keyedHash(value: string): string {
  return createHmac("sha256", env().APP_SECRET).update(value).digest("base64url").slice(0, 32);
}

function sign(payload: string): string {
  return createHmac("sha256", env().APP_SECRET).update(payload).digest("base64url");
}

/** Stateless signed token: `<payload>.<signature>` with an expiry (seconds). */
export function createSignedToken(data: string, ttlSeconds: number): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = Buffer.from(`${data}|${exp}`).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySignedToken(token: string): string | null {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  const decoded = Buffer.from(payload, "base64url").toString();
  const separator = decoded.lastIndexOf("|");
  if (separator < 0) return null;
  const exp = Number(decoded.slice(separator + 1));
  if (!Number.isFinite(exp) || exp < Date.now() / 1000) return null;
  return decoded.slice(0, separator);
}

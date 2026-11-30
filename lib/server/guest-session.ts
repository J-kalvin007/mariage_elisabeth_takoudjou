import "server-only";
import { and, eq, gt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { generateToken, hashToken } from "./crypto";
import { db, schema } from "./db";
import { isProduction } from "./env";

/** `__Host-` prefix: cookie bound to this exact host, HTTPS only, path "/". */
export const GUEST_COOKIE = isProduction ? "__Host-wedding-guest" : "wedding-guest";

/** Personal links stay valid until ~6 months after the ceremony. */
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 200;

export type GuestIdentity = {
  id: string;
  email: string;
  displayName: string | null;
  maxCompanions: number;
};

export async function issueAccessToken(guestId: string): Promise<string> {
  const token = generateToken();
  await db()
    .insert(schema.accessTokens)
    .values({ guestId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS) });
  return token;
}

/** Resolves a raw personal token to its guest (or null if unknown / expired). */
export async function guestFromToken(token: string, touch = false): Promise<GuestIdentity | null> {
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return null;
  const [row] = await db()
    .select({
      tokenId: schema.accessTokens.id,
      id: schema.guests.id,
      email: schema.guests.email,
      displayName: schema.guests.displayName,
      maxCompanions: schema.guests.maxCompanions,
    })
    .from(schema.accessTokens)
    .innerJoin(schema.guests, eq(schema.guests.id, schema.accessTokens.guestId))
    .where(and(eq(schema.accessTokens.tokenHash, hashToken(token)), gt(schema.accessTokens.expiresAt, sql`now()`)))
    .limit(1);
  if (!row) return null;
  if (touch) {
    await db()
      .update(schema.accessTokens)
      .set({ lastUsedAt: sql`now()`, useCount: sql`${schema.accessTokens.useCount} + 1` })
      .where(eq(schema.accessTokens.id, row.tokenId));
  }
  return { id: row.id, email: row.email, displayName: row.displayName, maxCompanions: row.maxCompanions };
}

export async function setGuestCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(GUEST_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(TOKEN_TTL_MS / 1000),
  });
}

export async function clearGuestCookie(): Promise<void> {
  (await cookies()).delete(GUEST_COOKIE);
}

/** Current guest from the HttpOnly cookie. Request-time only (wrap in Suspense). */
export async function currentGuest(): Promise<GuestIdentity | null> {
  const token = (await cookies()).get(GUEST_COOKIE)?.value;
  if (!token) return null;
  return guestFromToken(token);
}

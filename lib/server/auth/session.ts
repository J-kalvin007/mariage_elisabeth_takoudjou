import "server-only";
import { and, eq, gt, lt, or, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ADMIN_COOKIE } from "@/lib/cookies";
import { audit } from "../audit";
import { generateToken, hashToken } from "../crypto";
import { db, schema } from "../db";
import { isProduction } from "../env";
import { rateLimit } from "../rate-limit";
import { verifyPassword } from "./password";


const ABSOLUTE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 jours
const IDLE_TTL_MS = 1000 * 60 * 60 * 8; // 8 heures d'inactivité
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 1000 * 60 * 15;

export type AdminIdentity = { id: string; email: string; sessionId: string };

export type LoginOutcome = { ok: true } | { ok: false; reason: "invalid" | "rate_limited" | "locked" };

export async function login(email: string, password: string, ip: string): Promise<LoginOutcome> {
  const ipLimit = await rateLimit("login-ip", ip, 20, 60 * 15);
  const accountLimit = await rateLimit("login-account", email, 10, 60 * 15);
  if (!ipLimit.allowed || !accountLimit.allowed) return { ok: false, reason: "rate_limited" };

  const admin = await db().query.admins.findFirst({ where: eq(schema.admins.email, email) });
  // Always run the hash verification, even for unknown accounts (constant timing).
  const valid = await verifyPassword(admin?.passwordHash ?? null, password);

  if (!admin) return { ok: false, reason: "invalid" };
  if (admin.lockedUntil && admin.lockedUntil.getTime() > Date.now()) return { ok: false, reason: "locked" };

  if (!valid) {
    const attempts = admin.failedAttempts + 1;
    await db()
      .update(schema.admins)
      .set({
        failedAttempts: attempts >= MAX_FAILED_ATTEMPTS ? 0 : attempts,
        lockedUntil: attempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCK_DURATION_MS) : admin.lockedUntil,
      })
      .where(eq(schema.admins.id, admin.id));
    await audit(admin.id, attempts >= MAX_FAILED_ATTEMPTS ? "auth.locked" : "auth.failed");
    return { ok: false, reason: attempts >= MAX_FAILED_ATTEMPTS ? "locked" : "invalid" };
  }

  const token = generateToken();
  await db()
    .insert(schema.adminSessions)
    .values({ adminId: admin.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + ABSOLUTE_TTL_MS) });
  await db()
    .update(schema.admins)
    .set({ failedAttempts: 0, lockedUntil: null, lastLoginAt: sql`now()` })
    .where(eq(schema.admins.id, admin.id));
  // Housekeeping: drop expired sessions of this admin.
  await db()
    .delete(schema.adminSessions)
    .where(and(eq(schema.adminSessions.adminId, admin.id), lt(schema.adminSessions.expiresAt, sql`now()`)));
  await audit(admin.id, "auth.login");

  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: "/",
    maxAge: Math.floor(ABSOLUTE_TTL_MS / 1000),
  });
  return { ok: true };
}

/** Validates the session cookie. Request-time only. */
export async function currentAdmin(): Promise<AdminIdentity | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  // Session expiry depends on the clock: never evaluate it during a prerender.
  await connection();
  const idleLimit = new Date(Date.now() - IDLE_TTL_MS);
  const [row] = await db()
    .select({
      sessionId: schema.adminSessions.id,
      lastSeenAt: schema.adminSessions.lastSeenAt,
      id: schema.admins.id,
      email: schema.admins.email,
    })
    .from(schema.adminSessions)
    .innerJoin(schema.admins, eq(schema.admins.id, schema.adminSessions.adminId))
    .where(
      and(
        eq(schema.adminSessions.tokenHash, hashToken(token)),
        gt(schema.adminSessions.expiresAt, sql`now()`),
        gt(schema.adminSessions.lastSeenAt, idleLimit),
      ),
    )
    .limit(1);
  if (!row) return null;
  // Sliding idle window, refreshed at most once a minute.
  if (Date.now() - row.lastSeenAt.getTime() > 60_000) {
    await db().update(schema.adminSessions).set({ lastSeenAt: sql`now()` }).where(eq(schema.adminSessions.id, row.sessionId));
  }
  return { id: row.id, email: row.email, sessionId: row.sessionId };
}

/**
 * Data Access Layer guard: every admin page, action and route handler calls it.
 * The proxy redirect is only an optimistic convenience.
 */
export async function requireAdmin(): Promise<AdminIdentity> {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function logout(scope: "current" | "all"): Promise<void> {
  const admin = await currentAdmin();
  const store = await cookies();
  if (admin) {
    await db()
      .delete(schema.adminSessions)
      .where(
        scope === "all"
          ? eq(schema.adminSessions.adminId, admin.id)
          : or(eq(schema.adminSessions.id, admin.sessionId), lt(schema.adminSessions.expiresAt, sql`now()`)),
      );
    await audit(admin.id, scope === "all" ? "auth.logout_all" : "auth.logout");
  }
  store.delete(ADMIN_COOKIE);
}

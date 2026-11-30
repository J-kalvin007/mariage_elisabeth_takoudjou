import "server-only";
import { sql } from "drizzle-orm";
import { keyedHash } from "./crypto";
import { db } from "./db";

export type RateLimitResult = { allowed: boolean; remaining: number; retryAfterSeconds: number };

/**
 * Fixed-window rate limiter stored in PostgreSQL (works across serverless
 * instances, no extra service). The upsert is atomic.
 */
export async function rateLimit(scope: string, identifier: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  const key = `${scope}:${keyedHash(identifier)}`;
  const rows = await db().execute<{ count: number; reset_at: Date | string }>(sql`
    insert into rate_limits (key, count, reset_at)
    values (${key}, 1, now() + make_interval(secs => ${windowSeconds}))
    on conflict (key) do update set
      count = case when rate_limits.reset_at < now() then 1 else rate_limits.count + 1 end,
      reset_at = case when rate_limits.reset_at < now() then now() + make_interval(secs => ${windowSeconds}) else rate_limits.reset_at end
    returning count, reset_at
  `);
  const row = rows[0];
  const count = Number(row?.count ?? 1);
  const resetAt = new Date(row?.reset_at ?? Date.now());
  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: Math.max(0, Math.ceil((resetAt.getTime() - Date.now()) / 1000)),
  };
}

/** Housekeeping, called opportunistically (cheap). */
export async function purgeExpiredRateLimits(): Promise<void> {
  await db().execute(sql`delete from rate_limits where reset_at < now() - interval '1 day'`);
}

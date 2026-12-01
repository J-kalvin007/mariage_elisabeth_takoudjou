/**
 * Persistence of captured errors. No `server-only` import chain here other than
 * what instrumentation can load: it must work from `onRequestError`.
 * Never throws: if the database is the failing part, the console keeps a trace.
 */
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { sanitize, sanitizePath } from "@/lib/errors/sanitize";
import { db, schema } from "./db";

/** Distinct errors kept; the oldest are discarded. */
const MAX_ROWS = 300;

export type CapturedError = {
  source: string;
  message: string;
  path?: string | null;
  digest?: string | null;
  stack?: string | null;
};

export async function recordError(input: CapturedError): Promise<void> {
  const message = sanitize(input.message || "Erreur sans message");
  const path = input.path ? sanitizePath(input.path) : null;
  const source = input.source.slice(0, 40);
  // Identical errors are grouped and counted rather than duplicated.
  const fingerprint = createHash("sha256").update(`${source}|${message}|${path}`).digest("hex");
  try {
    await db()
      .insert(schema.errorEvents)
      .values({
        fingerprint,
        source,
        message,
        path,
        digest: input.digest?.slice(0, 80) ?? null,
        stack: input.stack ? sanitize(input.stack, 2000) : null,
      })
      .onConflictDoUpdate({
        target: schema.errorEvents.fingerprint,
        set: { count: sql`${schema.errorEvents.count} + 1`, lastSeenAt: sql`now()`, digest: sql`excluded.digest` },
      });
    await db().execute(
      sql`delete from error_events where id in (select id from error_events order by last_seen_at desc offset ${MAX_ROWS})`,
    );
  } catch {
    console.error(`[erreur non enregistrée] ${source} ${path ?? ""} : ${message}`);
  }
}

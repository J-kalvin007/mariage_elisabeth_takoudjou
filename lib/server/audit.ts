import "server-only";
import { db, schema } from "./db";

/** Records a significant administrative operation (never secrets or passwords). */
export async function audit(adminId: string | null, action: string, target?: string, meta?: Record<string, unknown>) {
  await db()
    .insert(schema.auditLog)
    .values({ adminId, action, target: target ?? null, meta: meta ?? null });
}

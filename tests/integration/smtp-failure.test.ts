import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

describe("échec SMTP", () => {
  before(() => {
    // Nothing listens on this port: every attempt fails. (Own process: no leak.)
    process.env.SMTP_HOST = "127.0.0.1";
    process.env.SMTP_PORT = "1";
  });

  it("ne prétend jamais que l'email est parti et journalise l'échec", async () => {
    const { requestInvitation } = await import("@/lib/server/guests");
    const { db, schema } = await import("@/lib/server/db");
    const { sql } = await import("drizzle-orm");
    await db().execute(sql`truncate guests, rate_limits, email_messages cascade`);

    const outcome = await requestInvitation({ email: "smtp@example.test", name: "", ip: "10.9.0.1" });
    assert.deepEqual(outcome, { status: "failed" });
    const [mail] = await db().select().from(schema.emailMessages);
    assert.equal(mail.status, "failed");
    assert.ok(mail.attempts >= 1);
    assert.ok(mail.lastErrorCode);
    assert.equal(mail.sentAt, null);
  });
});

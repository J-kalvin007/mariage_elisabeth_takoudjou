import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { deliver, type OutgoingMail } from "./transport";

type Kind = (typeof schema.emailKind.enumValues)[number];

const RETRY_DELAYS_MS = [0, 800, 2500];

export const INVITATION_PDF_PATH = path.join(process.cwd(), "private", "invitation.pdf");
export const INVITATION_PDF_NAME = "Invitation-Mariage-Elisabeth-Habib.pdf";

export async function readInvitationPdf(): Promise<Buffer | null> {
  try {
    return await readFile(INVITATION_PDF_PATH);
  } catch {
    return null;
  }
}

export type OutboxResult = { status: "sent"; id: string } | { status: "failed"; id: string; code: string };

/**
 * Records the message in the outbox, then attempts delivery (up to 3 tries for
 * transient errors). The returned status mirrors the SMTP server answer.
 */
export async function sendThroughOutbox(args: {
  guestId: string | null;
  kind: Kind;
  mail: OutgoingMail;
  attachInvitation?: boolean;
}): Promise<OutboxResult> {
  const [row] = await db()
    .insert(schema.emailMessages)
    .values({ guestId: args.guestId, kind: args.kind, recipient: args.mail.to, status: "sending" })
    .returning({ id: schema.emailMessages.id });

  const mail: OutgoingMail = { ...args.mail };
  if (args.attachInvitation) {
    const pdf = await readInvitationPdf();
    if (!pdf) {
      await markFailed(row.id, "PDF_MISSING", 0);
      return { status: "failed", id: row.id, code: "PDF_MISSING" };
    }
    mail.attachments = [{ filename: INVITATION_PDF_NAME, content: pdf, contentType: "application/pdf" }];
  }

  let lastCode = "UNKNOWN";
  for (let attempt = 0; attempt < RETRY_DELAYS_MS.length; attempt++) {
    if (RETRY_DELAYS_MS[attempt] > 0) await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
    const result = await deliver(mail);
    if (result.ok) {
      await db()
        .update(schema.emailMessages)
        .set({ status: "sent", attempts: attempt + 1, smtpMessageId: result.messageId, sentAt: sql`now()`, lastErrorCode: null })
        .where(eq(schema.emailMessages.id, row.id));
      return { status: "sent", id: row.id };
    }
    lastCode = result.code;
    if (result.permanent) {
      await markFailed(row.id, result.code, attempt + 1);
      return { status: "failed", id: row.id, code: result.code };
    }
  }
  await markFailed(row.id, lastCode, RETRY_DELAYS_MS.length);
  return { status: "failed", id: row.id, code: lastCode };
}

async function markFailed(id: string, code: string, attempts: number) {
  await db()
    .update(schema.emailMessages)
    .set({ status: "failed", lastErrorCode: code, attempts })
    .where(eq(schema.emailMessages.id, id));
}

import "server-only";
import { and, desc, eq, gt, gte, sql } from "drizzle-orm";
import { getEventSettings } from "./content";
import { createSignedToken } from "./crypto";
import { db, schema } from "./db";
import { env, siteUrl } from "./env";
import { sendThroughOutbox } from "./email/outbox";
import { adminNoticeEmail, invitationEmail, rsvpConfirmationEmail } from "./email/templates";
import { issueAccessToken } from "./guest-session";
import { rateLimit } from "./rate-limit";

const DOWNLOAD_TOKEN_TTL = 60 * 60 * 24; // 24 h

export function downloadToken(guestId: string): string {
  return createSignedToken(`download:${guestId}`, DOWNLOAD_TOKEN_TTL);
}

export type InvitationRequestOutcome =
  | { status: "sent"; downloadToken: string }
  | { status: "recently_sent"; downloadToken: string }
  | { status: "failed" }
  | { status: "rate_limited"; retryAfterSeconds: number };

/**
 * « Recevoir l'invitation » : enregistre l'adresse, envoie le PDF et le lien
 * personnel. N'enregistre JAMAIS de réponse de présence.
 */
export async function requestInvitation(input: { email: string; name: string; ip: string }): Promise<InvitationRequestOutcome> {
  const perIp = await rateLimit("invite-ip", input.ip, 12, 60 * 60);
  if (!perIp.allowed) return { status: "rate_limited", retryAfterSeconds: perIp.retryAfterSeconds };
  const perEmail = await rateLimit("invite-email", input.email, 4, 60 * 60 * 24);
  if (!perEmail.allowed) return { status: "rate_limited", retryAfterSeconds: perEmail.retryAfterSeconds };

  const settings = await getEventSettings();
  const [guest] = await db()
    .insert(schema.guests)
    .values({
      email: input.email,
      displayName: input.name || null,
      maxCompanions: settings.defaultMaxCompanions,
      invitationRequestedAt: sql`now()`,
      invitationRequestCount: 1,
    })
    .onConflictDoUpdate({
      target: schema.guests.email,
      set: {
        displayName: sql`coalesce(${schema.guests.displayName}, excluded.display_name)`,
        invitationRequestedAt: sql`now()`,
        invitationRequestCount: sql`${schema.guests.invitationRequestCount} + 1`,
      },
    })
    .returning({ id: schema.guests.id, displayName: schema.guests.displayName });

  // Do not resend an identical email within 5 minutes (double clicks, impatience).
  const [recent] = await db()
    .select({ id: schema.emailMessages.id })
    .from(schema.emailMessages)
    .where(
      and(
        eq(schema.emailMessages.guestId, guest.id),
        eq(schema.emailMessages.kind, "invitation"),
        eq(schema.emailMessages.status, "sent"),
        gte(schema.emailMessages.sentAt, sql`now() - interval '5 minutes'`),
      ),
    )
    .limit(1);
  if (recent) return { status: "recently_sent", downloadToken: downloadToken(guest.id) };

  const outcome = await sendInvitationTo(guest.id, input.email, guest.displayName);
  return outcome === "sent" ? { status: "sent", downloadToken: downloadToken(guest.id) } : { status: "failed" };
}

/** Shared by the public form and the admin "resend" action. */
export async function sendInvitationTo(guestId: string, email: string, name: string | null): Promise<"sent" | "failed"> {
  const settings = await getEventSettings();
  const token = await issueAccessToken(guestId);
  const mail = invitationEmail({ settings, siteUrl: siteUrl(), rsvpUrl: siteUrl(`/r/${token}`), name });
  const result = await sendThroughOutbox({
    guestId,
    kind: "invitation",
    attachInvitation: true,
    mail: { to: email, ...mail },
  });
  return result.status;
}

export type RsvpState = {
  status: "attending" | "declined";
  companions: number;
  message: string | null;
  respondedAt: Date;
  updatedAt: Date;
} | null;

export async function getRsvp(guestId: string): Promise<RsvpState> {
  const row = await db().query.rsvps.findFirst({ where: eq(schema.rsvps.guestId, guestId) });
  if (!row) return null;
  return {
    status: row.status,
    companions: row.companions,
    message: row.message,
    respondedAt: row.respondedAt,
    updatedAt: row.updatedAt,
  };
}

export type RsvpOutcome =
  | { status: "saved"; changed: boolean; emailSent: boolean | null }
  | { status: "too_many_companions"; max: number }
  | { status: "closed" };

/**
 * Records (or updates) the guest's answer in one transaction. Seats held beyond
 * the new party size are released atomically.
 */
export async function submitRsvp(
  guest: { id: string; email: string; displayName: string | null },
  input: { status: "attending" | "declined"; companions: number; message: string },
  options: { byAdmin?: boolean } = {},
): Promise<RsvpOutcome> {
  const settings = await getEventSettings();
  if (!settings.rsvpOpen && !options.byAdmin) return { status: "closed" };

  const result = await db().transaction(async (tx) => {
    const [locked] = await tx
      .select({ maxCompanions: schema.guests.maxCompanions })
      .from(schema.guests)
      .where(eq(schema.guests.id, guest.id))
      .for("update");
    if (!locked) throw new Error("Invité introuvable");
    if (input.status === "attending" && input.companions > locked.maxCompanions) {
      return { kind: "too_many" as const, max: locked.maxCompanions };
    }
    const companions = input.status === "attending" ? input.companions : 0;
    const previous = await tx.query.rsvps.findFirst({ where: eq(schema.rsvps.guestId, guest.id) });
    await tx
      .insert(schema.rsvps)
      .values({
        guestId: guest.id,
        status: input.status,
        companions,
        message: input.message || null,
        recordedByAdmin: Boolean(options.byAdmin),
      })
      .onConflictDoUpdate({
        target: schema.rsvps.guestId,
        set: {
          status: input.status,
          companions,
          message: input.message || null,
          updatedAt: sql`now()`,
          recordedByAdmin: Boolean(options.byAdmin),
        },
      });
    // Release seats that no longer correspond to a person of the party.
    if (input.status === "declined") {
      await tx.delete(schema.seatAssignments).where(eq(schema.seatAssignments.guestId, guest.id));
    } else {
      await tx
        .delete(schema.seatAssignments)
        .where(and(eq(schema.seatAssignments.guestId, guest.id), gt(schema.seatAssignments.slot, companions)));
    }
    const changed = !previous || previous.status !== input.status || previous.companions !== companions;
    return { kind: "saved" as const, changed, companions };
  });

  if (result.kind === "too_many") return { status: "too_many_companions", max: result.max };

  let emailSent: boolean | null = null;
  if (result.changed && !options.byAdmin) {
    const token = await issueAccessToken(guest.id);
    const mail = rsvpConfirmationEmail({
      settings,
      siteUrl: siteUrl(),
      rsvpUrl: siteUrl(`/r/${token}`),
      status: input.status,
      companions: result.companions,
      name: guest.displayName,
    });
    const sent = await sendThroughOutbox({
      guestId: guest.id,
      kind: input.status === "attending" ? "rsvp_attending" : "rsvp_declined",
      mail: { to: guest.email, ...mail },
    });
    emailSent = sent.status === "sent";
    const notify = env().ADMIN_NOTIFY_EMAIL;
    if (notify) {
      const notice = adminNoticeEmail({ settings, siteUrl: siteUrl(), guestEmail: guest.email, status: input.status, companions: result.companions });
      await sendThroughOutbox({ guestId: guest.id, kind: "admin_notice", mail: { to: notify, ...notice } });
    }
  }
  return { status: "saved", changed: result.changed, emailSent };
}

export async function recordDownload(guestId: string | null): Promise<void> {
  await db().insert(schema.downloads).values({ guestId });
}

export async function latestInvitationStatus(guestId: string) {
  const [row] = await db()
    .select({ status: schema.emailMessages.status, sentAt: schema.emailMessages.sentAt })
    .from(schema.emailMessages)
    .where(and(eq(schema.emailMessages.guestId, guestId), eq(schema.emailMessages.kind, "invitation")))
    .orderBy(desc(schema.emailMessages.createdAt))
    .limit(1);
  return row ?? null;
}

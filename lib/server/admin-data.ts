import "server-only";
import { and, asc, desc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "./db";

export const GUEST_FILTERS = [
  { value: "all", label: "Tous" },
  { value: "attending", label: "Présents" },
  { value: "declined", label: "Absents" },
  { value: "none", label: "Sans réponse" },
  { value: "unsent", label: "Invitation non envoyée" },
] as const;

export type GuestFilter = (typeof GUEST_FILTERS)[number]["value"];

export type GuestRow = {
  id: string;
  email: string;
  displayName: string | null;
  source: "self" | "admin";
  createdAt: Date;
  requestedAt: Date | null;
  requestCount: number;
  status: "attending" | "declined" | null;
  companions: number | null;
  respondedAt: Date | null;
  message: string | null;
  invitationSent: boolean;
  lastEmailFailed: boolean;
  downloads: number;
  seats: string | null;
};

export async function listGuests(query: string, filter: GuestFilter, limit = 1000): Promise<GuestRow[]> {
  const g = schema.guests;
  const r = schema.rsvps;
  const sent = sql<boolean>`exists (select 1 from email_messages m where m.guest_id = ${g.id} and m.kind = 'invitation' and m.status = 'sent')`;
  const conditions: SQL[] = [];
  if (query) {
    // Escape LIKE wildcards: the search is a plain substring.
    const like = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(or(ilike(g.email, like), ilike(g.displayName, like))!);
  }
  if (filter === "attending" || filter === "declined") conditions.push(eq(r.status, filter));
  if (filter === "none") conditions.push(isNull(r.status));
  if (filter === "unsent") conditions.push(sql`not ${sent}`);

  return db()
    .select({
      id: g.id,
      email: g.email,
      displayName: g.displayName,
      source: g.source,
      createdAt: g.createdAt,
      requestedAt: g.invitationRequestedAt,
      requestCount: g.invitationRequestCount,
      status: r.status,
      companions: r.companions,
      respondedAt: r.updatedAt,
      message: r.message,
      invitationSent: sent,
      lastEmailFailed: sql<boolean>`coalesce((select m.status = 'failed' from email_messages m where m.guest_id = ${g.id} order by m.created_at desc limit 1), false)`,
      downloads: sql<number>`(select count(*) from downloads d where d.guest_id = ${g.id})::int`,
      seats: sql<string | null>`(select string_agg(t.label || ' · place ' || s.number, ', ' order by a.slot) from seat_assignments a join seats s on s.id = a.seat_id join venue_tables t on t.id = s.table_id where a.guest_id = ${g.id})`,
    })
    .from(g)
    .leftJoin(r, eq(r.guestId, g.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(g.createdAt))
    .limit(limit);
}

export async function getGuestDetail(id: string) {
  const guest = await db().query.guests.findFirst({ where: eq(schema.guests.id, id) });
  if (!guest) return null;
  const [rsvp, emails, downloadCount] = await Promise.all([
    db().query.rsvps.findFirst({ where: eq(schema.rsvps.guestId, id) }),
    db().select().from(schema.emailMessages).where(eq(schema.emailMessages.guestId, id)).orderBy(desc(schema.emailMessages.createdAt)).limit(30),
    db().select({ n: sql<number>`count(*)::int` }).from(schema.downloads).where(eq(schema.downloads.guestId, id)),
  ]);
  return { guest, rsvp: rsvp ?? null, emails, downloads: downloadCount[0].n };
}

export async function listAllProgram() {
  return db()
    .select()
    .from(schema.programItems)
    .orderBy(asc(schema.programItems.day), asc(schema.programItems.position), asc(schema.programItems.time));
}

export async function listAllPhotos() {
  return db().select().from(schema.photos).orderBy(asc(schema.photos.position));
}

export async function listErrors(limit = 100) {
  return db().select().from(schema.errorEvents).orderBy(desc(schema.errorEvents.lastSeenAt)).limit(limit);
}

export async function listAudit(limit = 200) {
  return db()
    .select({
      id: schema.auditLog.id,
      action: schema.auditLog.action,
      target: schema.auditLog.target,
      createdAt: schema.auditLog.createdAt,
      admin: schema.admins.email,
    })
    .from(schema.auditLog)
    .leftJoin(schema.admins, eq(schema.admins.id, schema.auditLog.adminId))
    .orderBy(desc(schema.auditLog.createdAt))
    .limit(limit);
}

import "server-only";
import { sql } from "drizzle-orm";
import { db } from "./db";

export type DashboardStats = {
  guests: number;
  invitationRequests: number;
  guestsWithInvitationSent: number;
  emailsSent: number;
  emailsFailed: number;
  downloads: number;
  attending: number;
  declined: number;
  noAnswer: number;
  totalAttendees: number;
  seatsTotal: number;
  seatsTaken: number;
  timeline: { day: string; attending: number; declined: number }[];
  tables: { label: string; capacity: number; taken: number }[];
};

/** Every counter is computed independently: requests, sends, downloads and answers are never mixed. */
export async function getDashboardStats(): Promise<DashboardStats> {
  const [counts] = await db().execute<{
    guests: number;
    invitation_requests: number;
    guests_sent: number;
    emails_sent: number;
    emails_failed: number;
    downloads: number;
    attending: number;
    declined: number;
    attendees: number;
    seats_total: number;
    seats_taken: number;
  }>(sql`
    select
      (select count(*) from guests)::int as guests,
      (select coalesce(sum(invitation_request_count), 0) from guests)::int as invitation_requests,
      (select count(distinct guest_id) from email_messages where kind = 'invitation' and status = 'sent')::int as guests_sent,
      (select count(*) from email_messages where status = 'sent')::int as emails_sent,
      (select count(*) from email_messages where status = 'failed')::int as emails_failed,
      (select count(*) from downloads)::int as downloads,
      (select count(*) from rsvps where status = 'attending')::int as attending,
      (select count(*) from rsvps where status = 'declined')::int as declined,
      (select coalesce(sum(1 + companions), 0) from rsvps where status = 'attending')::int as attendees,
      (select count(*) from seats)::int as seats_total,
      (select count(*) from seat_assignments)::int as seats_taken
  `);

  const timeline = await db().execute<{ day: string; attending: number; declined: number }>(sql`
    select to_char(date_trunc('day', responded_at at time zone 'Africa/Lome'), 'YYYY-MM-DD') as day,
      count(*) filter (where status = 'attending')::int as attending,
      count(*) filter (where status = 'declined')::int as declined
    from rsvps
    group by 1
    order by 1
  `);

  const tables = await db().execute<{ label: string; capacity: number; taken: number }>(sql`
    select t.label, t.capacity::int as capacity, count(a.seat_id)::int as taken
    from venue_tables t
    left join seats s on s.table_id = t.id
    left join seat_assignments a on a.seat_id = s.id
    group by t.id
    order by t.position, t.label
  `);

  const c = counts;
  return {
    guests: c.guests,
    invitationRequests: c.invitation_requests,
    guestsWithInvitationSent: c.guests_sent,
    emailsSent: c.emails_sent,
    emailsFailed: c.emails_failed,
    downloads: c.downloads,
    attending: c.attending,
    declined: c.declined,
    noAnswer: Math.max(0, c.guests - c.attending - c.declined),
    totalAttendees: c.attendees,
    seatsTotal: c.seats_total,
    seatsTaken: c.seats_taken,
    timeline: [...timeline],
    tables: [...tables],
  };
}

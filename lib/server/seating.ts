import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db, schema, type Database } from "./db";

export type SeatView = { id: string; number: number; occupied: boolean; mine: boolean };
export type TableView = {
  id: string;
  label: string;
  shape: "round" | "rect";
  capacity: number;
  x: number;
  y: number;
  rotation: number;
  seats: SeatView[];
};

/** Room coordinate system shared by the public plan and the admin editor. */
export const ROOM = { width: 1000, height: 640 } as const;

/**
 * Public plan: availability only. Names of other guests are never exposed;
 * the current guest sees which seats are theirs.
 */
export async function getSeatingPlan(currentGuestId: string | null): Promise<TableView[]> {
  const tables = await db().select().from(schema.venueTables).orderBy(asc(schema.venueTables.position), asc(schema.venueTables.label));
  const seatRows = await db()
    .select({
      id: schema.seats.id,
      tableId: schema.seats.tableId,
      number: schema.seats.number,
      guestId: schema.seatAssignments.guestId,
    })
    .from(schema.seats)
    .leftJoin(schema.seatAssignments, eq(schema.seatAssignments.seatId, schema.seats.id))
    .orderBy(asc(schema.seats.number));
  return tables.map((t) => ({
    id: t.id,
    label: t.label,
    shape: t.shape,
    capacity: t.capacity,
    x: t.x,
    y: t.y,
    rotation: t.rotation,
    seats: seatRows
      .filter((s) => s.tableId === t.id)
      .map((s) => ({
        id: s.id,
        number: s.number,
        occupied: s.guestId !== null,
        mine: currentGuestId !== null && s.guestId === currentGuestId,
      })),
  }));
}

export type ReserveOutcome =
  | { status: "saved"; count: number }
  | { status: "conflict" }
  | { status: "not_allowed"; reason: "mode" | "rsvp" }
  | { status: "too_many"; max: number }
  | { status: "invalid" };

function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

/**
 * Replaces the guest's seats with the given selection, atomically.
 * Unique constraints guarantee that a seat can never be held twice: if another
 * guest booked one of the seats in the meantime, the whole transaction is
 * rolled back and the previous selection is preserved.
 */
export async function reserveSeats(guestId: string, seatIds: string[], mode: "free" | "assigned" | "hidden"): Promise<ReserveOutcome> {
  if (mode !== "free") return { status: "not_allowed", reason: "mode" };
  const unique = [...new Set(seatIds)];
  const rsvp = await db().query.rsvps.findFirst({ where: eq(schema.rsvps.guestId, guestId) });
  if (!rsvp || rsvp.status !== "attending") return { status: "not_allowed", reason: "rsvp" };
  const max = 1 + rsvp.companions;
  if (unique.length > max) return { status: "too_many", max };

  try {
    await db().transaction(async (tx) => {
      if (unique.length > 0) {
        const existing = await tx.select({ id: schema.seats.id }).from(schema.seats).where(inArray(schema.seats.id, unique));
        if (existing.length !== unique.length) throw new InvalidSelection();
      }
      await tx.delete(schema.seatAssignments).where(eq(schema.seatAssignments.guestId, guestId));
      if (unique.length > 0) {
        await tx.insert(schema.seatAssignments).values(
          unique.map((seatId, slot) => ({ seatId, guestId, slot, assignedBy: "guest" as const })),
        );
      }
    });
  } catch (error) {
    if (error instanceof InvalidSelection) return { status: "invalid" };
    if (isUniqueViolation(error)) return { status: "conflict" };
    throw error;
  }
  return { status: "saved", count: unique.length };
}

class InvalidSelection extends Error {}

/* ------------------------------------------------------------------ */
/* Administration                                                      */
/* ------------------------------------------------------------------ */

export type AdminSeat = { id: string; number: number; guestId: string | null; guestEmail: string | null; guestName: string | null; slot: number | null };

export async function getAdminSeating() {
  const tables = await db().select().from(schema.venueTables).orderBy(asc(schema.venueTables.position), asc(schema.venueTables.label));
  const seatRows = await db()
    .select({
      id: schema.seats.id,
      tableId: schema.seats.tableId,
      number: schema.seats.number,
      guestId: schema.seatAssignments.guestId,
      slot: schema.seatAssignments.slot,
      guestEmail: schema.guests.email,
      guestName: schema.guests.displayName,
    })
    .from(schema.seats)
    .leftJoin(schema.seatAssignments, eq(schema.seatAssignments.seatId, schema.seats.id))
    .leftJoin(schema.guests, eq(schema.guests.id, schema.seatAssignments.guestId))
    .orderBy(asc(schema.seats.number));
  return tables.map((t) => ({
    ...t,
    seats: seatRows
      .filter((s) => s.tableId === t.id)
      .map<AdminSeat>((s) => ({ id: s.id, number: s.number, guestId: s.guestId, guestEmail: s.guestEmail, guestName: s.guestName, slot: s.slot })),
  }));
}

/** Creates the seats 1..capacity for a table (idempotent). */
async function syncSeats(tx: Database | Parameters<Parameters<Database["transaction"]>[0]>[0], tableId: string, capacity: number) {
  const current = await tx.select({ id: schema.seats.id, number: schema.seats.number }).from(schema.seats).where(eq(schema.seats.tableId, tableId));
  const have = new Set(current.map((s) => s.number));
  const missing = Array.from({ length: capacity }, (_, i) => i + 1).filter((n) => !have.has(n));
  if (missing.length) await tx.insert(schema.seats).values(missing.map((number) => ({ tableId, number })));
  const extra = current.filter((s) => s.number > capacity).map((s) => s.id);
  if (extra.length) await tx.delete(schema.seats).where(inArray(schema.seats.id, extra));
}

export type TableInput = { label: string; shape: "round" | "rect"; capacity: number; x: number; y: number; rotation: number };

export type TableSaveOutcome = { status: "saved"; id: string } | { status: "duplicate_label" } | { status: "occupied_seats_removed"; count: number };

export async function saveTable(id: string | null, input: TableInput): Promise<TableSaveOutcome> {
  try {
    return await db().transaction(async (tx) => {
      let tableId = id;
      if (tableId) {
        // Refuse to shrink below seats that are currently held.
        const [held] = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(schema.seatAssignments)
          .innerJoin(schema.seats, eq(schema.seats.id, schema.seatAssignments.seatId))
          .where(and(eq(schema.seats.tableId, tableId), sql`${schema.seats.number} > ${input.capacity}`));
        if (held.count > 0) return { status: "occupied_seats_removed" as const, count: held.count };
        await tx.update(schema.venueTables).set(input).where(eq(schema.venueTables.id, tableId));
      } else {
        const [max] = await tx.select({ value: sql<number>`coalesce(max(${schema.venueTables.position}), 0)::int` }).from(schema.venueTables);
        const [row] = await tx
          .insert(schema.venueTables)
          .values({ ...input, position: max.value + 1 })
          .returning({ id: schema.venueTables.id });
        tableId = row.id;
      }
      await syncSeats(tx, tableId, input.capacity);
      return { status: "saved" as const, id: tableId };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { status: "duplicate_label" };
    throw error;
  }
}

export async function deleteTable(id: string): Promise<void> {
  await db().delete(schema.venueTables).where(eq(schema.venueTables.id, id));
}

export type AssignOutcome = { status: "saved" } | { status: "conflict" } | { status: "no_slot" };

/** Admin assignment of a guest to a seat, using the next free slot of the party. */
export async function adminAssignSeat(seatId: string, guestId: string): Promise<AssignOutcome> {
  try {
    return await db().transaction(async (tx) => {
      const rsvp = await tx.query.rsvps.findFirst({ where: eq(schema.rsvps.guestId, guestId) });
      const partySize = rsvp?.status === "attending" ? 1 + rsvp.companions : 1;
      const used = await tx.select({ slot: schema.seatAssignments.slot }).from(schema.seatAssignments).where(eq(schema.seatAssignments.guestId, guestId));
      const taken = new Set(used.map((u) => u.slot));
      const slot = Array.from({ length: partySize }, (_, i) => i).find((s) => !taken.has(s));
      if (slot === undefined) return { status: "no_slot" as const };
      await tx.insert(schema.seatAssignments).values({ seatId, guestId, slot, assignedBy: "admin" });
      return { status: "saved" as const };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { status: "conflict" };
    throw error;
  }
}

export async function releaseSeat(seatId: string): Promise<void> {
  await db().delete(schema.seatAssignments).where(eq(schema.seatAssignments.seatId, seatId));
}

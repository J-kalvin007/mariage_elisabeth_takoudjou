"use server";

import { asc, eq, sql } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { audit } from "@/lib/server/audit";
import { logout, requireAdmin } from "@/lib/server/auth/session";
import { parseSettings, TAGS } from "@/lib/server/content";
import { db, schema } from "@/lib/server/db";
import { sendInvitationTo, submitRsvp } from "@/lib/server/guests";
import { adminAssignSeat, deleteTable, releaseSeat, saveTable } from "@/lib/server/seating";
import { clampToRoom } from "@/lib/room";
import { guestSchema, photoSchema, programItemSchema, tableSchema, uuid } from "@/lib/validation/admin";
import { eventSettingsSchema } from "@/lib/validation/event";
import { rsvpSchema } from "@/lib/validation/forms";

/** Every action: requireAdmin() → validate → write → audit → invalidate. */

export type AdminState = { ok: boolean; message: string } | null;

const ok = (message: string): AdminState => ({ ok: true, message });
const fail = (message: string): AdminState => ({ ok: false, message });
const firstError = (error: { issues: { path: PropertyKey[]; message: string }[] }) => {
  const issue = error.issues[0];
  return fail(`${issue.path.join(".")} : ${issue.message}`);
};
const text = (f: FormData, key: string) => String(f.get(key) ?? "");
const idFrom = (f: FormData, key = "id") => uuid.parse(f.get(key));

export async function logoutAction(formData: FormData): Promise<void> {
  await logout(text(formData, "scope") === "all" ? "all" : "current");
  redirect("/admin/login");
}

/* ------------------------------------------------------------------ */
/* Événement                                                           */
/* ------------------------------------------------------------------ */

export async function updateSettingsAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const row = await db().query.eventSettings.findFirst({ where: eq(schema.eventSettings.id, 1) });
  const current = parseSettings(row?.data);

  const contacts = [0, 1, 2, 3, 4, 5]
    .map((i) => ({
      role: text(f, `contact.${i}.role`).trim(),
      name: text(f, `contact.${i}.name`),
      phone: text(f, `contact.${i}.phone`),
      email: text(f, `contact.${i}.email`).trim(),
    }))
    .filter((c) => c.role || c.name || c.phone || c.email)
    .map((c) => ({ ...c, role: c.role || "Contact" }));

  const simple = [
    "brideFirstName", "brideLastName", "groomFirstName", "groomLastName", "ceremonyTitle", "date", "time",
    "invitationLine", "welcomeMessage", "blessing", "venueName", "venueDirections", "venueCity", "mapsUrl", "dressCode",
  ] as const;

  const candidate = {
    ...current,
    ...Object.fromEntries(simple.map((k) => [k, text(f, k).trim()])),
    contacts,
    dedication: {
      title: text(f, "dedication.title"),
      text: text(f, "dedication.text"),
      signature: text(f, "dedication.signature"),
      role: text(f, "dedication.role"),
    },
    developer: { email: text(f, "developer.email").trim(), phone: text(f, "developer.phone"), website: text(f, "developer.website").trim() },
    seatingMode: text(f, "seatingMode"),
    seatingIsExample: f.get("seatingIsExample") === "on",
    defaultMaxCompanions: Number(text(f, "defaultMaxCompanions")),
    rsvpOpen: f.get("rsvpOpen") === "on",
  };

  const parsed = eventSettingsSchema.safeParse(candidate);
  if (!parsed.success) return firstError(parsed.error);
  await db()
    .insert(schema.eventSettings)
    .values({ id: 1, data: parsed.data })
    .onConflictDoUpdate({ target: schema.eventSettings.id, set: { data: parsed.data, updatedAt: sql`now()` } });
  await audit(admin.id, "event.update");
  updateTag(TAGS.settings);
  return ok("Informations enregistrées.");
}

/* ------------------------------------------------------------------ */
/* Programme                                                           */
/* ------------------------------------------------------------------ */

export async function saveProgramItemAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const parsed = programItemSchema.safeParse(
    Object.fromEntries(["day", "time", "timePrefix", "title", "description", "location", "note", "imagePath"].map((k) => [k, text(f, k)])),
  );
  if (!parsed.success) return firstError(parsed.error);
  const values = { ...parsed.data, imageAlt: parsed.data.imagePath ? parsed.data.title : null, published: f.get("published") === "on" };
  const rawId = text(f, "id");
  if (rawId) {
    await db().update(schema.programItems).set(values).where(eq(schema.programItems.id, uuid.parse(rawId)));
  } else {
    const [max] = await db().select({ value: sql<number>`coalesce(max(${schema.programItems.position}), 0)::int` }).from(schema.programItems);
    await db().insert(schema.programItems).values({ ...values, position: max.value + 1 });
  }
  await audit(admin.id, rawId ? "program.update" : "program.create", parsed.data.title);
  updateTag(TAGS.program);
  revalidatePath("/admin/programme");
  return ok("Étape enregistrée.");
}

export async function deleteProgramItemAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = idFrom(f);
  await db().delete(schema.programItems).where(eq(schema.programItems.id, id));
  await audit(admin.id, "program.delete", id);
  updateTag(TAGS.program);
  revalidatePath("/admin/programme");
  return ok("Étape supprimée.");
}

/** Swaps an item with its neighbour (up/down) inside the same day. */
export async function moveProgramItemAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = idFrom(f);
  const delta = text(f, "direction") === "up" ? -1 : 1;
  const item = await db().query.programItems.findFirst({ where: eq(schema.programItems.id, id) });
  if (!item) return fail("Étape introuvable.");
  const day = await db()
    .select()
    .from(schema.programItems)
    .where(eq(schema.programItems.day, item.day))
    .orderBy(asc(schema.programItems.position), asc(schema.programItems.time));
  const from = day.findIndex((i) => i.id === id);
  const to = from + delta;
  if (to < 0 || to >= day.length) return fail("Déjà en bout de journée.");
  [day[from], day[to]] = [day[to], day[from]];
  await db().transaction(async (tx) => {
    for (const [position, row] of day.entries()) {
      await tx.update(schema.programItems).set({ position: position + 1 }).where(eq(schema.programItems.id, row.id));
    }
  });
  await audit(admin.id, "program.reorder", item.title);
  updateTag(TAGS.program);
  revalidatePath("/admin/programme");
  return ok("Ordre mis à jour.");
}

/* ------------------------------------------------------------------ */
/* Galerie                                                             */
/* ------------------------------------------------------------------ */

const MAX_UPLOAD_BYTES = 3.8 * 1024 * 1024;

export async function uploadPhotoAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const file = f.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Choisissez une image.");
  if (file.size > MAX_UPLOAD_BYTES) return fail("Image trop lourde (3,8 Mo maximum).");
  const parsed = photoSchema.safeParse({ alt: text(f, "alt"), credit: text(f, "credit") });
  if (!parsed.success) return firstError(parsed.error);

  let output: { data: Buffer; info: { width: number; height: number } };
  try {
    // Decoding validates the content; re-encoding strips metadata (EXIF, GPS).
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000 });
    const { format } = await image.metadata();
    if (!format || !["jpeg", "png", "webp"].includes(format)) return fail("Formats acceptés : JPEG, PNG ou WebP.");
    output = await image.rotate().resize(1800, 1800, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 86, mozjpeg: true }).toBuffer({ resolveWithObject: true });
  } catch {
    return fail("Ce fichier n’est pas une image lisible.");
  }

  await db().transaction(async (tx) => {
    const [row] = await tx
      .insert(schema.media)
      .values({ mime: "image/jpeg", data: output.data, width: output.info.width, height: output.info.height })
      .returning({ id: schema.media.id });
    const [max] = await tx.select({ value: sql<number>`coalesce(max(${schema.photos.position}), 0)::int` }).from(schema.photos);
    await tx.insert(schema.photos).values({
      src: `/media/${row.id}`,
      alt: parsed.data.alt,
      credit: parsed.data.credit,
      width: output.info.width,
      height: output.info.height,
      position: max.value + 1,
    });
  });
  await audit(admin.id, "photo.upload", parsed.data.alt);
  updateTag(TAGS.photos);
  revalidatePath("/admin/galerie");
  return ok("Photo ajoutée.");
}

export async function updatePhotoAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = idFrom(f);
  const parsed = photoSchema.safeParse({ alt: text(f, "alt"), credit: text(f, "credit") });
  if (!parsed.success) return firstError(parsed.error);
  await db()
    .update(schema.photos)
    .set({ ...parsed.data, published: f.get("published") === "on" })
    .where(eq(schema.photos.id, id));
  await audit(admin.id, "photo.update", id);
  updateTag(TAGS.photos);
  revalidatePath("/admin/galerie");
  return ok("Photo mise à jour.");
}

export async function movePhotoAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = idFrom(f);
  const delta = text(f, "direction") === "up" ? -1 : 1;
  const all = await db().select({ id: schema.photos.id }).from(schema.photos).orderBy(asc(schema.photos.position));
  const from = all.findIndex((p) => p.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= all.length) return fail("Déjà en bout de liste.");
  [all[from], all[to]] = [all[to], all[from]];
  await db().transaction(async (tx) => {
    for (const [position, row] of all.entries()) {
      await tx.update(schema.photos).set({ position: position + 1 }).where(eq(schema.photos.id, row.id));
    }
  });
  await audit(admin.id, "photo.reorder", id);
  updateTag(TAGS.photos);
  revalidatePath("/admin/galerie");
  return ok("Ordre mis à jour.");
}

export async function deletePhotoAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = idFrom(f);
  const photo = await db().query.photos.findFirst({ where: eq(schema.photos.id, id) });
  if (!photo) return fail("Photo introuvable.");
  await db().transaction(async (tx) => {
    await tx.delete(schema.photos).where(eq(schema.photos.id, id));
    await tx.update(schema.programItems).set({ imagePath: null, imageAlt: null }).where(eq(schema.programItems.imagePath, photo.src));
    if (photo.src.startsWith("/media/")) await tx.delete(schema.media).where(eq(schema.media.id, photo.src.slice("/media/".length)));
  });
  await audit(admin.id, "photo.delete", photo.src);
  updateTag(TAGS.photos);
  updateTag(TAGS.program);
  revalidatePath("/admin/galerie");
  return ok("Photo supprimée.");
}

/* ------------------------------------------------------------------ */
/* Invités                                                             */
/* ------------------------------------------------------------------ */

export async function addGuestAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const parsed = guestSchema.safeParse({ email: text(f, "email"), displayName: text(f, "displayName"), maxCompanions: text(f, "maxCompanions") });
  if (!parsed.success) return firstError(parsed.error);
  const inserted = await db()
    .insert(schema.guests)
    .values({ ...parsed.data, source: "admin" })
    .onConflictDoNothing()
    .returning({ id: schema.guests.id });
  if (!inserted.length) return fail("Cette adresse figure déjà dans la liste.");
  await audit(admin.id, "guest.create", inserted[0].id);
  revalidatePath("/admin/invites");
  return ok("Invité ajouté.");
}

export async function updateGuestAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = idFrom(f);
  const guest = await db().query.guests.findFirst({ where: eq(schema.guests.id, id) });
  if (!guest) return fail("Invité introuvable.");
  const parsed = guestSchema.safeParse({ email: guest.email, displayName: text(f, "displayName"), maxCompanions: text(f, "maxCompanions") });
  if (!parsed.success) return firstError(parsed.error);
  await db()
    .update(schema.guests)
    .set({ displayName: parsed.data.displayName, maxCompanions: parsed.data.maxCompanions })
    .where(eq(schema.guests.id, id));
  await audit(admin.id, "guest.update", id);
  revalidatePath(`/admin/invites/${id}`);
  return ok("Invité mis à jour.");
}

export async function resendInvitationAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = idFrom(f);
  const guest = await db().query.guests.findFirst({ where: eq(schema.guests.id, id) });
  if (!guest) return fail("Invité introuvable.");
  const status = await sendInvitationTo(guest.id, guest.email, guest.displayName);
  await audit(admin.id, "guest.resend_invitation", id, { status });
  revalidatePath(`/admin/invites/${id}`);
  return status === "sent" ? ok("Invitation acceptée par le serveur d’envoi.") : fail("Échec de l’envoi : vérifiez la configuration SMTP.");
}

/** Records an answer received by phone or in person, on behalf of the guest. */
export async function recordRsvpAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = idFrom(f);
  const guest = await db().query.guests.findFirst({ where: eq(schema.guests.id, id) });
  if (!guest) return fail("Invité introuvable.");
  if (text(f, "status") === "none") {
    await db().transaction(async (tx) => {
      await tx.delete(schema.rsvps).where(eq(schema.rsvps.guestId, id));
      await tx.delete(schema.seatAssignments).where(eq(schema.seatAssignments.guestId, id));
    });
    await audit(admin.id, "rsvp.clear", id);
    revalidatePath(`/admin/invites/${id}`);
    return ok("Réponse effacée.");
  }
  const parsed = rsvpSchema.safeParse({ status: text(f, "status"), companions: text(f, "companions"), message: text(f, "message") });
  if (!parsed.success) return firstError(parsed.error);
  const outcome = await submitRsvp(guest, parsed.data, { byAdmin: true });
  if (outcome.status === "too_many_companions") return fail(`Maximum ${outcome.max} accompagnant(s) pour cet invité.`);
  await audit(admin.id, "rsvp.record", id, { status: parsed.data.status, companions: parsed.data.companions });
  revalidatePath(`/admin/invites/${id}`);
  return ok("Réponse enregistrée.");
}

export async function deleteGuestAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = idFrom(f);
  // Cascades to tokens, answer, emails, downloads and seats.
  await db().delete(schema.guests).where(eq(schema.guests.id, id));
  await audit(admin.id, "guest.delete", id);
  revalidatePath("/admin/invites");
  redirect("/admin/invites");
}

/* ------------------------------------------------------------------ */
/* Tables et places                                                    */
/* ------------------------------------------------------------------ */

function refreshSeating() {
  updateTag(TAGS.tables);
  revalidatePath("/admin/tables");
}

export async function saveTableAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const parsed = tableSchema.safeParse(Object.fromEntries(["label", "shape", "capacity", "x", "y", "rotation"].map((k) => [k, text(f, k)])));
  if (!parsed.success) return firstError(parsed.error);
  const rawId = text(f, "id");
  const outcome = await saveTable(rawId ? uuid.parse(rawId) : null, { ...parsed.data, ...clampToRoom(parsed.data) });
  if (outcome.status === "duplicate_label") return fail("Une table porte déjà ce nom.");
  if (outcome.status === "occupied_seats_removed") {
    return fail(`Impossible : ${outcome.count} place(s) à retirer sont occupées. Libérez-les d’abord.`);
  }
  await audit(admin.id, rawId ? "table.update" : "table.create", parsed.data.label);
  refreshSeating();
  return ok("Table enregistrée.");
}

export async function moveTableAction(id: string, x: number, y: number): Promise<AdminState> {
  const admin = await requireAdmin();
  const point = clampToRoom({ x: Number.isFinite(x) ? x : 500, y: Number.isFinite(y) ? y : 320 });
  await db().update(schema.venueTables).set(point).where(eq(schema.venueTables.id, uuid.parse(id)));
  await audit(admin.id, "table.move", id);
  refreshSeating();
  return ok("Position enregistrée.");
}

export async function deleteTableAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = idFrom(f);
  await deleteTable(id);
  await audit(admin.id, "table.delete", id);
  refreshSeating();
  return ok("Table supprimée.");
}

export async function assignSeatAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const seatId = idFrom(f, "seatId");
  const guestId = idFrom(f, "guestId");
  const outcome = await adminAssignSeat(seatId, guestId);
  if (outcome.status === "conflict") return fail("Cette place vient d’être prise.");
  if (outcome.status === "no_slot") return fail("Toutes les personnes de cet invité sont déjà placées.");
  await audit(admin.id, "seat.assign", seatId, { guestId });
  refreshSeating();
  return ok("Place attribuée.");
}

export async function releaseSeatAction(_: AdminState, f: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const seatId = idFrom(f, "seatId");
  await releaseSeat(seatId);
  await audit(admin.id, "seat.release", seatId);
  refreshSeating();
  return ok("Place libérée.");
}

export async function removeAllTablesAction(): Promise<AdminState> {
  const admin = await requireAdmin();
  const [{ n }] = await db().select({ n: sql<number>`count(*)::int` }).from(schema.seatAssignments);
  if (n > 0) return fail("Des places sont occupées : libérez-les avant de vider la salle.");
  await db().delete(schema.venueTables);
  await audit(admin.id, "table.delete_all");
  refreshSeating();
  return ok("Salle vidée.");
}

/* ------------------------------------------------------------------ */
/* Erreurs                                                             */
/* ------------------------------------------------------------------ */

export async function clearErrorsAction(): Promise<AdminState> {
  const admin = await requireAdmin();
  await db().delete(schema.errorEvents);
  await audit(admin.id, "errors.clear");
  revalidatePath("/admin/erreurs");
  return ok("Journal vidé.");
}

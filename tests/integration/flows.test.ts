import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { before, beforeEach, describe, it } from "node:test";
import { eq, sql } from "drizzle-orm";
// Same module instance as the `next/headers` alias of tests/tsconfig.json.
import { jar } from "../stubs/next-headers";

type Mod<T extends () => Promise<unknown>> = Awaited<ReturnType<T>>;
const loaders = {
  db: () => import("@/lib/server/db"),
  guests: () => import("@/lib/server/guests"),
  guestSession: () => import("@/lib/server/guest-session"),
  seating: () => import("@/lib/server/seating"),
  stats: () => import("@/lib/server/stats"),
  session: () => import("@/lib/server/auth/session"),
  password: () => import("@/lib/server/auth/password"),
  adminData: () => import("@/lib/server/admin-data"),
  outbox: () => import("@/lib/server/email/outbox"),
};
type Modules = { [K in keyof typeof loaders]: Mod<(typeof loaders)[K]> };
const m = {} as Modules;

before(async () => {
  for (const [key, load] of Object.entries(loaders)) Object.assign(m, { [key]: await load() });
  // The invitation PDF must exist: it is attached to every invitation.
  assert.ok(await m.outbox.readInvitationPdf(), "PDF absent : lancez npm run poster:render");
});

const db = () => m.db.db();
const schema = () => m.db.schema;

/** Asserts that every property listed in `expected` matches `actual`. */
function assertSubset(actual: object | undefined, expected: Record<string, unknown>) {
  assert.ok(actual);
  const picked = Object.fromEntries(Object.keys(expected).map((k) => [k, (actual as Record<string, unknown>)[k]]));
  assert.deepEqual(picked, expected);
}

async function reset() {
  await db().execute(
    sql`truncate guests, venue_tables, admins, rate_limits, audit_log, email_messages, downloads, event_settings restart identity cascade`,
  );
  jar.clear();
}

async function makeGuest(email: string, maxCompanions = 2) {
  const [guest] = await db().insert(schema().guests).values({ email, maxCompanions }).returning();
  return guest;
}

async function makeTable(label: string, capacity: number) {
  const result = await m.seating.saveTable(null, { label, shape: "round", capacity, x: 200, y: 200, rotation: 0 });
  if (result.status !== "saved") throw new Error(result.status);
  const seats = await db().select().from(schema().seats).where(eq(schema().seats.tableId, result.id)).orderBy(schema().seats.number);
  return { id: result.id, seats };
}

const yes = (companions = 0) => ({ status: "attending" as const, companions, message: "" });
const no = { status: "declined" as const, companions: 0, message: "" };

describe("demande d'invitation", () => {
  beforeEach(reset);

  it("enregistre l'adresse, envoie le PDF et ne crée AUCUNE réponse de présence", async () => {
    const before = await readdir(".data/outbox").catch(() => []);
    const outcome = await m.guests.requestInvitation({ email: "a@example.test", name: "Ama", ip: "10.0.0.1" });
    assert.equal(outcome.status, "sent");
    const [mail] = await db().select().from(schema().emailMessages);
    assertSubset(mail, { kind: "invitation", status: "sent", recipient: "a@example.test" });
    assert.equal((await db().select().from(schema().rsvps)).length, 0);
    assert.ok((await readdir(".data/outbox")).length > before.length);
    assertSubset(await m.stats.getDashboardStats(), {
      guests: 1,
      invitationRequests: 1,
      guestsWithInvitationSent: 1,
      attending: 0,
      totalAttendees: 0,
      downloads: 0,
    });
  });

  it("ne renvoie pas deux emails identiques en moins de 5 minutes", async () => {
    await m.guests.requestInvitation({ email: "b@example.test", name: "", ip: "10.0.0.2" });
    const again = await m.guests.requestInvitation({ email: "b@example.test", name: "", ip: "10.0.0.2" });
    assert.equal(again.status, "recently_sent");
    assert.equal((await db().select().from(schema().emailMessages)).length, 1);
    assert.equal((await m.stats.getDashboardStats()).invitationRequests, 2);
  });

  it("limite les demandes répétées pour une même adresse", async () => {
    const input = { email: "c@example.test", name: "", ip: "10.0.0.3" };
    for (let i = 0; i < 4; i++) await m.guests.requestInvitation(input);
    assert.equal((await m.guests.requestInvitation(input)).status, "rate_limited");
  });

  it("compte les téléchargements sans toucher à la présence", async () => {
    const guest = await makeGuest("d@example.test");
    await m.guests.recordDownload(guest.id);
    await m.guests.recordDownload(guest.id);
    assertSubset(await m.stats.getDashboardStats(), { downloads: 2, attending: 0, noAnswer: 1 });
  });
});

describe("liens personnels", () => {
  beforeEach(reset);

  it("résout un jeton valide et rejette les jetons faux ou expirés", async () => {
    const guest = await makeGuest("e@example.test");
    const token = await m.guestSession.issueAccessToken(guest.id);
    assert.equal((await m.guestSession.guestFromToken(token))?.email, "e@example.test");
    assert.equal(await m.guestSession.guestFromToken("x".repeat(43)), null);
    assert.equal(await m.guestSession.guestFromToken("' or 1=1 --"), null);
    const [stored] = await db().select().from(schema().accessTokens);
    assert.notEqual(stored.tokenHash, token);
    await db().update(schema().accessTokens).set({ expiresAt: new Date(Date.now() - 1000) });
    assert.equal(await m.guestSession.guestFromToken(token), null);
  });
});

describe("confirmation de présence", () => {
  beforeEach(reset);

  it("confirme, compte les accompagnants, puis enregistre un changement d'avis", async () => {
    const guest = await makeGuest("f@example.test");
    assertSubset(await m.guests.submitRsvp(guest, { ...yes(2), message: "Hâte !" }), { status: "saved", emailSent: true });
    assertSubset(await m.stats.getDashboardStats(), { attending: 1, totalAttendees: 3, declined: 0 });
    assert.equal((await m.guests.submitRsvp(guest, no)).status, "saved");
    assertSubset(await m.stats.getDashboardStats(), { attending: 0, totalAttendees: 0, declined: 1 });
    const kinds = (await db().select().from(schema().emailMessages)).map((x) => x.kind).sort();
    assert.deepEqual(kinds, ["rsvp_attending", "rsvp_declined"]);
  });

  it("refuse plus d'accompagnants qu'autorisé", async () => {
    const guest = await makeGuest("g@example.test", 1);
    assert.deepEqual(await m.guests.submitRsvp(guest, yes(5)), { status: "too_many_companions", max: 1 });
    assert.equal((await db().select().from(schema().rsvps)).length, 0);
  });

  it("filtre et recherche les invités sans interpréter les jokers SQL", async () => {
    const attending = await makeGuest("yes@example.test");
    await makeGuest("pending@example.test");
    await m.guests.submitRsvp(attending, yes());
    const emails = async (q: string, f: "all" | "attending" | "none") => (await m.adminData.listGuests(q, f)).map((g) => g.email);
    assert.deepEqual(await emails("", "attending"), ["yes@example.test"]);
    assert.deepEqual(await emails("", "none"), ["pending@example.test"]);
    assert.equal((await emails("%", "all")).length, 0);
    assert.equal((await emails("PENDING", "all")).length, 1);
  });
});

describe("plan de table", () => {
  beforeEach(reset);

  async function confirmed(email: string, companions = 0) {
    const guest = await makeGuest(email);
    await m.guests.submitRsvp(guest, yes(companions), { byAdmin: true });
    return guest;
  }

  it("exige une présence confirmée et respecte la taille du groupe", async () => {
    const table = await makeTable("T1", 4);
    const guest = await makeGuest("h@example.test");
    assert.deepEqual(await m.seating.reserveSeats(guest.id, [table.seats[0].id], "free"), { status: "not_allowed", reason: "rsvp" });
    await m.guests.submitRsvp(guest, yes(1), { byAdmin: true });
    const ids = table.seats.map((s) => s.id);
    assert.deepEqual(await m.seating.reserveSeats(guest.id, ids.slice(0, 3), "free"), { status: "too_many", max: 2 });
    assert.deepEqual(await m.seating.reserveSeats(guest.id, ids.slice(0, 1), "assigned"), { status: "not_allowed", reason: "mode" });
    assert.deepEqual(await m.seating.reserveSeats(guest.id, ids.slice(0, 2), "free"), { status: "saved", count: 2 });
  });

  it("n'attribue jamais la même place deux fois, même en simultané", async () => {
    const table = await makeTable("T2", 2);
    const guests = [];
    for (let i = 0; i < 6; i++) guests.push(await confirmed(`race${i}@example.test`));
    const results = await Promise.all(guests.map((g) => m.seating.reserveSeats(g.id, [table.seats[0].id], "free")));
    assert.equal(results.filter((r) => r.status === "saved").length, 1);
    assert.equal(results.filter((r) => r.status === "conflict").length, 5);
    assert.equal((await db().select().from(schema().seatAssignments)).length, 1);
  });

  it("conserve l'ancienne place si la nouvelle est prise", async () => {
    const table = await makeTable("T3", 3);
    const a = await confirmed("i@example.test");
    const b = await confirmed("j@example.test");
    await m.seating.reserveSeats(a.id, [table.seats[0].id], "free");
    await m.seating.reserveSeats(b.id, [table.seats[1].id], "free");
    assert.equal((await m.seating.reserveSeats(a.id, [table.seats[1].id], "free")).status, "conflict");
    const plan = await m.seating.getSeatingPlan(a.id);
    assert.deepEqual(plan[0].seats.filter((s) => s.mine).map((s) => s.number), [1]);
    // Public view: availability only, no identity.
    assert.ok(!JSON.stringify(await m.seating.getSeatingPlan(null)).includes("@example.test"));
  });

  it("libère les places après une absence et protège la capacité", async () => {
    const table = await makeTable("T4", 4);
    const guest = await confirmed("k@example.test");
    assert.equal((await m.seating.adminAssignSeat(table.seats[3].id, guest.id)).status, "saved");
    assert.equal((await m.seating.adminAssignSeat(table.seats[2].id, guest.id)).status, "no_slot");
    const shape = { shape: "round" as const, x: 200, y: 200, rotation: 0 };
    assert.deepEqual(await m.seating.saveTable(table.id, { ...shape, label: "T4", capacity: 2 }), {
      status: "occupied_seats_removed",
      count: 1,
    });
    assert.equal((await m.seating.saveTable(null, { ...shape, label: "T4", capacity: 2 })).status, "duplicate_label");
    await m.guests.submitRsvp(guest, no, { byAdmin: true });
    assert.equal((await db().select().from(schema().seatAssignments)).length, 0);
  });
});

describe("administration", () => {
  const EMAIL = "admin@example.test";
  const PASSWORD = "Un-Mot-De-Passe-De-Test-42";

  beforeEach(async () => {
    await reset();
    await db().insert(schema().admins).values({ email: EMAIL, passwordHash: await m.password.hashPassword(PASSWORD) });
  });

  it("stocke un hash Argon2id", async () => {
    const [admin] = await db().select().from(schema().admins);
    assert.match(admin.passwordHash, /^\$argon2id\$/);
    assert.ok(!admin.passwordHash.includes(PASSWORD));
  });

  it("ouvre une session, la vérifie puis la détruit", async () => {
    await assert.rejects(() => m.session.requireAdmin(), /REDIRECT:\/admin\/login/);
    assert.deepEqual(await m.session.login(EMAIL, PASSWORD, "10.1.0.1"), { ok: true });
    assert.equal((await m.session.currentAdmin())?.email, EMAIL);
    const [session] = await db().select().from(schema().adminSessions);
    assert.ok(![...jar.values()].includes(session.tokenHash));
    await m.session.logout("current");
    assert.equal(await m.session.currentAdmin(), null);
  });

  it("expire après inactivité", async () => {
    await m.session.login(EMAIL, PASSWORD, "10.1.0.2");
    await db().update(schema().adminSessions).set({ lastSeenAt: new Date(Date.now() - 9 * 3_600_000) });
    assert.equal(await m.session.currentAdmin(), null);
  });

  it("répond pareil pour un compte inconnu et verrouille après 5 échecs", async () => {
    assert.deepEqual(await m.session.login("nobody@example.test", PASSWORD, "10.1.0.3"), { ok: false, reason: "invalid" });
    for (let i = 0; i < 4; i++) assert.equal((await m.session.login(EMAIL, "faux", "10.1.0.4")).ok, false);
    assert.deepEqual(await m.session.login(EMAIL, "faux", "10.1.0.4"), { ok: false, reason: "locked" });
    assert.deepEqual(await m.session.login(EMAIL, PASSWORD, "10.1.0.4"), { ok: false, reason: "locked" });
    assert.equal(jar.size, 0);
  });
});

import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* Enums                                                               */
/* ------------------------------------------------------------------ */

export const guestSource = pgEnum("guest_source", ["self", "admin"]);
export const rsvpStatus = pgEnum("rsvp_status", ["attending", "declined"]);
export const emailKind = pgEnum("email_kind", ["invitation", "rsvp_attending", "rsvp_declined", "admin_notice"]);
export const emailStatus = pgEnum("email_status", ["pending", "sending", "sent", "failed"]);
export const tableShape = pgEnum("table_shape", ["round", "rect"]);
export const assignedBy = pgEnum("assigned_by", ["guest", "admin"]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/* ------------------------------------------------------------------ */
/* Guests & invitations                                                */
/* ------------------------------------------------------------------ */

export const guests = pgTable(
  "guests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Always stored trimmed + lower-cased (see lib/validation). */
    email: text("email").notNull(),
    displayName: text("display_name"),
    source: guestSource("source").notNull().default("self"),
    maxCompanions: smallint("max_companions").notNull().default(2),
    invitationRequestedAt: timestamp("invitation_requested_at", { withTimezone: true }),
    invitationRequestCount: integer("invitation_request_count").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("guests_email_unique").on(t.email),
    check("guests_max_companions_range", sql`${t.maxCompanions} between 0 and 20`),
  ],
);

/** Personal links sent by email. Only the SHA-256 hash of the token is stored. */
export const accessTokens = pgTable(
  "access_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    useCount: integer("use_count").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("access_tokens_hash_unique").on(t.tokenHash), index("access_tokens_guest_idx").on(t.guestId)],
);

export const rsvps = pgTable(
  "rsvps",
  {
    guestId: uuid("guest_id")
      .primaryKey()
      .references(() => guests.id, { onDelete: "cascade" }),
    status: rsvpStatus("status").notNull(),
    companions: smallint("companions").notNull().default(0),
    message: text("message"),
    respondedAt: timestamp("responded_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    /** True when the answer was recorded by an administrator on behalf of the guest. */
    recordedByAdmin: boolean("recorded_by_admin").notNull().default(false),
  },
  (t) => [
    check("rsvps_companions_range", sql`${t.companions} between 0 and 20`),
    check("rsvps_declined_no_companions", sql`${t.status} = 'attending' or ${t.companions} = 0`),
    index("rsvps_status_idx").on(t.status),
  ],
);

/** Outbox: every email goes through this table, its status reflects the SMTP server answer. */
export const emailMessages = pgTable(
  "email_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    guestId: uuid("guest_id").references(() => guests.id, { onDelete: "cascade" }),
    kind: emailKind("kind").notNull(),
    recipient: text("recipient").notNull(),
    status: emailStatus("status").notNull().default("pending"),
    attempts: smallint("attempts").notNull().default(0),
    lastErrorCode: text("last_error_code"),
    smtpMessageId: text("smtp_message_id"),
    createdAt: createdAt(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
  },
  (t) => [index("email_messages_guest_idx").on(t.guestId), index("email_messages_status_idx").on(t.status)],
);

export const downloads = pgTable(
  "downloads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    guestId: uuid("guest_id").references(() => guests.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [index("downloads_guest_idx").on(t.guestId)],
);

/* ------------------------------------------------------------------ */
/* Editable content                                                    */
/* ------------------------------------------------------------------ */

/** Single row (id = 1) holding the event information as validated JSON. */
export const eventSettings = pgTable("event_settings", {
  id: smallint("id").primaryKey().default(1),
  data: jsonb("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const programItems = pgTable(
  "program_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    day: text("day").notNull(), // YYYY-MM-DD
    time: text("time"), // HH:mm
    timePrefix: text("time_prefix"), // ex. « à partir de »
    title: text("title").notNull(),
    description: text("description"),
    location: text("location"),
    note: text("note"),
    imagePath: text("image_path"),
    imageAlt: text("image_alt"),
    position: integer("position").notNull().default(0),
    published: boolean("published").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("program_items_order_idx").on(t.day, t.position)],
);

export const photos = pgTable(
  "photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    src: text("src").notNull(), // chemin public, ex. /photos/couple-soiree.jpg
    alt: text("alt").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    position: integer("position").notNull().default(0),
    featured: boolean("featured").notNull().default(false),
    published: boolean("published").notNull().default(true),
    credit: text("credit"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("photos_src_unique").on(t.src)],
);

/* ------------------------------------------------------------------ */
/* Seating                                                             */
/* ------------------------------------------------------------------ */

export const venueTables = pgTable(
  "venue_tables",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    label: text("label").notNull(),
    shape: tableShape("shape").notNull().default("round"),
    capacity: smallint("capacity").notNull(),
    /** Position of the table centre in the room coordinate system (0–1000 × 0–640). */
    x: integer("x").notNull(),
    y: integer("y").notNull(),
    rotation: smallint("rotation").notNull().default(0),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("venue_tables_label_unique").on(t.label),
    check("venue_tables_capacity_range", sql`${t.capacity} between 1 and 30`),
  ],
);

export const seats = pgTable(
  "seats",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tableId: uuid("table_id")
      .notNull()
      .references(() => venueTables.id, { onDelete: "cascade" }),
    number: smallint("number").notNull(),
  },
  (t) => [uniqueIndex("seats_table_number_unique").on(t.tableId, t.number)],
);

/**
 * A seat can be held by one person only (seat_id unique) and a guest slot
 * (0 = the guest, 1..n = companions) can hold one seat only. These two
 * constraints make double bookings impossible, even under concurrency.
 */
export const seatAssignments = pgTable(
  "seat_assignments",
  {
    seatId: uuid("seat_id")
      .primaryKey()
      .references(() => seats.id, { onDelete: "cascade" }),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    slot: smallint("slot").notNull(),
    assignedBy: assignedBy("assigned_by").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("seat_assignments_guest_slot_unique").on(t.guestId, t.slot)],
);

/* ------------------------------------------------------------------ */
/* Administration                                                      */
/* ------------------------------------------------------------------ */

export const admins = pgTable(
  "admins",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    failedAttempts: smallint("failed_attempts").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("admins_email_unique").on(t.email)],
);

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("admin_sessions_hash_unique").on(t.tokenHash)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    adminId: uuid("admin_id").references(() => admins.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    target: text("target"),
    meta: jsonb("meta"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_log_created_idx").on(t.createdAt)],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

/* ------------------------------------------------------------------ */
/* Media                                                               */
/* ------------------------------------------------------------------ */

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/**
 * Photos uploaded from the administration. Stored in the database because the
 * hosting file system is read-only/ephemeral; images are resized before insert.
 */
export const media = pgTable("media", {
  id: uuid("id").primaryKey().defaultRandom(),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  createdAt: createdAt(),
});

/* ------------------------------------------------------------------ */
/* Error capture                                                       */
/* ------------------------------------------------------------------ */

/** One row per distinct error (grouped by fingerprint). Messages are sanitised. */
export const errorEvents = pgTable(
  "error_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fingerprint: text("fingerprint").notNull(),
    source: text("source").notNull(),
    message: text("message").notNull(),
    path: text("path"),
    digest: text("digest"),
    stack: text("stack"),
    count: integer("count").notNull().default(1),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("error_events_fingerprint_unique").on(t.fingerprint), index("error_events_last_seen_idx").on(t.lastSeenAt)],
);

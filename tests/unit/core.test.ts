import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { DEFAULT_EVENT_SETTINGS, DEFAULT_PROGRAM } from "@/lib/content/defaults";
import { eventTimestamp, formatDotDate, formatLongDate, formatTime, mapsSearchUrl } from "@/lib/format";
import { posterFingerprint } from "@/lib/poster-fingerprint";
import { chairPositions, clampToRoom } from "@/lib/room";
import { createSignedToken, generateToken, hashToken, verifySignedToken } from "@/lib/server/crypto";
import { invitationEmail } from "@/lib/server/email/templates";
import { programItemSchema } from "@/lib/validation/admin";
import { eventSettingsSchema } from "@/lib/validation/event";
import { emailField, invitationRequestSchema, rsvpSchema } from "@/lib/validation/forms";

describe("dates et formats", () => {
  it("calcule le jour de la semaine à partir de la date", () => {
    assert.equal(formatLongDate("2026-12-19"), "samedi 19 décembre 2026");
    // Le programme fourni annonçait « mercredi 17 » : le 17/12/2026 est un jeudi.
    assert.match(formatLongDate("2026-12-17"), /^jeudi/);
  });
  it("formate l'heure et la date courte", () => {
    assert.equal(formatTime("08:30").replace(/\s/g, " "), "8 h 30");
    assert.equal(formatDotDate("2026-12-19"), "19 · 12 · 2026");
  });
  it("convertit l'instant de la cérémonie (Lomé = UTC)", () => {
    assert.equal(eventTimestamp("2026-12-19", "10:00", "Africa/Lome"), Date.UTC(2026, 11, 19, 10, 0));
    assert.equal(eventTimestamp("2026-07-01", "10:00", "Europe/Paris"), Date.UTC(2026, 6, 1, 8, 0));
  });
  it("génère une recherche cartographique sans lien configuré", () => {
    assert.ok(mapsSearchUrl(DEFAULT_EVENT_SETTINGS).includes("google.com/maps/search"));
    assert.equal(mapsSearchUrl({ ...DEFAULT_EVENT_SETTINGS, mapsUrl: "https://example.org/x" }), "https://example.org/x");
  });
});

describe("validation", () => {
  it("normalise et valide les adresses email", () => {
    assert.equal(emailField.parse("  Invite@Example.COM "), "invite@example.com");
    for (const bad of ["", "abc", "a@b", "a b@c.com"]) assert.equal(emailField.safeParse(bad).success, false, bad);
  });
  it("rejette le champ piège rempli", () => {
    const base = { email: "a@example.com", startedAt: "1000" };
    assert.equal(invitationRequestSchema.safeParse(base).success, true);
    assert.equal(invitationRequestSchema.safeParse({ ...base, website: "http://spam" }).success, false);
  });
  it("remet à zéro les accompagnants d'une absence", () => {
    assert.equal(rsvpSchema.parse({ status: "declined", companions: "3" }).companions, 0);
    assert.equal(rsvpSchema.safeParse({ status: "maybe" }).success, false);
  });
  it("accepte les valeurs par défaut de l'événement et le programme initial", () => {
    assert.equal(eventSettingsSchema.safeParse(DEFAULT_EVENT_SETTINGS).success, true);
    assert.equal(DEFAULT_PROGRAM.length, 3);
  });
  it("refuse une image de programme externe", () => {
    const item = { day: "2026-12-19", time: "", timePrefix: "", title: "X", description: "", location: "", note: "" };
    assert.equal(programItemSchema.safeParse({ ...item, imagePath: "" }).success, true);
    assert.equal(programItemSchema.safeParse({ ...item, imagePath: "https://evil.example/a.jpg" }).success, false);
  });
  it("détecte une affiche obsolète", () => {
    const reference = posterFingerprint(DEFAULT_EVENT_SETTINGS);
    assert.notEqual(posterFingerprint({ ...DEFAULT_EVENT_SETTINGS, time: "11:00" }), reference);
    assert.equal(posterFingerprint({ ...DEFAULT_EVENT_SETTINGS, dressCode: "x" }), reference);
  });
});

describe("jetons", () => {
  it("génère des jetons uniques et ne stocke qu'une empreinte", () => {
    const token = generateToken();
    assert.notEqual(token, generateToken());
    assert.equal(token.length, 43);
    assert.match(hashToken(token), /^[0-9a-f]{64}$/);
  });
  it("vérifie signature et expiration", () => {
    const token = createSignedToken("download:abc", 60);
    assert.equal(verifySignedToken(token), "download:abc");
    assert.equal(verifySignedToken(`${token}x`), null);
    const [, signature] = token.split(".");
    const forged = Buffer.from("download:zzz|9999999999").toString("base64url");
    assert.equal(verifySignedToken(`${forged}.${signature}`), null);
    mock.timers.enable({ apis: ["Date"], now: Date.now() + 61_000 });
    assert.equal(verifySignedToken(token), null);
    mock.timers.reset();
  });
});

describe("emails", () => {
  it("échappe le contenu saisi par l'utilisateur", () => {
    const mail = invitationEmail({
      settings: DEFAULT_EVENT_SETTINGS,
      siteUrl: "https://example.org",
      rsvpUrl: "https://example.org/r/abc",
      name: '<img src=x onerror="alert(1)">',
    });
    assert.ok(!mail.html.includes("<img src=x"));
    assert.ok(mail.html.includes("&lt;img"));
    assert.ok(mail.text.includes("https://example.org/r/abc"));
    assert.ok(mail.subject.includes("Élisabeth & Habib"));
  });
});

describe("plan de salle", () => {
  it("place autant de chaises que de places", () => {
    assert.equal(chairPositions("round", 8).length, 8);
    assert.equal(chairPositions("rect", 7).length, 7);
  });
  it("garde les tables dans la salle", () => {
    assert.deepEqual(clampToRoom({ x: -50, y: 9999 }), { x: 70, y: 570 });
  });
});

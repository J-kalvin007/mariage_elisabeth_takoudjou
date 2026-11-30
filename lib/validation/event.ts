import { z } from "zod";

const shortText = (max = 160) => z.string().trim().max(max);
const optionalText = (max = 160) => z.string().trim().max(max).default("");

export const contactSchema = z.object({
  role: shortText(60).min(1, "Rôle requis"),
  name: optionalText(80),
  phone: optionalText(40),
  email: z.union([z.literal(""), z.email().max(160)]).default(""),
});

export const eventSettingsSchema = z.object({
  brideFirstName: shortText(40).min(1),
  brideLastName: shortText(40).min(1),
  groomFirstName: shortText(40).min(1),
  groomLastName: shortText(40).min(1),
  /** Initiales du monogramme (dessiné en SVG dans le logo). */
  ceremonyTitle: shortText(60).min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format AAAA-MM-JJ"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Format HH:MM"),
  timezone: shortText(60).min(1),
  invitationLine: shortText(220).min(1),
  welcomeMessage: shortText(160).min(1),
  blessing: shortText(120).min(1),
  venueName: shortText(120).min(1),
  venueDirections: optionalText(240),
  venueCity: shortText(80).min(1),
  mapsUrl: z.union([z.literal(""), z.url().max(500)]).default(""),
  dressCode: optionalText(1200),
  contacts: z.array(contactSchema).max(8).default([]),
  dedication: z.object({
    title: shortText(80).min(1),
    text: shortText(1200).min(1),
    signature: shortText(80).min(1),
    role: optionalText(80),
  }),
  developer: z.object({
    email: z.union([z.literal(""), z.email().max(160)]).default(""),
    phone: optionalText(40),
    website: z.union([z.literal(""), z.url().max(300)]).default(""),
  }),
  seatingMode: z.enum(["free", "assigned", "hidden"]),
  seatingIsExample: z.boolean(),
  defaultMaxCompanions: z.number().int().min(0).max(10),
  rsvpOpen: z.boolean(),
});

export type EventSettings = z.infer<typeof eventSettingsSchema>;
export type EventContact = z.infer<typeof contactSchema>;
export type SeatingMode = EventSettings["seatingMode"];

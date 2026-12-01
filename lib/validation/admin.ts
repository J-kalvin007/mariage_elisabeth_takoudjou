import { z } from "zod";
import { emailField } from "./forms";

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum.`)
    .transform((v) => v || null);

export const programItemSchema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date requise."),
  time: z
    .string()
    .regex(/^(\d{2}:\d{2})?$/, "Heure invalide.")
    .transform((v) => v || null),
  timePrefix: optional(30),
  title: z.string().trim().min(1, "Titre requis.").max(120),
  description: optional(800),
  location: optional(160),
  note: optional(240),
  imagePath: z
    .string()
    .regex(/^(\/(photos|media)\/[A-Za-z0-9._-]+)?$/, "Image invalide.")
    .transform((v) => v || null),
});

export const photoSchema = z.object({
  alt: z.string().trim().min(3, "Décrivez la photo (texte alternatif).").max(240),
  credit: optional(120),
});

export const guestSchema = z.object({
  email: emailField,
  displayName: optional(80),
  maxCompanions: z.coerce.number().int().min(0).max(20),
});

export const tableSchema = z.object({
  label: z.string().trim().min(1, "Nom de table requis.").max(30),
  shape: z.enum(["round", "rect"]),
  capacity: z.coerce.number().int().min(1, "Au moins 1 place.").max(30, "30 places maximum."),
  x: z.coerce.number().int().min(0).max(1000),
  y: z.coerce.number().int().min(0).max(640),
  rotation: z.coerce.number().int().min(-180).max(180),
});

export const uuid = z.uuid();

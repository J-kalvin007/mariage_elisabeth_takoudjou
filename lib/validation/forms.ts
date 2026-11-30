import { z } from "zod";

/** Normalised email: trimmed, lower-cased, RFC-compatible, bounded length. */
export const emailField = z
  .string({ error: "Adresse email requise." })
  .trim()
  .toLowerCase()
  .min(1, "Adresse email requise.")
  .max(254, "Adresse email trop longue.")
  .pipe(z.email({ error: "Cette adresse email ne semble pas valide." }));

export const invitationRequestSchema = z.object({
  email: emailField,
  name: z.string().trim().max(80, "Nom trop long (80 caractères maximum).").optional().default(""),
  /** Honeypot: must stay empty (hidden from humans). */
  website: z.string().max(0).optional().default(""),
  /** Form render timestamp, used to reject instant bot submissions. */
  startedAt: z.coerce.number().int().positive(),
});

export const rsvpSchema = z
  .object({
    status: z.enum(["attending", "declined"], { error: "Merci d'indiquer votre réponse." }),
    companions: z.coerce.number().int().min(0).max(20).default(0),
    message: z.string().trim().max(500, "Message trop long (500 caractères maximum).").optional().default(""),
  })
  .transform((v) => (v.status === "declined" ? { ...v, companions: 0 } : v));

export const adminLoginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Mot de passe requis.").max(256),
});

export const seatSelectionSchema = z.object({
  seatIds: z.array(z.uuid()).max(21),
});

export type FieldErrors = Partial<Record<string, string>>;

/** Flattens zod issues into `{ field: firstMessage }` for form display. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

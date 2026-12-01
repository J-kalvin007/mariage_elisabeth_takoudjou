"use server";

import { revalidatePath } from "next/cache";
import { clearGuestCookie, currentGuest } from "@/lib/server/guest-session";
import { submitRsvp } from "@/lib/server/guests";
import { rateLimit } from "@/lib/server/rate-limit";
import { fieldErrors, rsvpSchema, type FieldErrors } from "@/lib/validation/forms";

export type RsvpFormState =
  | { status: "idle" }
  | { status: "saved"; answer: "attending" | "declined"; emailSent: boolean | null }
  | { status: "error"; message: string; errors?: FieldErrors };

export async function submitRsvpAction(_previous: RsvpFormState, formData: FormData): Promise<RsvpFormState> {
  // The guest identity comes exclusively from the HttpOnly cookie, never from the form.
  const guest = await currentGuest();
  if (!guest) return { status: "error", message: "Votre session a expiré. Rouvrez le lien reçu par email." };

  const parsed = rsvpSchema.safeParse({
    status: formData.get("status"),
    companions: formData.get("companions") ?? 0,
    message: formData.get("message") ?? "",
  });
  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    return { status: "error", message: errors.status ?? "Vérifiez votre réponse.", errors };
  }

  const limit = await rateLimit("rsvp", guest.id, 20, 60 * 60);
  if (!limit.allowed) return { status: "error", message: "Trop de modifications. Réessayez dans une heure." };

  try {
    const outcome = await submitRsvp(guest, parsed.data);
    if (outcome.status === "closed") return { status: "error", message: "Les réponses sont désormais closes. Contactez la famille." };
    if (outcome.status === "too_many_companions") {
      return { status: "error", message: `Vous pouvez être accompagné·e de ${outcome.max} personne(s) au maximum.` };
    }
    revalidatePath("/presence");
    return { status: "saved", answer: parsed.data.status, emailSent: outcome.emailSent };
  } catch (error) {
    console.error("rsvp failed:", error instanceof Error ? error.name : "unknown");
    return { status: "error", message: "La réponse n’a pas pu être enregistrée. Réessayez." };
  }
}

export async function forgetGuestAction(): Promise<void> {
  await clearGuestCookie();
  revalidatePath("/presence");
}

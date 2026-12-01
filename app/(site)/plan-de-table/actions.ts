"use server";

import { revalidatePath } from "next/cache";
import { getEventSettings } from "@/lib/server/content";
import { currentGuest } from "@/lib/server/guest-session";
import { rateLimit } from "@/lib/server/rate-limit";
import { reserveSeats } from "@/lib/server/seating";
import { seatSelectionSchema } from "@/lib/validation/forms";

export type SeatActionState = { ok: boolean; message: string };

export async function reserveSeatsAction(seatIds: string[]): Promise<SeatActionState> {
  const guest = await currentGuest();
  if (!guest) return { ok: false, message: "Ouvrez d’abord le lien personnel reçu par email." };
  const parsed = seatSelectionSchema.safeParse({ seatIds });
  if (!parsed.success) return { ok: false, message: "Sélection invalide." };
  const limit = await rateLimit("seats", guest.id, 60, 60 * 60);
  if (!limit.allowed) return { ok: false, message: "Trop de changements. Réessayez plus tard." };

  const settings = await getEventSettings();
  const outcome = await reserveSeats(guest.id, parsed.data.seatIds, settings.seatingMode);
  revalidatePath("/plan-de-table");
  switch (outcome.status) {
    case "saved":
      return { ok: true, message: outcome.count ? "Vos places sont réservées." : "Vos places ont été libérées." };
    case "conflict":
      return { ok: false, message: "Une de ces places vient d’être prise. Le plan est actualisé : choisissez-en une autre." };
    case "too_many":
      return { ok: false, message: `Vous pouvez réserver ${outcome.max} place(s) au maximum.` };
    case "not_allowed":
      return {
        ok: false,
        message: outcome.reason === "rsvp" ? "Confirmez d’abord votre présence." : "Les places sont attribuées par l’organisation.",
      };
    default:
      return { ok: false, message: "Sélection invalide. Actualisez la page." };
  }
}

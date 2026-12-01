import type { EventSettings } from "./validation/event";

/**
 * Empreinte des informations imprimées sur l'affiche. Si elle diffère de celle
 * enregistrée lors du dernier rendu PDF, l'administration signale que le PDF
 * est obsolète.
 */
export function posterFingerprint(s: EventSettings): string {
  return JSON.stringify([
    s.brideFirstName,
    s.brideLastName,
    s.groomFirstName,
    s.groomLastName,
    s.ceremonyTitle,
    s.date,
    s.time,
    s.invitationLine,
    s.welcomeMessage,
    s.blessing,
    s.venueName,
    s.venueDirections,
    s.venueCity,
  ]);
}

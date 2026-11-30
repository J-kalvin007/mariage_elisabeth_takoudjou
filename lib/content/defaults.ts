import type { EventSettings } from "@/lib/validation/event";

/**
 * Valeurs initiales de l'événement.
 *
 * Arbitrages documentés dans app/docs/01-plan-action.md (section 3) :
 * les valeurs proviennent de l'affiche et du programme fournis ; elles sont
 * modifiables à tout moment depuis l'administration (rubrique « Événement »).
 */
export const DEFAULT_EVENT_SETTINGS: EventSettings = {
  brideFirstName: "Élisabeth",
  brideLastName: "Takoudjou",
  groomFirstName: "Habib",
  groomLastName: "Koko",
  ceremonyTitle: "Mariage religieux",
  date: "2026-12-19",
  time: "10:00",
  timezone: "Africa/Lome",
  invitationLine: "ont l'honneur de vous inviter au mariage religieux de leurs enfants",
  welcomeMessage: "Votre présence nous fera honneur et joie.",
  blessing: "Soyez richement bénis.",
  venueName: "Église Rencontre Prophétique Internationale",
  venueDirections: "Dans le von de la station April, au carrefour Limousine d'Avédji",
  venueCity: "Lomé, Togo",
  mapsUrl: "",
  dressCode: "",
  contacts: [],
  dedication: {
    title: "À ma grande sœur",
    text:
      "À ma grande sœur chérie, cette création est le fruit de ma passion, de mon talent et de tout l'amour que j'ai pour toi. " +
      "J'espère que cette journée sera aussi merveilleuse que le bonheur que tu mérites.",
    signature: "Avec tout mon amour, ton petit frère Calvin.",
    role: "Calvin — Développeur Full-Stack",
  },
  developer: { email: "", phone: "", website: "" },
  seatingMode: "free",
  seatingIsExample: true,
  defaultMaxCompanions: 2,
  rsvpOpen: true,
};

/** Programme initial, tiré du programme officiel diffusé (image 02). */
export const DEFAULT_PROGRAM = [
  {
    day: "2026-12-15",
    time: "08:30",
    timePrefix: null,
    title: "Célébration du mariage civil",
    location: "Mairie d'Adidogomé — Golfe 7",
    note: "Dans le von de l'agence Ecobank",
  },
  {
    day: "2026-12-17",
    time: "10:00",
    timePrefix: "à partir de",
    title: "Célébration du mariage coutumier",
    location: "Maison familiale, Avédji Limousine",
    note: "Dans le von de la station April, en face de l'Église Rencontre Prophétique Internationale",
  },
  {
    day: "2026-12-19",
    time: "10:00",
    timePrefix: null,
    title: "Célébration du mariage religieux",
    location: "Église Rencontre Prophétique Internationale",
    note: "Avédji Limousine, dans le von de la station April",
  },
] as const;

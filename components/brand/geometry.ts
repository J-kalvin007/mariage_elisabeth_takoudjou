/**
 * Géométrie de l'identité « La Mandorle ».
 * Deux cercles de rayon 30 dont chaque centre est sur le cercle de l'autre
 * (vesica piscis) ; leur intersection forme la mandorle.
 * Toutes les déclinaisons (logo, favicon, cadres, enveloppe) en dérivent.
 */
export const SYMBOL_VIEWBOX = "0 0 120 120";

export const CIRCLES = [
  { cx: 45, cy: 60, r: 30 },
  { cx: 75, cy: 60, r: 30 },
] as const;

/** Mandorle (intersection) : sommets en (60, 34.02) et (60, 85.98). */
export const MANDORLA_PATH = "M60 34.02A30 30 0 0 1 60 85.98A30 30 0 0 1 60 34.02Z";

/**
 * Monogramme E·H : le bras médian du E se prolonge et devient la barre du H.
 * « Leurs deux lettres tiennent par le même trait. »
 */
export const MONOGRAM_PATH = [
  "M50.5 52V68", // fût du E
  "M50.5 52H56.5", // bras haut
  "M50.5 68H56.5", // bras bas
  "M50.5 60H69.5", // bras médian = barre du H
  "M60.5 52V68", // fût gauche du H
  "M69.5 52V68", // fût droit du H
].join("");

/** Arche en ogive (cadres photo), en coordonnées de boîte englobante 0–1. */
export const ARCH_PATH_BBOX = "M0 1V0.3C0 0.14 0.2 0.035 0.5 0C0.8 0.035 1 0.14 1 0.3V1Z";

/** Mandorle complète en coordonnées de boîte englobante 0–1. */
export const MANDORLA_PATH_BBOX = "M0.5 0C0.85 0.12 1 0.3 1 0.5C1 0.7 0.85 0.88 0.5 1C0.15 0.88 0 0.7 0 0.5C0 0.3 0.15 0.12 0.5 0Z";

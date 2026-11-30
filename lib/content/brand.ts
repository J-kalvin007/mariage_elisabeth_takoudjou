/**
 * Palette officielle « La Mandorle » — source unique pour le site, la page
 * Couleurs, la charte et les emails. Voir app/docs/02-charte-graphique.md.
 */
export const PALETTE = [
  {
    token: "nuit",
    name: "Nuit de Lomé",
    hex: "#121B33",
    rgb: "18 · 27 · 51",
    cmyk: "95 · 85 · 45 · 60",
    role: "Couleur principale sombre : titres, aplats nobles, fond négatif.",
  },
  {
    token: "ceremonie",
    name: "Bleu cérémonie",
    hex: "#24355F",
    rgb: "36 · 53 · 95",
    cmyk: "95 · 80 · 30 · 20",
    role: "Couleur secondaire : bandeaux, ornements floraux, états actifs.",
  },
  {
    token: "ivoire",
    name: "Ivoire",
    hex: "#F6F1E7",
    rgb: "246 · 241 · 231",
    cmyk: "3 · 5 · 10 · 0",
    role: "Fond dominant de tous les supports.",
  },
  {
    token: "porcelaine",
    name: "Porcelaine",
    hex: "#FCFAF5",
    rgb: "252 · 250 · 245",
    cmyk: "1 · 1 · 4 · 0",
    role: "Surfaces : cartes, formulaires, carte d'invitation.",
  },
  {
    token: "champagne",
    name: "Champagne",
    hex: "#D4BC8E",
    rgb: "212 · 188 · 142",
    cmyk: "15 · 24 · 48 · 2",
    role: "Accent décoratif : filets et ornements. Jamais pour du texte sur fond clair.",
  },
  {
    token: "laiton",
    name: "Laiton",
    hex: "#80612C",
    rgb: "128 · 97 · 44",
    cmyk: "30 · 50 · 95 · 30",
    role: "Accent typographique : surtitres et petits libellés sur fond clair.",
  },
  {
    token: "rose",
    name: "Rose poudré",
    hex: "#E8CBC2",
    rgb: "232 · 203 · 194",
    cmyk: "6 · 22 · 18 · 0",
    role: "Touche de tendresse, en écho à la tenue d'Élisabeth. Usage ponctuel.",
  },
  {
    token: "pierre",
    name: "Pierre",
    hex: "#5E5A54",
    rgb: "94 · 90 · 84",
    cmyk: "50 · 45 · 50 · 35",
    role: "Texte secondaire et légendes.",
  },
] as const;

export type PaletteToken = (typeof PALETTE)[number]["token"];

export const COLORS = Object.fromEntries(PALETTE.map((c) => [c.token, c.hex])) as Record<PaletteToken, string>;

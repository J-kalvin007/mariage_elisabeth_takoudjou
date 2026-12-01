/** Wording of every error screen. Client-safe, no technical detail. */
export const ERROR_CONTENT = {
  "401": {
    label: "Erreur 401",
    title: "Cet espace est réservé",
    text: "Il faut être connecté pour y accéder.",
  },
  "403": {
    label: "Erreur 403",
    title: "Accès non autorisé",
    text: "Vous n’avez pas l’autorisation d’ouvrir cette page.",
  },
  "404": {
    label: "Erreur 404",
    title: "Ce chemin ne mène nulle part",
    text: "La page demandée n’existe pas ou a changé d’adresse. La fête, elle, est toujours au même endroit.",
  },
  "429": {
    label: "Erreur 429",
    title: "Un peu de patience",
    text: "Trop de demandes en peu de temps. Réessayez dans quelques minutes.",
  },
  "500": {
    label: "Erreur 500",
    title: "Un contretemps de notre côté",
    text: "Le serveur a rencontré un problème. Votre visite n’y est pour rien.",
  },
  "503": {
    label: "Erreur 503",
    title: "Momentanément indisponible",
    text: "Ce service reprendra très bientôt.",
  },
  crash: {
    label: "Erreur d’affichage",
    title: "La page s’est interrompue",
    text: "Quelque chose n’a pas fonctionné dans votre navigateur.",
  },
  network: {
    label: "Connexion",
    title: "La connexion s’est perdue",
    text: "Vérifiez votre réseau. Nous reprendrons dès son retour.",
  },
  update: {
    label: "Mise à jour",
    title: "Le site vient d’être actualisé",
    text: "Une nouvelle version est disponible : elle va se charger.",
  },
} as const;

export type ErrorKind = keyof typeof ERROR_CONTENT;

export function isErrorKind(value: unknown): value is ErrorKind {
  return typeof value === "string" && Object.hasOwn(ERROR_CONTENT, value);
}

/** Maps a thrown value (as received by an error boundary) to a screen. */
export function classifyError(error: unknown): ErrorKind {
  const e = error as { name?: string; message?: string; digest?: string } | null;
  const text = `${e?.name ?? ""} ${e?.message ?? String(error)}`;
  if (/ChunkLoadError|Loading chunk|Loading CSS chunk|dynamically imported module|Failed to load chunk/i.test(text)) return "update";
  // A digest means the error was thrown on the server.
  if (e?.digest) return "500";
  if (/Failed to fetch|NetworkError|Load failed|network/i.test(text)) return "network";
  return "crash";
}

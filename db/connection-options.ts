import type { Options, PostgresType } from "postgres";

/**
 * Options postgres-js partagées par l'application et les scripts CLI.
 *
 * - `prepare: false` : requis par le pooler Neon (mode transaction) et PGlite.
 * - Base locale (PGlite via pglite-server) : `fetch_types: false`, car la
 *   découverte des types personnalisés (enums) intercalée entre Parse et Bind
 *   invalide l'instruction non nommée sur la session unique de PGlite.
 * - Base distante : TLS obligatoire.
 */
export function connectionOptions(url: string, max: number): Options<Record<string, PostgresType>> {
  const isLocal = /@(127\.0\.0\.1|localhost)[:/]/.test(url);
  return {
    max,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 15,
    ssl: isLocal ? false : "require",
    fetch_types: !isLocal,
    onnotice: () => {},
  };
}

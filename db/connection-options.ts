import type { Options, PostgresType } from "postgres";

/**
 * Options postgres-js partagées par l'application et les scripts CLI.
 *
 * - `prepare: false` : requis par le pooler Neon (mode transaction).
 * - Base distante : TLS obligatoire ; base locale : sans TLS.
 */
export function connectionOptions(url: string, max: number): Options<Record<string, PostgresType>> {
  const isLocal = /@(127\.0\.0\.1|localhost)[:/]/.test(url);
  return {
    max,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 15,
    ssl: isLocal ? false : "require",
    onnotice: () => {},
  };
}

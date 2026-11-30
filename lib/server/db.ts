import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { connectionOptions } from "@/db/connection-options";
import * as schema from "@/db/schema";

export type Database = PostgresJsDatabase<typeof schema>;

declare global {
  var __weddingDb: { client: postgres.Sql; db: Database } | undefined;
}

function connectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL est requis");
  return url;
}

function create() {
  const url = connectionString();
  // Serverless functions: keep the pool small, the Neon pooler handles the rest.
  const client = postgres(url, connectionOptions(url, 4));
  return { client, db: drizzle(client, { schema }) };
}

/** Single shared connection pool (re-used across hot reloads in development). */
export function db(): Database {
  if (!globalThis.__weddingDb) globalThis.__weddingDb = create();
  return globalThis.__weddingDb.db;
}

export { schema };

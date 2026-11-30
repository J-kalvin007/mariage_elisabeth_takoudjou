import "./_env";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { connectionOptions } from "../db/connection-options";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL est requis");
  const client = postgres(url, connectionOptions(url, 1));
  try {
    await migrate(drizzle(client), { migrationsFolder: "db/migrations" });
    console.log("✓ Migrations appliquées");
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error("✗ Échec des migrations :", error instanceof Error ? error.message : error);
  process.exit(1);
});

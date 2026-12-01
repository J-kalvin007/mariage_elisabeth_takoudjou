/**
 * Base PostgreSQL locale (développement et tests), sans installation :
 *   npm run db:local        → port 5433, données dans .data/pg
 * Arrêt : Ctrl + C. La production utilise Neon.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

async function main() {
  const databaseDir = path.join(process.cwd(), ".data", "pg");
  const pg = new EmbeddedPostgres({
    databaseDir,
    user: "postgres",
    password: "postgres",
    port: 5433,
    persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    // IPv4 loopback only (Windows would otherwise bind ::1 alone).
    postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
    onLog: () => {},
    onError: (message) => console.error(String(message)),
  });

  if (!existsSync(path.join(databaseDir, "PG_VERSION"))) await pg.initialise();
  await pg.start();
  console.log("✓ PostgreSQL local prêt : postgresql://postgres:postgres@127.0.0.1:5433/postgres");

  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  setInterval(() => {}, 60_000);
}

main().catch((error) => {
  console.error("✗ Démarrage de PostgreSQL impossible :", error);
  process.exit(1);
});

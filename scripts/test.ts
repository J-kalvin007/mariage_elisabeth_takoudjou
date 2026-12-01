/**
 * npm test — tests unitaires et d'intégration (lanceur intégré de Node).
 * Prérequis : PostgreSQL local (`npm run db:local`) et PDF généré
 * (`npm run poster:render`). La base `wedding_test` est recréée à chaque run.
 */
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const SERVER = "postgresql://postgres:postgres@127.0.0.1:5433";

async function prepareDatabase() {
  const admin = postgres(`${SERVER}/postgres`, { max: 1, onnotice: () => {} });
  try {
    await admin`drop database if exists wedding_test with (force)`;
    await admin`create database wedding_test`;
  } catch (error) {
    throw new Error(`PostgreSQL local indisponible : lancez « npm run db:local ». (${(error as Error).message})`);
  } finally {
    await admin.end();
  }
  const client = postgres(`${SERVER}/wedding_test`, { max: 1, onnotice: () => {} });
  await migrate(drizzle(client), { migrationsFolder: "db/migrations" });
  await client.end();
}

async function main() {
  await prepareDatabase();
  const files = ["unit", "integration"].flatMap((dir) =>
    readdirSync(path.join("tests", dir))
      .filter((f) => f.endsWith(".test.ts"))
      .map((f) => path.join("tests", dir, f)),
  );
  const result = spawnSync(
    process.execPath,
    ["--import", "tsx", "--test", "--test-concurrency=1", "--test-force-exit", ...files],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        TSX_TSCONFIG_PATH: path.join("tests", "tsconfig.json"),
        DATABASE_URL: `${SERVER}/wedding_test`,
        APP_SECRET: "test-secret-test-secret-test-secret-1234",
        NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
        SMTP_HOST: "",
        ADMIN_NOTIFY_EMAIL: "",
      },
    },
  );
  process.exit(result.status ?? 1);
}

main().catch((error) => {
  console.error("✗", error instanceof Error ? error.message : error);
  process.exit(1);
});

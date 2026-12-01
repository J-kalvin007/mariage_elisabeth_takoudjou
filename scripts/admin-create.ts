/**
 * Provisionnement du compte administrateur (aucune inscription publique).
 *
 *   npm run admin:create                 → crée le compte ADMIN_EMAIL
 *   npm run admin:create -- --reset      → réinitialise son mot de passe
 *
 * Le mot de passe est saisi au clavier (masqué), jamais passé en argument ni
 * écrit sur disque ; seule son empreinte Argon2id est enregistrée.
 */
import "./_env";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hash } from "@node-rs/argon2";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { connectionOptions } from "../db/connection-options";
import { z } from "zod";
import * as schema from "../db/schema";

const MIN_LENGTH = 12;

function ask(question: string, hidden: boolean): Promise<string> {
  let muted = false;
  const output = new Writable({
    write(chunk, _encoding, callback) {
      if (!muted) process.stdout.write(chunk);
      callback();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
    muted = hidden;
  });
}

function strongEnough(password: string): string | null {
  if (password.length < MIN_LENGTH) return `au moins ${MIN_LENGTH} caractères`;
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  if (classes < 3) return "au moins 3 types parmi : minuscules, majuscules, chiffres, symboles";
  return null;
}

async function main() {
  const reset = process.argv.includes("--reset");
  const email = z.email().safeParse(process.env.ADMIN_EMAIL?.trim().toLowerCase());
  if (!email.success) throw new Error("Renseignez ADMIN_EMAIL (adresse valide) dans .env.local ou l'environnement.");
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL est requis");

  const client = postgres(url, connectionOptions(url, 1));
  const db = drizzle(client, { schema });
  try {
    const existing = await db.query.admins.findFirst({ where: eq(schema.admins.email, email.data) });
    if (existing && !reset) {
      console.log(`Le compte ${email.data} existe déjà. Utilisez --reset pour changer son mot de passe.`);
      return;
    }
    console.log(`${existing ? "Réinitialisation" : "Création"} du compte administrateur ${email.data}`);
    const password = await ask("Mot de passe : ", true);
    const weakness = strongEnough(password);
    if (weakness) throw new Error(`Mot de passe trop faible : ${weakness}.`);
    const confirmation = await ask("Confirmation : ", true);
    if (confirmation !== password) throw new Error("Les deux saisies ne correspondent pas.");

    const passwordHash = await hash(password, { algorithm: 2, memoryCost: 19_456, timeCost: 2, parallelism: 1 });
    if (existing) {
      await db.update(schema.admins).set({ passwordHash, failedAttempts: 0, lockedUntil: null }).where(eq(schema.admins.id, existing.id));
      await db.delete(schema.adminSessions).where(eq(schema.adminSessions.adminId, existing.id));
      await db.insert(schema.auditLog).values({ adminId: existing.id, action: "admin.password_reset_cli" });
    } else {
      const [row] = await db.insert(schema.admins).values({ email: email.data, passwordHash }).returning({ id: schema.admins.id });
      await db.insert(schema.auditLog).values({ adminId: row.id, action: "admin.created_cli" });
    }
    console.log("✓ Compte administrateur prêt. Connexion : /admin/login");
  } finally {
    await client.end();
  }
}

main()
  // The prompts keep stdin open: exit explicitly once the work is done.
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("✗", error instanceof Error ? error.message : error);
    process.exit(1);
  });

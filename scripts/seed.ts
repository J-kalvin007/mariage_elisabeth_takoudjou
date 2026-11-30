/**
 * Données initiales — idempotent : n'insère que ce qui manque, ne modifie
 * jamais une donnée existante (les corrections faites dans l'administration
 * sont donc préservées). Exécuté automatiquement au build Vercel.
 */
import "./_env";
import path from "node:path";
import { count, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { connectionOptions } from "../db/connection-options";
import sharp from "sharp";
import * as schema from "../db/schema";
import { DEFAULT_EVENT_SETTINGS, DEFAULT_PROGRAM } from "../lib/content/defaults";

const GALLERY = [
  {
    src: "/photos/couple-soiree.jpg",
    alt: "Élisabeth et Habib enlacés sur une terrasse de Lomé, en tenue de soirée noire.",
    featured: true,
  },
  {
    src: "/photos/couple-coeur.jpg",
    alt: "Élisabeth et Habib forment un cœur avec leurs mains, sur une terrasse surplombant Lomé.",
    featured: false,
  },
  {
    src: "/photos/couple-tendresse.jpg",
    alt: "Portrait en noir et blanc : Habib enlace Élisabeth, assise, tous deux souriants.",
    featured: false,
  },
];

/** Disposition d'exemple (8 tables rondes de 8 places), signalée comme telle sur le site. */
function exampleTables() {
  const xs = [190, 397, 603, 810];
  const ys = [215, 465];
  return ys.flatMap((y, row) =>
    xs.map((x, col) => ({ label: `Table ${row * 4 + col + 1}`, shape: "round" as const, capacity: 8, x, y, rotation: 0, position: row * 4 + col + 1 })),
  );
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL est requis");
  const client = postgres(url, connectionOptions(url, 1));
  const db = drizzle(client, { schema });

  try {
    const settings = await db.query.eventSettings.findFirst({ where: eq(schema.eventSettings.id, 1) });
    if (!settings) {
      await db.insert(schema.eventSettings).values({ id: 1, data: DEFAULT_EVENT_SETTINGS });
      console.log("  + informations de l'événement");
    }

    const [{ value: programCount }] = await db.select({ value: count() }).from(schema.programItems);
    if (programCount === 0) {
      await db.insert(schema.programItems).values(DEFAULT_PROGRAM.map((item, i) => ({ ...item, position: i + 1 })));
      console.log(`  + programme (${DEFAULT_PROGRAM.length} étapes)`);
    }

    for (const [i, photo] of GALLERY.entries()) {
      const exists = await db.query.photos.findFirst({ where: eq(schema.photos.src, photo.src) });
      if (exists) continue;
      const meta = await sharp(path.join(process.cwd(), "public", photo.src)).metadata();
      await db.insert(schema.photos).values({ ...photo, width: meta.width ?? 1000, height: meta.height ?? 1250, position: i + 1 });
      console.log(`  + photo ${photo.src}`);
    }

    const [{ value: tableCount }] = await db.select({ value: count() }).from(schema.venueTables);
    if (tableCount === 0) {
      for (const table of exampleTables()) {
        const [row] = await db.insert(schema.venueTables).values(table).returning({ id: schema.venueTables.id });
        await db.insert(schema.seats).values(Array.from({ length: table.capacity }, (_, n) => ({ tableId: row.id, number: n + 1 })));
      }
      console.log("  + plan de table d'exemple (8 × 8 places)");
    }
    console.log("✓ Données initiales à jour");
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error("✗ Échec de l'initialisation :", error instanceof Error ? error.message : error, (error as { cause?: unknown })?.cause ?? "");
  process.exit(1);
});

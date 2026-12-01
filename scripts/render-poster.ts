/**
 * Rend l'affiche officielle à partir du site en cours d'exécution.
 *
 *   1. démarrer le site (`npm run dev` ou `npm run build && npm start`)
 *   2. npm run poster:render              (ou RENDER_URL=https://… npm run poster:render)
 *
 * Produit dans private/ : invitation.pdf (envoyé aux invités), les images
 * WhatsApp 1080×1350 et 1080×1920, une version haute définition, et
 * invitation.json (empreinte des informations rendues). Produit aussi
 * app/opengraph-image.jpg (miniature de partage du lien).
 */
import "./_env";
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { chromium, type Page } from "@playwright/test";
import postgres from "postgres";
import sharp from "sharp";
import { connectionOptions } from "../db/connection-options";
import * as schema from "../db/schema";
import { DEFAULT_EVENT_SETTINGS } from "../lib/content/defaults";
import { posterFingerprint } from "../lib/poster-fingerprint";
import { eventSettingsSchema } from "../lib/validation/event";

const BASE = (process.env.RENDER_URL ?? "http://localhost:3000").replace(/\/$/, "");
const root = process.cwd();
const privateFile = (name: string) => path.join(root, "private", name);
const BRAND_NIGHT = "#121B33";

/** Format 4:5 : 8 × 10 pouces à 96 px CSS par pouce. */
const WIDTH = 768;
const HEIGHT = 960;

async function currentSettings() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL est requis (même base que le site rendu).");
  const client = postgres(url, connectionOptions(url, 1));
  try {
    const row = await drizzle(client, { schema }).query.eventSettings.findFirst({ where: eq(schema.eventSettings.id, 1) });
    return eventSettingsSchema.parse({ ...DEFAULT_EVENT_SETTINGS, ...(row?.data as object) });
  } finally {
    await client.end();
  }
}

async function open(page: Page, route: string) {
  const response = await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
  if (!response?.ok()) throw new Error(`${route} → HTTP ${response?.status()}`);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
  });
  // The development indicator must never appear in the captures.
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
}

async function main() {
  const settings = await currentSettings();
  await mkdir(path.join(root, "private"), { recursive: true });
  const browser = await chromium.launch();
  try {
    // PDF vectoriel, polices intégrées.
    const pdfPage = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    await open(pdfPage, "/affiche");
    await pdfPage.emulateMedia({ media: "screen" });
    await pdfPage.pdf({ path: privateFile("invitation.pdf"), width: "8in", height: "10in", printBackground: true, pageRanges: "1" });

    // PNG 1080 × 1350 (×1,40625) et haute définition 2304 × 2880 (×3).
    for (const [name, scale] of [["affiche-1080x1350.png", 1080 / WIDTH], ["affiche-impression.png", 3]] as const) {
      const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: scale });
      await open(page, "/affiche");
      await page.locator("article").screenshot({ path: privateFile(name) });
      await page.close();
    }

    // Statut 9:16 : l'affiche centrée sur fond nuit.
    const poster = await sharp(privateFile("affiche-1080x1350.png")).resize(1080, 1350).toBuffer();
    await sharp({ create: { width: 1080, height: 1920, channels: 3, background: BRAND_NIGHT } })
      .composite([{ input: poster, top: 285, left: 0 }])
      .png()
      .toFile(privateFile("affiche-1080x1920.png"));

    // Miniature Open Graph.
    const share = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await open(share, "/affiche/partage");
    const shot = await share.screenshot({ type: "png" });
    await sharp(shot).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(root, "app", "opengraph-image.jpg"));
    await writeFile(
      path.join(root, "app", "opengraph-image.alt.txt"),
      `${settings.brideFirstName} et ${settings.groomFirstName} — ${settings.ceremonyTitle}`,
    );

    await writeFile(
      privateFile("invitation.json"),
      JSON.stringify({ renderedAt: new Date().toISOString(), fingerprint: posterFingerprint(settings) }, null, 2),
    );

    for (const name of ["invitation.pdf", "affiche-1080x1350.png", "affiche-1080x1920.png", "affiche-impression.png"]) {
      console.log(`  ✓ private/${name}  ${Math.round((await stat(privateFile(name))).size / 1024)} Ko`);
    }
    console.log("  ✓ app/opengraph-image.jpg");
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error("✗ Rendu impossible :", error instanceof Error ? error.message : error);
  process.exit(1);
});

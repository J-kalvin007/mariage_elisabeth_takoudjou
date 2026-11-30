/**
 * Prépare les ressources graphiques publiques à partir des sources de `assets/`.
 *
 *  - Photos : ré-encodées, métadonnées (EXIF/GPS) supprimées, nom explicite.
 *  - Intro  : version noir & blanc de la photo « cœur ».
 *  - Marque : PNG du symbole (emails, apple-icon) depuis les SVG officiels.
 *  - Polices: copies WOFF2 de Poppins pour les clients email compatibles.
 *
 * Usage : npm run images   (idempotent ; relancer après remplacement d'une photo)
 */
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const src = (p: string) => path.join(root, "assets", "images", p);
const out = (...p: string[]) => path.join(root, ...p);

/** Correspondance source → nom public. Remplacer la source par l'original HD suffit. */
export const PHOTO_SOURCES = [
  { from: "image_mariage_05.jpeg", to: "couple-soiree.jpg" },
  { from: "image_mariage_03.jpeg", to: "couple-coeur.jpg" },
  { from: "image_mariage_04.jpeg", to: "couple-tendresse.jpg" },
] as const;

async function photos() {
  await mkdir(out("public", "photos"), { recursive: true });
  for (const { from, to } of PHOTO_SOURCES) {
    // sharp drops all metadata unless withMetadata() is called.
    const info = await sharp(src(from)).rotate().jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(out("public", "photos", to));
    console.log(`  photo  ${to}  ${info.width}×${info.height}`);
  }
  const gray = await sharp(src("image_mariage_03.jpeg"))
    .rotate()
    .grayscale()
    .linear(1.04, -4)
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(out("public", "photos", "couple-coeur-nb.jpg"));
  console.log(`  intro  couple-coeur-nb.jpg  ${gray.width}×${gray.height}`);
}

async function brand() {
  await sharp(out("public", "brand", "logo-symbole.svg"), { density: 900 }).resize(144, 144).png().toFile(out("public", "brand", "logo-email.png"));
  await sharp(out("app", "icon.svg"), { density: 900 }).resize(180, 180).png().toFile(out("app", "apple-icon.png"));
  for (const size of [192, 512]) {
    await sharp(out("app", "icon.svg"), { density: 900 }).resize(size, size).png().toFile(out("public", "brand", `icon-${size}.png`));
  }
  console.log("  marque logo-email.png, apple-icon.png, icon-192/512.png");
}

async function fonts() {
  await mkdir(out("public", "fonts"), { recursive: true });
  for (const weight of ["Light", "Regular", "Medium", "SemiBold"]) {
    await copyFile(out("app", "fonts", "Poppins", "web", `Poppins-${weight}.woff2`), out("public", "fonts", `Poppins-${weight}.woff2`));
  }
  console.log("  polices public/fonts/Poppins-*.woff2 (emails)");
}

async function main() {
  console.log("Préparation des images…");
  await photos();
  await brand();
  await fonts();
  console.log("✓ Terminé");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

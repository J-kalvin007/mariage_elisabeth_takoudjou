/**
 * npm run charte — génère la charte graphique à partir des sources de
 * l'identité (palette, géométrie, polices, photos) :
 *   app/docs/charte/charte-graphique.html  (autonome, hors ligne)
 *   app/docs/charte/charte-graphique.pdf   (A4 paysage)
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { CIRCLES, MANDORLA_PATH, MONOGRAM_PATH } from "../components/brand/geometry";
import { Sprig } from "../components/brand/ornament";
import { COLORS, PALETTE } from "../lib/content/brand";

const root = process.cwd();
const out = path.join(root, "app", "docs", "charte");
const read = (...p: string[]) => readFile(path.join(root, ...p));

const N = COLORS.nuit;
const I = COLORS.ivoire;
const C = COLORS.champagne;
const L = COLORS.laiton;

function symbol(size: string, stroke = N, accent = L, circles = true): string {
  const c = circles
    ? CIRCLES.map((x) => `<circle cx="${x.cx}" cy="${x.cy}" r="${x.r}" stroke-width="0.9" opacity="0.6"/>`).join("")
    : "";
  return `<svg viewBox="${circles ? "13 28 94 64" : "38 30 44 60"}" style="height:${size}" fill="none" stroke="${stroke}" stroke-linecap="square">${c}<path d="${MANDORLA_PATH}" stroke="${accent}" stroke-width="${circles ? 1.3 : 2.2}"/><path d="${MONOGRAM_PATH}" stroke-width="${circles ? 1.5 : 2.4}"/></svg>`;
}

function lockup(color = N, accent = L, scale = 1): string {
  return `<div class="lock" style="color:${color};font-size:${scale}em">${symbol("2.8em", color, accent)}<span class="bar"></span><span><b>ÉLISABETH &amp; HABIB</b><small>19 · 12 · 2026</small></span></div>`;
}

function rgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}
function contrast(a: string, b: string): string {
  const lum = (h: string) => {
    const [r, g, bl] = rgb(h).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)];
  return ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(1).replace(".", ",");
}

async function dataUri(file: string, width: number): Promise<string> {
  const buffer = await sharp(path.join(root, file)).resize({ width, withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  return `data:image/jpeg;base64,${buffer.toString("base64")}`;
}

async function main() {
  const fonts = await Promise.all(
    (
      [
        ["Light", 300, "normal"],
        ["LightItalic", 300, "italic"],
        ["Regular", 400, "normal"],
        ["Medium", 500, "normal"],
        ["SemiBold", 600, "normal"],
      ] as const
    ).map(async ([name, weight, style]) => {
      const data = (await read("app", "fonts", "Poppins", "web", `Poppins-${name}.woff2`)).toString("base64");
      return `@font-face{font-family:Poppins;font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${data}) format("woff2")}`;
    }),
  );
  const [soiree, coeur, tendresse, affiche, share] = await Promise.all([
    dataUri("public/photos/couple-soiree.jpg", 600),
    dataUri("public/photos/couple-coeur.jpg", 420),
    dataUri("public/photos/couple-tendresse.jpg", 420),
    dataUri("private/affiche-1080x1350.png", 600),
    dataUri("app/opengraph-image.jpg", 700),
  ]);

  const sections: { title: string; body: string; dark?: boolean }[] = [
    {
      title: "Couverture",
      dark: true,
      body: `<div class="center">${symbol("52mm", I, C)}<h1>La Mandorle</h1><p class="lead">Charte graphique du mariage religieux<br>d’Élisabeth &amp; Habib</p><p class="over">Lomé · 19 décembre 2026 · Version 1.0</p></div>`,
    },
    {
      title: "Esprit de l’identité",
      body: `<p class="big">Deux vies distinctes qui se superposent<br>et créent un espace commun.</p>
<p class="text">La mandorle est l’intersection de deux cercles égaux. Cette figure très ancienne de l’iconographie chrétienne sert de cadre au sacré ; elle évoque aussi l’arche d’une église. Elle remplace les symboles attendus (alliances, colombes, cœurs dessinés).</p>
<div class="cols four">
<div><h3>Union</h3><p>Deux cercles, un espace partagé.</p></div>
<div><h3>Foi</h3><p>La forme de l’arche et de la mandorle.</p></div>
<div><h3>Retenue</h3><p>Luxe discret : peu d’éléments, bien placés.</p></div>
<div><h3>Joie</h3><p>La couleur vient des mariés, pas des effets.</p></div></div>`,
    },
    {
      title: "Le logo",
      body: `<div class="center stage">${lockup(N, L, 2.2)}</div>
<div class="cols three"><div><h3>1 · Le symbole</h3><p>Deux cercles de rayon égal, chaque centre posé sur l’autre ; la mandorle en laiton ; au centre, E et H tiennent par le même trait.</p></div>
<div><h3>2 · Le filet</h3><p>Un trait fin sépare le symbole du nom.</p></div>
<div><h3>3 · Le logotype</h3><p>Poppins Light en capitales espacées ; date en Poppins Medium.</p></div></div>
<div class="cols two"><div><h3>Zone de protection</h3><p>Un espace libre égal à la moitié de la hauteur du symbole sur les quatre côtés.</p></div>
<div><h3>Tailles minimales</h3><p>Horizontal : 30 mm imprimé · 150 px à l’écran.<br>Symbole : 10 mm · 32 px. En dessous de 32 px, utiliser la version compacte (sans cercles).</p></div></div>`,
    },
    {
      title: "Variantes",
      body: `<div class="grid">
<figure><div class="tile">${lockup(N, L, 1)}</div><figcaption>Horizontale — référence</figcaption></figure>
<figure><div class="tile dk">${lockup(I, C, 1)}</div><figcaption>Négatif sur nuit</figcaption></figure>
<figure><div class="tile">${lockup(N, N, 1)}</div><figcaption>Monochrome (une couleur)</figcaption></figure>
<figure><div class="tile v">${symbol("22mm")}<b>ÉLISABETH &amp; HABIB</b><small>19 · 12 · 2026</small></div><figcaption>Verticale — formats hauts ou carrés</figcaption></figure>
<figure><div class="tile">${symbol("26mm")}</div><figcaption>Symbole seul</figcaption></figure>
<figure><div class="tile"><span class="app">${symbol("20mm", I, C, false)}</span></div><figcaption>Compacte — favicon, icône</figcaption></figure></div>
<p class="note">Ordre de choix : horizontale dès que la place le permet, puis verticale, puis symbole seul. Fichiers : public/brand/ et app/icon.svg.</p>`,
    },
    {
      title: "Règles d’usage",
      body: `<div class="cols two"><div><h3>Fonds autorisés</h3><ul><li>Ivoire — fond de référence</li><li>Porcelaine</li><li>Nuit ou bleu cérémonie — version négative uniquement</li><li>Sur photo : seulement dans une zone calme et unie</li></ul></div>
<div><h3>Interdits</h3><ul><li>Déformer, incliner, faire pivoter</li><li>Changer les couleurs ou ajouter un dégradé</li><li>Ajouter ombre, halo, relief ou contour</li><li>Remplacer le monogramme par du texte</li><li>Poser la version sombre sur un fond foncé</li><li>Utiliser la version à cercles sous 32 px</li></ul></div></div>`,
    },
    {
      title: "Couleurs",
      body: `<div class="swatches">${PALETTE.map(
        (c) => `<div><span style="background:${c.hex}"></span><h3>${c.name}</h3><p>${c.hex}<br>RVB ${c.rgb}<br>CMJN ${c.cmyk}</p><p class="role">${c.role}</p></div>`,
      ).join("")}</div>
<div class="ratio">${[
        [COLORS.ivoire, 50],
        [COLORS.porcelaine, 15],
        [COLORS.nuit, 18],
        [COLORS.ceremonie, 7],
        [COLORS.champagne, 6],
        [COLORS.rose, 4],
      ]
        .map(([hex, w]) => `<span style="background:${hex};flex:${w}">${w} %</span>`)
        .join("")}</div>
<p class="note">Contrastes vérifiés (WCAG) : nuit/ivoire ${contrast(N, I)}:1 · pierre/ivoire ${contrast(COLORS.pierre, I)}:1 · laiton/ivoire ${contrast(L, I)}:1 · champagne/nuit ${contrast(C, N)}:1. Le champagne ne porte jamais de texte sur fond clair (${contrast(C, I)}:1). Valeurs CMJN indicatives : demander une épreuve à l’imprimeur.</p>`,
    },
    {
      title: "Typographie",
      body: `<div class="cols two"><div><p class="spec">Poppins</p><p class="text">Seule famille du projet : site, affiche, PDF, emails, administration. Licence SIL OFL, fichiers auto-hébergés (sous-ensemble latin).</p>
<p class="abc">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>0123456789 · É È À Ç Œ & « »</p></div>
<div class="levels"><p style="font-weight:300;font-size:26pt">Light — titres, prénoms</p><p>Regular — texte courant, interligne 1,6 à 1,75</p>
<p class="over">MEDIUM — SURTITRES, ESPACÉS 0,28 EM</p><p style="font-weight:600">SemiBold — emphase rare</p><p style="font-style:italic;font-weight:300">Light italique — bénédictions et dédicace</p>
<p class="note">Échelle fluide (clamp). Alignement à gauche ou centré, jamais justifié. Champs de saisie à 16 px minimum. Emails : Arial en secours lorsque la messagerie refuse les polices web.</p></div></div>`,
    },
    {
      title: "Motif et ornements",
      body: `<div class="cols two"><div class="stage center">${renderToStaticMarkup(createElement(Sprig, { strokeWidth: 1.2, style: { width: "105mm", height: "105mm", color: COLORS.ceremonie } }))}</div><div><h3>Le rameau</h3><p>Chaque feuille est une petite mandorle ; la fleur est une rosace de cinq mandorles. Trait fin, sans aplat.</p>
<ul><li>Un à deux rameaux par composition</li><li>Toujours en marge ou coupé par le bord</li><li>Jamais sous un texte, jamais sur un visage</li><li>Bleu cérémonie sur clair, champagne sur nuit</li></ul>
<h3>L’arche</h3><p>Cadre des photographies : sommet en ogive issu de la mandorle, avec un filet champagne décalé.</p></div></div>`,
    },
    {
      title: "Photographie",
      body: `<div class="photos"><figure><img src="${soiree}"><figcaption>Principale : affiche, accueil, partage</figcaption></figure><figure><img src="${coeur}"><figcaption>Le geste du cœur : ouverture animée</figcaption></figure><figure><img src="${tendresse}"><figcaption>Noir et blanc : dédicace</figcaption></figure></div>
<ul class="inline"><li>Uniquement de vraies photographies des mariés</li><li>Aucune retouche des visages ou des silhouettes, aucune génération par IA</li><li>Recadrer, ne jamais étirer</li><li>Métadonnées (EXIF, GPS) supprimées avant publication</li></ul>`,
    },
    {
      title: "Espacements, boutons, surfaces",
      body: `<div class="cols three"><div><h3>Espacements</h3><p>Base 4 px. Marge latérale fluide de 20 à 48 px ; sections de 72 à 136 px ; largeur maximale 76 rem. Le vide fait partie de la composition.</p>
<div class="bars">${[4, 8, 12, 16, 24, 32, 48].map((v) => `<span style="width:${v * 2}px"></span>`).join("")}</div></div>
<div><h3>Boutons</h3><p>Angles droits, hauteur 48 px, Poppins Medium. Un seul bouton principal par zone.</p><p><span class="btn">Ouvrir l’invitation</span></p><p><span class="btn sec">Voir le programme</span></p></div>
<div><h3>Surfaces</h3><p>Porcelaine, filet 1 px #E3D9C6, aucun arrondi. Ni verre dépoli, ni ombre dorée. Un seul filet champagne par composition.</p><div class="card">Carte</div></div></div>
<h3>Mouvement</h3><p class="text">Transitions de 160 à 200 ms ; ouverture 4,4 s (ignorable, une fois par session) ; enveloppe 1,5 s ; courbe cubic-bezier(0.22, 0.61, 0.36, 1). Aucune animation permanente ; <i>prefers-reduced-motion</i> respecté.</p>`,
    },
    {
      title: "Applications",
      body: `<div class="apps"><figure><img src="${affiche}"><figcaption>Affiche 4:5 — WhatsApp, PDF 8 × 10 in, impression</figcaption></figure>
<div><figure><img src="${share}"><figcaption>Miniature de partage 1200 × 630</figcaption></figure>
<div class="mail">${symbol("14mm")}<p class="over">MARIAGE RELIGIEUX</p><p style="font-size:16pt;font-weight:300">Élisabeth &amp; Habib</p><p class="band">Samedi 19 décembre 2026 · 10 h 00</p><span class="btn">Répondre à l’invitation</span></div><p class="note">Email transactionnel</p></div></div>`,
    },
    {
      title: "Annexe — fiche technique",
      body: `<table><tr><th>Support</th><th>Format</th><th>Fichier</th></tr>
<tr><td>Image de fil WhatsApp / réseaux</td><td>1080 × 1350 px</td><td>private/affiche-1080x1350.png</td></tr>
<tr><td>Statut / story</td><td>1080 × 1920 px</td><td>private/affiche-1080x1920.png</td></tr>
<tr><td>Invitation PDF</td><td>8 × 10 in (203 × 254 mm), vectoriel, Poppins intégrée</td><td>private/invitation.pdf</td></tr>
<tr><td>Image haute définition</td><td>2304 × 2880 px</td><td>private/affiche-impression.png</td></tr>
<tr><td>Partage de lien</td><td>1200 × 630 px</td><td>app/opengraph-image.jpg</td></tr>
<tr><td>Favicon / icônes</td><td>SVG, 180, 192, 512 px</td><td>app/icon.svg, public/brand/</td></tr></table>
<p class="note">Impression : l’affiche 8 × 10 in tient sur une feuille A4 avec marges. La photo source mesure 1036 × 1280 px : demander les originaux haute définition avant tout tirage grand format. Pour un tirage à fond perdu, l’imprimeur doit recevoir les originaux et une version avec 3 mm de débord.</p>`,
    },
  ];

  const css = `${fonts.join("")}
@page{size:A4 landscape;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Poppins,Arial,sans-serif;color:${N};background:#bdb7aa;font-size:10pt;line-height:1.6;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:297mm;height:210mm;overflow:hidden;position:relative;background:${I};padding:16mm 18mm;display:flex;flex-direction:column;gap:6mm;margin:8mm auto;break-after:page}
@media print{.page{margin:0}body{background:none}}
.page.dark{background:${N};color:${I}}header{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid ${C};padding-bottom:3mm}
h1{font-weight:300;font-size:40pt;margin-top:6mm}h2{font-weight:300;font-size:21pt}h3{font-weight:500;font-size:10.5pt;margin-bottom:1.5mm}
.num{font-size:8pt;font-weight:500;letter-spacing:.28em;color:${L}}.over{font-size:8pt;font-weight:500;letter-spacing:.28em;color:${L};text-transform:uppercase}.dark .over{color:${C};margin-top:12mm}
.lead{font-size:13pt;font-weight:300;margin-top:3mm}.big{font-size:24pt;font-weight:300;line-height:1.35;margin-top:8mm}.text{max-width:190mm}.note{font-size:8pt;color:#5E5A54;max-width:240mm}
.center{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;flex:1}.stage{background:${COLORS.porcelaine};border:1px solid #E3D9C6;padding:10mm;min-height:60mm}
.cols{display:grid;gap:9mm}.two{grid-template-columns:1fr 1fr}.three{grid-template-columns:repeat(3,1fr)}.four{grid-template-columns:repeat(4,1fr);margin-top:6mm;border-top:1px solid #E3D9C6;padding-top:6mm}
ul{padding-left:5mm}.inline{columns:2}
.lock{display:flex;align-items:center;gap:.8em}.lock .bar{width:1px;height:2.2em;background:currentColor;opacity:.35}.lock b{display:block;font-weight:300;letter-spacing:.26em;font-size:1em;white-space:nowrap}.lock small{display:block;font-weight:500;letter-spacing:.34em;font-size:.62em}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm}.tile{height:55mm;background:${COLORS.porcelaine};border:1px solid #E3D9C6;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:9pt}.tile.dk{background:${N}}.tile.v b{font-weight:300;letter-spacing:.28em;margin-top:2mm}.tile.v small{letter-spacing:.34em;font-size:6.5pt}
.app{display:flex;width:32mm;height:32mm;border-radius:7mm;background:${N};align-items:center;justify-content:center}figcaption{font-size:8pt;color:#5E5A54;margin-top:1.5mm}
.swatches{display:grid;grid-template-columns:repeat(4,1fr);gap:4mm 6mm}.swatches span{display:block;height:20mm;border:1px solid #E3D9C6;margin-bottom:2mm}.swatches p{font-size:7.5pt;line-height:1.5}.swatches .role{color:#5E5A54;margin-top:1mm}
.ratio{display:flex;height:9mm;border:1px solid #E3D9C6}.ratio span{display:flex;align-items:center;justify-content:center;font-size:7pt;color:${L};mix-blend-mode:normal}.ratio span:nth-child(3),.ratio span:nth-child(4){color:${I}}.ratio span:nth-child(n+5){color:${N}}
.spec{font-size:54pt;font-weight:300}.abc{margin-top:8mm;font-size:13pt;line-height:2}.levels{display:flex;flex-direction:column;gap:4mm}
.photos{display:flex;gap:6mm}.photos img{height:105mm;display:block}.photos figure{display:flex;flex-direction:column}
.bars{display:flex;flex-direction:column;gap:2mm;margin-top:4mm}.bars span{height:3mm;background:${COLORS.ceremonie}}
.btn{display:inline-block;background:${N};color:${I};font-weight:500;padding:3mm 8mm;font-size:9pt}.btn.sec{background:none;color:${N};border:1px solid ${N}}.card{margin-top:4mm;background:${COLORS.porcelaine};border:1px solid #E3D9C6;padding:8mm}
.apps{display:grid;grid-template-columns:auto 1fr;gap:12mm}.apps>figure img{height:145mm;display:block;border:1px solid #E3D9C6}.apps figure img{max-width:100%}.apps>div>figure img{width:110mm}
.mail{margin-top:5mm;width:110mm;background:${COLORS.porcelaine};border:1px solid #E3D9C6;text-align:center;padding:5mm}.band{background:${N};color:${I};padding:2mm;margin:2mm 0 3mm}
table{border-collapse:collapse;width:100%}th,td{text-align:left;border-bottom:1px solid #E3D9C6;padding:2.5mm 3mm}th{font-weight:500}`;

  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Charte graphique — La Mandorle</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>
${sections
  .map((s, i) => {
    const n = String(i + 1).padStart(2, "0");
    const head = i === 0 ? "" : `<header><h2>${s.title}</h2><span class="num">LA MANDORLE · ${n}</span></header>`;
    return `<section class="page${s.dark ? " dark" : ""}">${head}${s.body}</section>`;
  })
  .join("\n")}
</body></html>`;

  await mkdir(out, { recursive: true });
  await writeFile(path.join(out, "charte-graphique.html"), html);

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: path.join(out, "charte-graphique.pdf"), printBackground: true, preferCSSPageSize: true });
    // Overflow check: every page must fit its A4 frame.
    const overflowing = await page.$$eval(".page", (pages) =>
      pages.flatMap((p, i) => (p.scrollHeight > p.clientHeight + 1 ? [`${i + 1} (+${p.scrollHeight - p.clientHeight}px)`] : [])),
    );
    if (overflowing.length) console.warn(`⚠ pages trop remplies : ${overflowing.join(", ")}`);
  } finally {
    await browser.close();
  }
  console.log("✓ app/docs/charte/charte-graphique.html et .pdf");
}

main().catch((error) => {
  console.error("✗", error);
  process.exit(1);
});

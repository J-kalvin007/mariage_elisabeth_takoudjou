import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { hash } from "@node-rs/argon2";
import { expect, test, type Page } from "@playwright/test";
import { ADMIN_EMAIL, cleanup, collectErrors, skipIntro, sql } from "./helpers";

// Random, never written anywhere.
const PASSWORD = `E2e!${randomBytes(18).toString("base64url")}`;

test.beforeAll(async () => {
  const db = sql();
  const passwordHash = await hash(PASSWORD, { algorithm: 2, memoryCost: 19_456, timeCost: 2, parallelism: 1 });
  await db`delete from admins where email = ${ADMIN_EMAIL}`;
  await db`insert into admins (email, password_hash) values (${ADMIN_EMAIL}, ${passwordHash})`;
  await db`delete from rate_limits`;
  await db.end();
});
test.afterAll(cleanup);

async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Adresse email").fill(ADMIN_EMAIL);
  await page.getByLabel("Mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();
}

test("l'administration est fermée sans session", async ({ page, request }) => {
  for (const route of ["/admin", "/admin/invites", "/admin/evenement", "/admin/tables"]) {
    await page.goto(route);
    await expect(page, route).toHaveURL(/\/admin\/login$/);
  }
  expect((await request.get("/api/admin/export")).status()).toBe(401);
  expect((await request.get("/api/admin/affiche?f=pdf")).status()).toBe(401);

  // A forged cookie passes the optimistic proxy but not the data access layer.
  await page.context().addCookies([{ name: "__Host-wedding-admin", value: "forge", url: "https://localhost:3100", secure: true }]);
  await page.goto("/admin/invites");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("mauvais mot de passe refusé", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Adresse email").fill(ADMIN_EMAIL);
  await page.getByLabel("Mot de passe").fill("faux-mot-de-passe");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("Identifiants incorrects.")).toBeVisible();
});

test("tableau de bord, invités, export et fichiers de l'affiche", async ({ page }) => {
  const errors = collectErrors(page);
  await signIn(page);
  await expect(page.getByText("Participants confirmés")).toBeVisible();

  await page.getByRole("link", { name: "Invités" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill("manuel@e2e.test");
  await page.getByRole("button", { name: "Ajouter" }).click();
  await expect(page.getByText("Invité ajouté.")).toBeVisible();
  await page.getByRole("link", { name: "manuel@e2e.test" }).click();
  await page.getByRole("button", { name: "Enregistrer la réponse" }).click();
  await expect(page.getByText("Réponse enregistrée.")).toBeVisible();

  const csv = await page.request.get("/api/admin/export");
  expect(csv.status()).toBe(200);
  expect(await csv.text()).toContain('"manuel@e2e.test"');
  const pdf = await page.request.get("/api/admin/affiche?f=pdf");
  expect(pdf.headers()["content-type"]).toBe("application/pdf");

  await page.goto("/admin/invites?q=manuel&statut=attending");
  await expect(page.getByText("1 résultat(s)")).toBeVisible();

  await page.getByRole("button", { name: "Déconnexion" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect(errors.filter((e) => !e.includes("401"))).toEqual([]);
});

test("les contenus modifiés apparaissent sur le site", async ({ page }) => {
  await skipIntro(page);
  await signIn(page);

  // Événement
  await page.goto("/admin/evenement");
  await page.getByLabel("Consignes vestimentaires").fill("Consigne de test E2E");
  await page.getByRole("button", { name: "Enregistrer les informations" }).click();
  await expect(page.getByText("Informations enregistrées.")).toBeVisible();
  await page.goto("/couleurs");
  await expect(page.getByText("Consigne de test E2E")).toBeVisible();
  await page.goto("/admin/evenement");
  await page.getByLabel("Consignes vestimentaires").fill("");
  await page.getByRole("button", { name: "Enregistrer les informations" }).click();
  await expect(page.getByText("Informations enregistrées.")).toBeVisible();

  // Programme : ajout puis suppression
  await page.goto("/admin/programme");
  const panel = page.locator("section", { hasText: "Nouvelle étape" });
  await panel.getByLabel("Titre").fill("Étape de test E2E");
  await panel.getByRole("button", { name: "Ajouter l’étape" }).click();
  await expect(panel.getByText("Étape enregistrée.")).toBeVisible();
  await page.goto("/programme");
  await expect(page.getByRole("heading", { name: "Étape de test E2E" })).toBeVisible();
  await page.goto("/admin/programme");
  const item = page.locator("li", { hasText: "Étape de test E2E" }).first();
  await item.locator("summary").click();
  page.once("dialog", (d) => d.accept());
  await item.getByRole("button", { name: "Supprimer" }).click();
  await expect(page.getByText("Étape de test E2E")).toHaveCount(0);

  // Galerie : téléversement puis suppression
  await page.goto("/admin/galerie");
  const upload = page.locator("section", { hasText: "Ajouter une photo" });
  await upload.locator('input[type="file"]').setInputFiles({
    name: "test.jpg",
    mimeType: "image/jpeg",
    buffer: await readFile(path.join(process.cwd(), "public", "photos", "couple-coeur.jpg")),
  });
  await upload.getByLabel("Description de la photo").fill("Photo de test E2E");
  await upload.getByRole("button", { name: "Téléverser" }).click();
  await expect(upload.getByText("Photo ajoutée.")).toBeVisible();
  await page.goto("/galerie");
  const image = page.getByRole("img", { name: "Photo de test E2E" });
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await page.goto("/admin/galerie");
  const card = page.locator("li", { has: page.getByRole("img", { name: "Photo de test E2E" }) });
  page.once("dialog", (d) => d.accept());
  await card.getByRole("button", { name: "Supprimer" }).click();
  await expect(page.getByRole("img", { name: "Photo de test E2E" })).toHaveCount(0);

  // Tables et journal
  await page.goto("/admin/tables");
  await expect(page.getByRole("img", { name: "Éditeur de la salle" })).toBeVisible();
  await page.goto("/admin/journal");
  await expect(page.getByRole("cell", { name: "photo.upload" }).first()).toBeVisible();
});

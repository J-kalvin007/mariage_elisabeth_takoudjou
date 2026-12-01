import { expect, test } from "@playwright/test";
import { skipIntro, sql } from "./helpers";

test.beforeAll(async () => {
  const db = sql();
  await db`delete from error_events`;
  await db`delete from rate_limits`;
  await db.end();
});
test.afterAll(async () => {
  const db = sql();
  await db`delete from error_events`;
  await db.end();
});

async function stored(source: string) {
  const db = sql();
  const rows = await db`select message, path, digest from error_events where source = ${source}`;
  await db.end();
  return rows;
}

test("adresse inconnue : statut 404 puis retour à l'accueil après 5 secondes", async ({ page }) => {
  await skipIntro(page);
  const response = await page.goto("/cette-page-n-existe-pas");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Ce chemin ne mène nulle part" })).toBeVisible();
  await expect(page.getByText("Retour automatique à l’accueil au bout de 5 secondes.")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const start = Date.now();
  await page.waitForURL((url) => url.pathname === "/", { timeout: 12_000 });
  expect(Date.now() - start).toBeGreaterThan(3_500);
});

test("la redirection peut être annulée", async ({ page }) => {
  await page.goto("/introuvable");
  await page.getByRole("button", { name: "Rester sur cette page" }).click();
  await expect(page.getByText("Redirection annulée.")).toBeVisible();
  await page.waitForTimeout(6_500);
  expect(new URL(page.url()).pathname).toBe("/introuvable");
});

test("pas de boucle de redirection", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("wed-error-redirects", JSON.stringify([Date.now(), Date.now()])));
  await page.goto("/introuvable");
  await expect(page.getByText("la redirection est suspendue")).toBeVisible({ timeout: 10_000 });
  expect(new URL(page.url()).pathname).toBe("/introuvable");
});

test("codes HTTP : écran adapté, y compris pour une route technique", async ({ page, request }) => {
  await page.goto("/erreur?code=429");
  await expect(page.getByRole("heading", { name: "Un peu de patience" })).toBeVisible();
  await page.goto("/erreur?code=nimporte");
  await expect(page.getByRole("heading", { name: "Un contretemps de notre côté" })).toBeVisible();
  await page.goto("/api/admin/export");
  await expect(page).toHaveURL(/\/erreur\?code=401$/);
  await expect(page.getByRole("heading", { name: "Cet espace est réservé" })).toBeVisible();
  // Programs still receive the real status.
  expect((await request.get("/api/admin/export")).status()).toBe(401);
});

test("panne serveur réelle : écran dédié, référence et enregistrement", async ({ page }) => {
  await skipIntro(page);
  const db = sql();
  await db`alter table seats rename to seats_hors_service`;
  try {
    await page.goto("/plan-de-table");
    await expect(page.getByRole("heading", { name: "Un contretemps de notre côté" })).toBeVisible();
    await expect(page.getByText("Référence à communiquer")).toBeVisible();
    await expect(page.getByRole("button", { name: "Réessayer" })).toBeVisible();
    await expect.poll(async () => (await stored("serveur:render")).length).toBeGreaterThan(0);
    const [row] = await stored("serveur:render");
    expect(row.path).toBe("/plan-de-table");
    expect(row.digest).toBeTruthy();
  } finally {
    await db`alter table seats_hors_service rename to seats`;
    await db.end();
  }
  await page.goto("/plan-de-table");
  await expect(page.getByRole("group", { name: "Plan de la salle vu de dessus" })).toBeVisible();
});

test("erreurs du navigateur captées sans données personnelles", async ({ page }) => {
  await skipIntro(page);
  await page.goto("/lieu", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    setTimeout(() => {
      throw new Error("Panne de test pour invite@example.com");
    });
    void Promise.reject(new Error("Promesse de test rejetée"));
    const img = document.createElement("img");
    img.src = "/image-absente.png";
    document.body.append(img);
  });
  await expect.poll(async () => (await stored("navigateur:window")).length).toBe(1);
  await expect.poll(async () => (await stored("navigateur:promise")).length).toBe(1);
  await expect.poll(async () => (await stored("navigateur:resource")).length).toBe(1);
  const [row] = await stored("navigateur:window");
  expect(row.message).toContain("[email]");
  expect(row.message).not.toContain("invite@example.com");
  // The page keeps working: silent capture, no error screen.
  await expect(page.getByRole("heading", { name: "Le lieu" })).toBeVisible();
});

test("le point de collecte refuse les autres origines", async ({ request }) => {
  const response = await request.post("/api/errors", {
    headers: { origin: "https://ailleurs.example" },
    data: { source: "window", message: "x", path: "/" },
  });
  expect(response.status()).toBe(403);
});

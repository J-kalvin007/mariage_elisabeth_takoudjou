import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { cleanup, collectErrors, personalLink, skipIntro, startMailbox } from "./helpers";

const PAGES = ["/", "/invitation", "/programme", "/couleurs", "/galerie", "/lieu", "/plan-de-table", "/contact", "/confidentialite", "/presence"];

test.afterAll(cleanup);

test("toutes les pages s'affichent sans erreur ni débordement horizontal", async ({ page }) => {
  await skipIntro(page);
  const errors = collectErrors(page);
  for (const route of PAGES) {
    const response = await page.goto(route, { waitUntil: "networkidle" });
    expect(response?.status(), route).toBe(200);
    await expect(page.locator("h1").first(), route).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `débordement ${route}`).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});

test("en-têtes de sécurité et métadonnées de partage", async ({ page, request }) => {
  const response = await request.get("/");
  const headers = response.headers();
  expect(headers["content-security-policy"]).toContain("default-src 'self'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  await page.goto("/");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /opengraph-image/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /Élisabeth/);
});

test("l'ouverture animée se joue une fois et peut être ignorée", async ({ page }) => {
  // Hold the automatic fade-out: the button must be tested whatever the machine speed.
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = ".intro{animation-delay:600s!important}";
      document.head.append(style);
    });
  });
  await page.goto("/");
  const intro = page.locator(".intro");
  await expect(intro).toBeVisible();
  await page.getByRole("button", { name: "Passer" }).click();
  await expect(intro).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".intro")).toBeHidden();
});

test("l'ouverture se termine seule, puis laisse la page utilisable", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".intro")).toBeHidden({ timeout: 9_000 });
  await page.getByRole("link", { name: "Ouvrir l’invitation" }).click();
  await expect(page).toHaveURL(/\/invitation$/);
});

test("pas d'ouverture lors d'un accès direct à une autre page", async ({ page }) => {
  await page.goto("/programme");
  await page.goto("/");
  await expect(page.locator(".intro")).toBeHidden();
});

test("l'enveloppe s'ouvre au clavier et révèle l'invitation", async ({ page }) => {
  await skipIntro(page);
  await page.goto("/invitation");
  const envelope = page.getByRole("button", { name: /Ouvrir l’invitation de/ });
  await envelope.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("article", { name: /Invitation au mariage religieux/ })).toBeVisible({ timeout: 5_000 });
});

test("la galerie s'ouvre en grand et se parcourt", async ({ page }) => {
  await skipIntro(page);
  await page.goto("/galerie");
  await page.getByRole("button", { name: /Agrandir/ }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("1 / 3")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(dialog.getByText("2 / 3")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("parcours complet : demande, PDF, confirmation, place", async ({ page, isMobile }) => {
  const mailbox = await startMailbox();
  const email = `invite-${isMobile ? "mobile" : "bureau"}@e2e.test`;
  try {
    await skipIntro(page);
    await page.goto("/invitation");
    await page.waitForTimeout(1700); // délai minimal anti-robot
    await page.getByLabel("Adresse email").fill("pas-une-adresse");
    await page.getByRole("button", { name: "Recevoir l’invitation" }).click();
    await expect(page.getByText("ne semble pas valide")).toBeVisible();

    await page.getByLabel("Adresse email").fill(email);
    await page.waitForTimeout(1700);
    await page.getByRole("button", { name: "Recevoir l’invitation" }).click();
    await expect(page.getByText("Invitation envoyée")).toBeVisible();
    await expect(page.getByText("Votre présence n’est pas encore confirmée")).toBeVisible();

    expect(mailbox.messages).toHaveLength(1);
    expect(mailbox.messages[0].to).toBe(email);
    expect(mailbox.messages[0].raw).toContain("application/pdf");

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Télécharger le PDF" }).click()]);
    const bytes = await readFile(await download.path());
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");

    await page.goto(personalLink(mailbox.messages[0].raw));
    await expect(page).toHaveURL(/\/presence$/);
    await expect(page.getByText(email)).toBeVisible();
    await page.getByText("Je serai présent·e").click();
    await page.getByLabel("Personnes qui vous accompagnent").selectOption("1");
    await page.getByRole("button", { name: "Envoyer ma réponse" }).click();
    await expect(page.getByText("Merci, votre présence est confirmée.")).toBeVisible();
    await expect.poll(() => mailbox.messages.length).toBe(2);

    await page.goto("/plan-de-table");
    const table = isMobile ? "Table 2" : "Table 1";
    await page.getByRole("button", { name: new RegExp(`^${table},`) }).click();
    await page.getByRole("button", { name: /^Place 1 :/ }).click();
    await page.getByRole("button", { name: /^Place 2 :/ }).click();
    await page.getByRole("button", { name: "Réserver" }).click();
    await expect(page.getByText("Vos places sont réservées.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Place 1 : sélectionnée" })).toBeVisible();

    // Changement d'avis : les places sont libérées.
    await page.goto("/presence");
    await page.getByText("Je ne pourrai pas venir").click();
    await page.getByRole("button", { name: "Mettre à jour ma réponse" }).click();
    await expect(page.getByText("Merci, votre réponse est enregistrée.")).toBeVisible();
    await page.goto("/plan-de-table");
    await expect(page.getByRole("button", { name: new RegExp(`^${table}, 8 places libres sur 8`) })).toBeVisible();
  } finally {
    await mailbox.close();
  }
});

test("un lien personnel falsifié est refusé et le PDF n'est pas public", async ({ page, request }) => {
  await skipIntro(page);
  await page.goto(`/r/${"a".repeat(43)}`);
  await expect(page.getByText("Ce lien n’est plus valide")).toBeVisible();
  const pdf = await request.get("/api/invitation/pdf", { maxRedirects: 0 });
  expect(pdf.status()).toBe(303);
  expect((await request.get("/api/invitation/pdf?t=faux.faux", { maxRedirects: 0 })).status()).toBe(303);
});

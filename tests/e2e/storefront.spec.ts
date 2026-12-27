import { expect, test } from "@playwright/test";

const unique = Date.now().toString(36);
const readerEmail = `reader-${unique}@example.com`;

test("home, catalogue, product, cart and checkout work against the API", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/"); await expect(page.locator("header")).toBeVisible();
  await page.goto("/shop/books"); await page.getByRole("button", { name: "Grid", exact: true }).click(); await expect(page.locator(".catalogue-books article").first()).toBeVisible();
  await page.locator(".catalogue-books article").first().getByRole("link").first().click(); await expect(page.locator("h1")).toBeVisible();
  await page.getByRole("button", { name: "Add to bag", exact: true }).click(); await page.goto("/cart"); await expect(page.getByRole("heading", { name: "Shopping cart" })).toBeVisible(); await expect(page.locator("article")).toHaveCount(1);
  await page.getByRole("link", { name: "Continue to checkout" }).click(); await expect(page).toHaveURL(/login/);
  await page.getByRole("link", { name: "Create an account" }).click(); await page.getByLabel("Name").fill("Test Reader"); await page.getByLabel("Email", { exact: true }).fill(readerEmail); await page.getByLabel("Password", { exact: true }).fill("testing12345"); await page.getByLabel("Confirm password").fill("testing12345"); await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page).toHaveURL(/checkout/); await page.getByLabel("Full name").fill("Test Reader"); await page.getByLabel("Phone").fill("9876543210"); await page.getByLabel("Address line 1").fill("33 Test Street"); await page.getByLabel("City").fill("Bengaluru"); await page.getByLabel("State").fill("Karnataka"); await page.getByLabel("PIN code").fill("560042"); await page.getByRole("button", { name: "Place order" }).click(); await expect(page).toHaveURL(/account\/orders\/.+/); await expect(page.getByText("was created.", { exact: false }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("search dialog and mobile catalogue controls are usable", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 }); await page.goto("/"); await page.getByRole("button", { name: "Open navigation" }).click(); await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.getByRole("dialog", { name: "Navigation" })).toHaveCount(0); await page.getByRole("button", { name: "Search books" }).click(); await page.getByLabel("Search title, author, language or code").fill("Journey"); await expect(page.locator("[role=dialog] a").first()).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/shop/books");
  await page.getByRole("button", { name: "Open filters" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("checkbox", { name: "English" }).check();
  await dialog.getByRole("button", { name: /^Show / }).click();
  await expect(page.locator(".catalogue-books article").first()).toContainText("English");
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 375);
});

test("admin console loads for the seeded administrator", async ({ page }) => {
  const adminEmail = process.env.PLAYWRIGHT_ADMIN_EMAIL || "admin@magentapress.local";
  const adminPassword = process.env.PLAYWRIGHT_ADMIN_PASSWORD || "ChangeMe!2026";
  await page.goto("/login"); await page.getByLabel("Email", { exact: true }).fill(adminEmail); await page.getByLabel("Password", { exact: true }).fill(adminPassword); await page.getByRole("button", { name: "Sign in", exact: true }).click(); await page.goto("/admin"); await expect(page.getByRole("heading", { name: "Store overview", level: 2 })).toBeVisible(); await page.goto("/admin/inventory"); await expect(page.getByRole("heading", { name: "Inventory", level: 2 })).toBeVisible();
});

test("unauthenticated visitors are gated away from account and admin", async ({ page }) => {
  await page.goto("/account"); await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await page.goto("/admin"); await expect(page.getByRole("heading", { name: "Administrator sign in." })).toBeVisible();
});

test("featured cover opens in place and rotates independently of the carousel", async ({ page }) => {
  await page.goto("/");
  const cover = page.locator("#stage .volume.pos0");
  const title = await page.locator("#selection h2").innerText();
  const exposedLayers = cover.locator(".hero-page:visible, .hero-back:visible, .hero-edge:visible, .hero-spine:visible");
  await expect(cover.locator(".cover img")).toBeVisible();
  await expect(exposedLayers).toHaveCount(0);
  await cover.click();
  await expect(cover).toHaveAttribute("aria-expanded", "true");
  await expect(cover).toHaveAttribute("data-spread", "1");
  await expect(cover.locator(".hero-title")).toBeVisible();
  await cover.click();
  await expect(cover).toHaveAttribute("data-spread", "2");
  await page.keyboard.press("Escape");
  await expect(cover).toHaveAttribute("aria-expanded", "false");
  await expect(exposedLayers).toHaveCount(0);
  const box = await cover.boundingBox();
  if (!box) throw new Error("Missing featured book");
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 4, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .75, y, { steps: 12 });
  await page.mouse.up();
  await expect(cover.locator(".hero-turn")).toHaveAttribute("style", /rotateY\(1\d\d/);
  await expect(cover).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#selection h2")).toHaveText(title);
  await page.keyboard.press("Escape");
  await expect(cover.locator(".hero-turn")).toHaveAttribute("style", /rotateY\(0deg/);
});

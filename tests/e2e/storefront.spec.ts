import { expect, test } from "@playwright/test";

test("home, catalogue, product, cart and preview checkout work", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/"); await expect(page.getByRole("heading", { name: "Wisdom, in every language." })).toBeVisible();
  await page.getByRole("link", { name: "Explore the collection" }).click(); await expect(page).toHaveURL(/\/shop\/books/); await expect(page.locator(".product-cell")).toHaveCount(12);
  await page.locator(".product-cell").first().getByRole("link").first().click(); await expect(page.locator("h1")).toBeVisible();
  await page.getByRole("button", { name: "Add to cart", exact: true }).click(); await page.goto("/cart"); await expect(page.getByRole("heading", { name: "Shopping cart" })).toBeVisible(); await expect(page.locator("article")).toHaveCount(1);
  await page.getByRole("link", { name: "Continue to checkout" }).click(); await expect(page).toHaveURL(/login/);
  await page.getByRole("link", { name: "Create an account" }).click(); await page.getByLabel("Name").fill("Test Reader"); await page.getByLabel("Email", { exact: true }).fill("reader@example.com"); await page.getByLabel("Password", { exact: true }).fill("testing12345"); await page.getByLabel("Confirm password").fill("testing12345"); await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page).toHaveURL(/checkout/); await page.getByLabel("Full name").fill("Test Reader"); await page.getByLabel("Phone").fill("9876543210"); await page.getByLabel("Address line 1").fill("33 Test Street"); await page.getByLabel("City").fill("Bengaluru"); await page.getByLabel("State").fill("Karnataka"); await page.getByLabel("PIN code").fill("560042"); await page.getByRole("button", { name: "Create preview order" }).click(); await expect(page).toHaveURL(/account\/orders\/MP-/); await expect(page.getByText("Order MP-", { exact: false }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("search dialog and mobile catalogue controls are usable", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 }); await page.goto("/"); await page.getByRole("button", { name: "Open navigation" }).click(); await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.getByRole("dialog", { name: "Navigation" })).toHaveCount(0); await page.getByRole("button", { name: "Search books" }).click(); await page.getByLabel("Search title, author, language or code").fill("Upanishads"); await expect(page.locator("[role=dialog] a").first()).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/shop/books"); await page.getByRole("button", { name: /^Filters/ }).click(); await page.getByLabel("Language", { exact: true }).selectOption("Hindi"); await expect(page.locator(".product-cell")).toHaveCount(5); await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 375);
});

test("admin preview role and product inventory controls are reachable", async ({ page }) => {
  await page.goto("/login"); await page.getByLabel("Email", { exact: true }).fill("admin@example.com"); await page.getByLabel("Password", { exact: true }).fill("testing12345"); await page.getByRole("button", { name: "Sign in", exact: true }).click(); await page.goto("/admin"); await page.getByRole("button", { name: "Enter preview administration" }).click(); await expect(page.getByRole("heading", { name: "Today’s workspace" })).toBeVisible(); await page.goto("/admin/inventory"); await expect(page.getByRole("heading", { name: "Inventory" })).toBeVisible();
});

test("preview authentication does not fake social sign-in or reset email", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeDisabled();
  await page.goto("/forgot-password");
  await page.getByLabel("Email", { exact: true }).fill("reader@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("Password reset email is unavailable in preview", { exact: false })).toBeVisible();
  await expect(page.getByText("Check your inbox.")).toHaveCount(0);
});

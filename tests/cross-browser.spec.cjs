const { test, expect } = require("@playwright/test");

// Runs in the existing Chromium, Firefox and WebKit projects.
test("homepage theme toggle works and persists", async ({ page }) => {
  await page.goto("/");
  const root = page.locator("html");
  const toggle = page.locator(".theme-toggle");
  await expect(toggle).toBeVisible();
  const initial = await root.getAttribute("data-theme");
  expect(["dark", "light"]).toContain(initial);
  const next = initial === "dark" ? "light" : "dark";
  await toggle.click();
  await expect(root).toHaveAttribute("data-theme", next);
  await expect(toggle).toHaveAttribute("aria-pressed", next === "dark" ? "true" : "false");
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", next);
  await toggle.click();
  await expect(root).toHaveAttribute("data-theme", initial);
});

test("homepage navigation links reach portfolio pages", async ({ page }) => {
  await page.goto("/");
  const nav = page.locator("#primary-navigation");
  await expect(nav).toBeVisible();
  const link = nav.locator('a[href="profil.html"]');
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/profil\.html$/);
  await expect(page.locator("main")).toBeVisible();
});

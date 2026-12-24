const { test, expect } = require("@playwright/test");

test("clock and theme survive missing frame cancellation", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    window.cancelAnimationFrame = undefined;
  });
  await page.goto("/");
  await expect(page.locator(".hero-clock .hc-h")).toHaveText(/^(0[0-9]|1[0-9]|2[0-3])$/);
  await expect(page.locator(".hero-clock .hc-date")).not.toBeEmpty();
  const theme = await page.locator("html").getAttribute("data-theme");
  await page.locator(".theme-toggle").click();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", theme || "");
  expect(errors).toEqual([]);
});

test("reduced motion preserves usable navigation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.locator(".navbar-toggle");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

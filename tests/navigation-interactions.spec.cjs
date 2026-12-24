const { test, expect } = require("@playwright/test");

test("mobile menu opens and closes", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const toggle = page.locator(".navbar-toggle");
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("body")).toHaveClass(/nav-open/);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("body")).not.toHaveClass(/nav-open/);
});

test("project modal opens and closes", async ({ page }) => {
  await page.goto("/");
  const trigger = page.locator('[data-modal-target="modal-voli"]');
  const modal = page.locator("#modal-voli");
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(modal).toHaveAttribute("aria-hidden", "false");
  await expect(modal).toHaveClass(/is-open/);
  await modal.locator(".close-modal").click();
  await expect(modal).toHaveAttribute("aria-hidden", "true");
  await expect(modal).not.toHaveClass(/is-open/);
  await expect(trigger).toBeFocused();
});

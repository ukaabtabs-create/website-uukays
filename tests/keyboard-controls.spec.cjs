const { test, expect } = require('@playwright/test');
test.use({ reducedMotion: 'reduce' });

test('theme toggle supports keyboard activation and exposes state', async ({ page }) => {
  await page.goto('/index.html');
  const toggle = page.locator('.theme-toggle');
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle).toHaveAccessibleName('Switch to dark mode');
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toHaveAccessibleName('Switch to light mode');
});

test('mobile menu closes on Escape and restores focus', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/index.html');
  const toggle = page.locator('.navbar-toggle');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toHaveAccessibleName('Close menu');
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
});

test('lightbox traps keyboard focus in both directions', async ({ page }) => {
  await page.goto('/foto.html');
  const trigger = page.locator('[data-lightbox="foto"]').first();
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.locator('.lightbox');
  await expect(dialog).toHaveAttribute('aria-hidden', 'false');
  const buttons = dialog.locator('button');
  await expect(buttons.first()).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(buttons.last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(buttons.first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveAttribute('aria-hidden', 'true');
  await expect(trigger).toBeFocused();
});

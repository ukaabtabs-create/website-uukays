const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.goto('/index.html');
});

test('theme toggle updates theme, accessible name and browser color', async ({ page }) => {
  const root = page.locator('html');
  const toggle = page.locator('.theme-toggle');
  const meta = page.locator('meta[name="theme-color"]');
  await expect(toggle).toHaveCount(1);
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle).toHaveAccessibleName('Switch to dark mode');
  await toggle.click();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toHaveAccessibleName('Switch to light mode');
  await expect(meta).toHaveAttribute('content', '#0A0A09');
  await toggle.click();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(meta).toHaveAttribute('content', '#FFFFFF');
});

test('manual theme choice persists across reload and system changes', async ({ page }) => {
  const root = page.locator('html');
  await page.locator('.theme-toggle').click();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.locator('.theme-toggle').click();
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
});

test('system theme is followed before a manual choice', async ({ page }) => {
  const root = page.locator('html');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root).toHaveAttribute('data-theme', 'light');
});

test('theme toggle supports keyboard activation', async ({ page }) => {
  const toggle = page.locator('.theme-toggle');
  await toggle.focus();
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Space');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

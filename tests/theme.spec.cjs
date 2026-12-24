const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce', colorScheme: 'light' });

test('fresh visit defaults to dark theme', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const toggle = page.locator('.theme-toggle');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toHaveAttribute('aria-label', 'Switch to light mode');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#0A0A09');
});

test('toggle updates theme, accessible label and browser color', async ({ page }) => {
  await page.goto('/index.html');
  const toggle = page.locator('.theme-toggle');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle).toHaveAttribute('aria-label', 'Switch to dark mode');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#FFFFFF');
  expect(await page.evaluate(() => localStorage.getItem('uukays-theme'))).toBe('light');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('uukays-theme'))).toBe('dark');
});

test('saved light theme survives reload and page navigation', async ({ page }) => {
  await page.goto('/index.html');
  await page.locator('.theme-toggle').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.goto('/profil.html');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('.theme-toggle')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('.theme-toggle').click();
  await page.goto('/index.html');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('saved preference takes priority over system color scheme', async ({ page }) => {
  await page.goto('/index.html');
  await page.locator('.theme-toggle').click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('.theme-toggle')).toHaveAttribute('aria-pressed', 'false');
});

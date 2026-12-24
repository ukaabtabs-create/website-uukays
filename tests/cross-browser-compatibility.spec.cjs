const { test, expect } = require('@playwright/test');

// Runs in every browser project configured in playwright.config.cjs.
test.use({ reducedMotion: 'reduce' });

for (const path of ['/index.html', '/profil.html', '/kegiatan.html', '/karya.html', '/foto.html', '/hadist.html']) {
  test('core page structure and navigation: ' + path, async ({ page }) => {
    const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
    expect(response).not.toBeNull();
    expect(response.ok()).toBeTruthy();
    await expect(page.locator('main#main-content')).toHaveCount(1);
    await expect(page.locator('a.skip-link[href="#main-content"]')).toHaveCount(1);
    await expect(page.locator('.navbar-nav')).toHaveCount(1);
  });
}

test('theme persists across reload and navigation', async ({ page }) => {
  await page.goto('/index.html');
  const toggle = page.locator('.theme-toggle');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.goto('/profil.html');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('.theme-toggle')).toHaveAttribute('aria-pressed', 'false');
});

test('mobile menu supports keyboard activation', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/index.html');
  const toggle = page.locator('.navbar-toggle');
  await expect(toggle).toBeVisible();
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.navbar-nav')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('gallery keyboard navigation and focus restoration', async ({ page }) => {
  await page.goto('/foto.html');
  const items = page.locator('[data-lightbox="foto"]');
  const total = await items.count();
  expect(total).toBeGreaterThan(1);
  await items.first().click();
  const dialog = page.locator('.lightbox');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.lb-count')).toHaveText('1 / ' + total);
  await page.keyboard.press('ArrowRight');
  await expect(dialog.locator('.lb-count')).toHaveText('2 / ' + total);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(items.first()).toBeFocused();
});

const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/foto.html');
});

test('gallery opens with matching image, caption and count; Escape restores focus', async ({ page }) => {
  const items = page.locator('[data-lightbox="foto"]');
  const first = items.first();
  const total = await items.count();
  expect(total).toBeGreaterThan(1);
  const caption = await first.getAttribute('data-caption');
  const href = await first.getAttribute('href');
  await first.click();
  const dialog = page.locator('.lightbox');
  await expect(dialog).toHaveAttribute('aria-hidden', 'false');
  await expect(dialog.locator('figcaption')).toHaveText(caption);
  await expect(dialog.locator('img')).toHaveAttribute('alt', caption);
  await expect(dialog.locator('img')).toHaveAttribute('src', new URL(href, page.url()).href);
  await expect(dialog.locator('.lb-count')).toHaveText('1 / ' + total);
  await expect(dialog.locator('.lb-close')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveAttribute('aria-hidden', 'true');
  await expect(first).toBeFocused();
});

test('gallery buttons and arrow keys navigate and wrap around', async ({ page }) => {
  const items = page.locator('[data-lightbox="foto"]');
  const total = await items.count();
  await items.first().click();
  const dialog = page.locator('.lightbox');
  await dialog.locator('.lb-prev').click();
  await expect(dialog.locator('.lb-count')).toHaveText(total + ' / ' + total);
  await expect(dialog.locator('figcaption')).toHaveText(await items.last().getAttribute('data-caption'));
  await page.keyboard.press('ArrowRight');
  await expect(dialog.locator('.lb-count')).toHaveText('1 / ' + total);
  await dialog.locator('.lb-next').click();
  await expect(dialog.locator('.lb-count')).toHaveText('2 / ' + total);
  await page.keyboard.press('ArrowLeft');
  await expect(dialog.locator('.lb-count')).toHaveText('1 / ' + total);
  await dialog.locator('.lb-close').click();
  await expect(dialog).toHaveAttribute('aria-hidden', 'true');
  await expect(items.first()).toBeFocused();
});

test('gallery keyboard focus stays inside the lightbox', async ({ page }) => {
  await page.locator('[data-lightbox="foto"]').first().click();
  const dialog = page.locator('.lightbox');
  const buttons = dialog.locator('button');
  const first = buttons.first();
  const last = buttons.last();
  await expect(first).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(last).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveAttribute('aria-hidden', 'true');
});

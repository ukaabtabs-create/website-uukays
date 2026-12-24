const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce' });

for (const path of ['/index.html', '/profil.html', '/kegiatan.html', '/karya.html', '/foto.html', '/hadist.html']) {
  test('skip link focuses main on ' + path, async ({ page }) => {
    await page.goto(path);
    const skip = page.locator('a.skip-link[href="#main-content"]');
    await skip.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main-content')).toBeFocused();
    await expect(page).toHaveURL(/#main-content$/);
  });
}

test('gallery position is announced as a polite status', async ({ page }) => {
  await page.goto('/foto.html');
  const items = page.locator('[data-lightbox="foto"]');
  const total = await items.count();
  expect(total).toBeGreaterThan(1);
  await items.first().click();
  const dialog = page.locator('.lightbox');
  const count = dialog.locator('.lb-count');
  await expect(count).toHaveAttribute('role', 'status');
  await expect(count).toHaveAttribute('aria-live', 'polite');
  await expect(count).toHaveAttribute('aria-atomic', 'true');
  await expect(count).toHaveText('1 / ' + total);
  await page.keyboard.press('ArrowRight');
  await expect(count).toHaveText('2 / ' + total);
  await page.keyboard.press('Escape');
  await expect(items.first()).toBeFocused();
});

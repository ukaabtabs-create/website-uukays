const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce' });

for (const width of [320, 375, 768, 1024, 1440]) {
  test('homepage title stays within viewport at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/index.html');
    const title = page.locator('.home-page-title');
    await expect(title).toBeVisible();
    const bounds = await title.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds.x).toBeGreaterThanOrEqual(-1);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
  });
}

test('mobile navigation opens and closes', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/index.html');
  const toggle = page.locator('.navbar-toggle');
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.navbar-nav')).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('desktop navigation is visible without the mobile toggle', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/index.html');
  await expect(page.locator('.navbar-nav')).toBeVisible();
  await expect(page.locator('.navbar-nav a').first()).toBeVisible();
  await expect(page.locator('.navbar-toggle')).toBeHidden();
});

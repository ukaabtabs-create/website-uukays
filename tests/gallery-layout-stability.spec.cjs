const { test, expect } = require("@playwright/test");

test("gallery reserves image space before download", async ({ page }) => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/uu13.webp", async route => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto("/foto.html", { waitUntil: "domcontentloaded" });
    const image = page.locator(".foto-grid .foto-item > img").first();
    await image.scrollIntoViewIfNeeded();
    const before = await image.boundingBox();
    expect(before).not.toBeNull();
    expect(before.height).toBeGreaterThan(0);
    expect(before.width / before.height).toBeCloseTo(4 / 3, 1);
    release();
    await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    const after = await image.boundingBox();
    expect(after).not.toBeNull();
    expect(Math.abs(after.height - before.height)).toBeLessThanOrEqual(1);
    expect(Math.abs(after.width - before.width)).toBeLessThanOrEqual(1);
  } finally {
    release();
  }
});

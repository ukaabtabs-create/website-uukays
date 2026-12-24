const { test, expect } = require("@playwright/test");

test("homepage hero preload matches the displayed background", async ({ page }) => {
  await page.goto("/");
  const preload = page.locator('link[rel="preload"][as="image"]');
  await expect(preload).toHaveCount(1);
  const urls = await page.evaluate(() => {
    const link = document.querySelector('link[rel="preload"][as="image"]');
    const hero = document.querySelector(".upper-page .hero-bg");
    const background = getComputedStyle(hero).backgroundImage;
    return { preload: link.href, background };
  });
  expect(urls.background).toContain(urls.preload);
  await expect(preload).toHaveAttribute("fetchpriority", "high");
});

test("profile lead image is prioritized", async ({ page }) => {
  await page.goto("/profil.html");
  const image = page.locator('img[src="assets/optimized/pt.webp"]');
  await expect(image).toHaveAttribute("loading", "eager");
  await expect(image).toHaveAttribute("fetchpriority", "high");
  await expect(image).toBeVisible();
});

test("gallery images use lazy loading and asynchronous decoding", async ({ page }) => {
  await page.goto("/foto.html");
  const images = page.locator(".foto-grid img");
  expect(await images.count()).toBeGreaterThan(0);
  for (const image of await images.all()) {
    await expect(image).toHaveAttribute("loading", "lazy");
    await expect(image).toHaveAttribute("decoding", "async");
  }
});

test("site scripts do not block HTML parsing", async ({ page }) => {
  for (const path of ["/", "/profil.html", "/kegiatan.html", "/karya.html", "/foto.html", "/hadist.html"]) {
    await page.goto(path);
    const blocking = await page.locator("script[src]:not([defer]):not([async]):not([type=module])")
      .evaluateAll(scripts => scripts.map(script => script.src));
    expect(blocking, path).toEqual([]);
  }
});

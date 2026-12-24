const { test, expect } = require("@playwright/test");

// Initial regression ceilings, not measured performance targets.
// Tighten after collecting a baseline from CI.
const budgets = {
  cssBytes: 1024 * 1024,
  jsBytes: 512 * 1024,
  heroBytes: 10 * 1024 * 1024
};

test("homepage local assets stay within initial budgets", async ({ page, request }) => {
  await page.goto("/");
  const assets = await page.evaluate(() => {
    const sameOrigin = url => new URL(url).origin === location.origin;
    const unique = urls => [...new Set(urls.filter(sameOrigin))];
    return {
      css: unique([...document.querySelectorAll('link[rel="stylesheet"][href]')].map(el => el.href)),
      js: unique([...document.querySelectorAll('script[src]')].map(el => el.src)),
      hero: document.querySelector('link[rel="preload"][as="image"]').href
    };
  });
  async function bytes(urls) {
    let total = 0;
    for (const url of urls) {
      const response = await request.get(url);
      expect(response.ok(), url).toBeTruthy();
      total += (await response.body()).length;
    }
    return total;
  }
  expect(assets.css.length).toBeGreaterThan(0);
  expect(assets.js.length).toBeGreaterThan(0);
  expect(new URL(assets.hero).origin).toBe(new URL(page.url()).origin);
  const sizes = {
    css: await bytes(assets.css),
    js: await bytes(assets.js),
    hero: await bytes([assets.hero])
  };
  console.log("Homepage local asset bytes:", JSON.stringify(sizes));
  expect(sizes.css, "local CSS budget").toBeLessThanOrEqual(budgets.cssBytes);
  expect(sizes.js, "local JS budget").toBeLessThanOrEqual(budgets.jsBytes);
  expect(sizes.hero, "hero image budget").toBeLessThanOrEqual(budgets.heroBytes);
});

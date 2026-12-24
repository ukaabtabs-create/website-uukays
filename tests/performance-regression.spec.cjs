const { test, expect } = require('@playwright/test');

// Initial guardrails, not a measured production baseline. Local CSS and JS only.
// External fonts, images and browser cache transfer sizes are intentionally excluded.
const budgets = { cssBytes: 750 * 1024, scriptBytes: 750 * 1024, requests: 60 };
const routes = ['/index.html', '/profil.html', '/kegiatan.html', '/karya.html', '/foto.html', '/hadist.html'];

for (const route of routes) {
  test('local asset budget: ' + route, async ({ page, baseURL }, testInfo) => {
    const response = await page.goto(route, { waitUntil: 'load' });
    expect(response && response.ok()).toBeTruthy();
    const origin = new URL(baseURL).origin;
    const assets = await page.evaluate((origin) =>
      performance.getEntriesByType('resource')
        .filter(entry => {
          const url = new URL(entry.name);
          return url.origin === origin && /\\.(css|js)$/i.test(url.pathname);
        })
        .map(entry => ({
          path: new URL(entry.name).pathname,
          type: /\\.css$/i.test(new URL(entry.name).pathname) ? 'css' : 'script',
          bytes: entry.decodedBodySize
        })), origin);
    expect(assets.length, 'Local assets should be measurable').toBeGreaterThan(0);
    const cssBytes = assets.filter(a => a.type === 'css').reduce((sum, a) => sum + a.bytes, 0);
    const scriptBytes = assets.filter(a => a.type === 'script').reduce((sum, a) => sum + a.bytes, 0);
    await testInfo.attach('local-asset-budget.json', {
      body: JSON.stringify({ route, cssBytes, scriptBytes, requests: assets.length, assets }, null, 2),
      contentType: 'application/json'
    });
    expect(cssBytes, 'CSS decoded bytes').toBeLessThanOrEqual(budgets.cssBytes);
    expect(scriptBytes, 'JavaScript decoded bytes').toBeLessThanOrEqual(budgets.scriptBytes);
    expect(assets.length, 'Local CSS/JS request count').toBeLessThanOrEqual(budgets.requests);
  });
}

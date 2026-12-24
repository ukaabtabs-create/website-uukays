const { test, expect } = require("@playwright/test");

const routes = ["/", "/profil.html", "/kegiatan.html", "/karya.html", "/foto.html", "/hadist.html"];
const viewports = [
  { name: "phone", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 }
];

for (const viewport of viewports) {
  for (const route of routes) {
    test(`responsive layout: ${viewport.name} ${route}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const response = await page.goto("/");
      expect(response && response.ok()).toBeTruthy();
      if (route !== "/") {
        const target = await page.goto(route);
        expect(target && target.ok()).toBeTruthy();
      }
      await expect(page.locator("main")).toHaveCount(1);
      await expect(page.locator("main")).toBeVisible();
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth
      }));
      expect(dimensions.document, "Page should not overflow horizontally")
        .toBeLessThanOrEqual(dimensions.viewport + 1);
    });
  }
}

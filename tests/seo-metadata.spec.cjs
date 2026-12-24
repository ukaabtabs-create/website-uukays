const { test, expect } = require("@playwright/test");

const routes = ["/", "/profil.html", "/kegiatan.html", "/karya.html", "/foto.html", "/hadist.html"];

for (const route of routes) {
  test(`SEO metadata is present on ${route}`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response && response.ok()).toBeTruthy();
    await expect(page.locator("head title")).toHaveCount(1);
    await expect(page.locator("head title")).toHaveText(/\S/);
    const description = page.locator('head meta[name="description"]');
    await expect(description).toHaveCount(1);
    await expect(description).toHaveAttribute("content", /\S/);
    for (const property of ["og:title", "og:description", "og:image"]) {
      const tag = page.locator(`head meta[property="${property}"]`);
      await expect(tag).toHaveCount(1);
      await expect(tag).toHaveAttribute("content", /\S/);
    }
    const image = await page.locator('head meta[property="og:image"]').getAttribute("content");
    expect(() => new URL(image)).not.toThrow();
    expect(["http:", "https:"]).toContain(new URL(image).protocol);
    await expect(page.locator("html")).toHaveAttribute("lang", /\S/);
  });
}

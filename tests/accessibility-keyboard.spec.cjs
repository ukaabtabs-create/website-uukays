const { test, expect } = require("@playwright/test");

const pages = [
  "/", "/profil.html", "/kegiatan.html", "/karya.html", "/foto.html",
  "/hadist.html", "/case-study-dashboard.html", "/case-study-fragrance.html",
  "/case-study-outdoor-photography.html", "/case-study-personal-website.html",
  "/case-study-porsche.html", "/404.html"
];

for (const path of pages) {
  test(`accessibility landmarks and heading on ${path}`, async ({ page }) => {
    await page.goto(path);
    const main = page.locator("#main-content");
    await expect(main).toHaveCount(1);
    await expect(main).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toBeVisible();
    if (path !== "/404.html") await expect(page.locator("nav[aria-label]")).not.toHaveCount(0);
    const skip = page.locator("a.skip-link");
    await expect(skip).toHaveAttribute("href", "#main-content");
    await page.keyboard.press("Tab");
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
  });
}

test("project filters can be operated with the keyboard", async ({ page }) => {
  await page.goto("/karya.html");
  const filter = page.locator(".karya-filter[data-filter='graphic']");
  await filter.focus();
  await page.keyboard.press("Enter");
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".karya-card:visible")).toHaveCount(2);
  const all = page.locator(".karya-filter[data-filter='all']");
  await all.focus();
  await page.keyboard.press("Space");
  await expect(all).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".karya-card:visible")).toHaveCount(3);
});

test("gallery lightbox restores keyboard focus", async ({ page }) => {
  await page.goto("/foto.html");
  const trigger = page.locator(".foto-grid [data-lightbox]").first();
  await trigger.focus();
  await page.keyboard.press("Enter");
  const lightbox = page.locator(".lightbox");
  await expect(lightbox).toHaveAttribute("aria-hidden", "false");
  await page.keyboard.press("Escape");
  await expect(lightbox).toHaveAttribute("aria-hidden", "true");
  await expect(trigger).toBeFocused();
});

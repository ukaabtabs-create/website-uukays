const { test, expect } = require("@playwright/test");

const pages = [
  "/", "/profil.html", "/kegiatan.html", "/karya.html", "/foto.html",
  "/hadist.html", "/case-study-dashboard.html", "/case-study-fragrance.html",
  "/case-study-outdoor-photography.html", "/case-study-personal-website.html",
  "/case-study-porsche.html", "/404.html"
];

test.describe("UKAABTABS static page smoke tests", () => {
  for (const path of pages) {
    test(`loads ${path} with English metadata`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response && response.status()).toBe(200);
      await expect(page.locator("a.skip-link")).toHaveAttribute("href", "#main-content");
      await expect(page.locator("#main-content")).toHaveCount(1);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page).toHaveTitle(/.+/);
      await expect(page.locator("meta[name='description']")).toHaveAttribute("content", /.+/);
    });
  }

  for (const width of [390, 768]) {
    test(`main pages do not overflow horizontally at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      for (const path of pages.filter((item) => item !== "/404.html")) {
        await page.goto(path);
        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth
        }));
        expect(
          dimensions.document,
          `Unexpected horizontal overflow on ${path}: ${JSON.stringify(dimensions)}`
        ).toBeLessThanOrEqual(dimensions.viewport + 2);
      }
    });
  }

  test("mobile navigation opens and closes with Escape", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const toggle = page.locator(".navbar-toggle");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  test("runtime remains usable when matchMedia and requestAnimationFrame are unavailable", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      window.matchMedia = undefined;
      window.requestAnimationFrame = undefined;
    });
    await page.goto("/");
    await expect(page.locator(".theme-toggle")).toBeVisible();
    const initialTheme = await page.locator("html").getAttribute("data-theme");
    expect(["light", "dark"]).toContain(initialTheme);
    await page.locator(".theme-toggle").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", initialTheme === "dark" ? "light" : "dark");
    expect(errors).toEqual([]);
  });

  test("runtime tolerates a missing performance clock", async ({ page }) => {
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => {
      window.matchMedia = undefined;
      window.requestAnimationFrame = undefined;
      Object.defineProperty(window.performance, "now", { value: undefined, configurable: true });
    });
    await page.goto("/");
    const toggle = page.locator(".theme-toggle");
    await expect(toggle).toBeVisible();
    const before = await page.locator("html").getAttribute("data-theme");
    await toggle.click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", before || "");
    await expect(page.locator(".hero-clock .hc-date")).not.toBeEmpty();
    expect(errors).toEqual([]);
  });

  test("WIB clock works without Intl formatToParts", async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: "UTC" });
    const page = await context.newPage();
    try {
      await page.addInitScript(() => {
        Intl.DateTimeFormat.prototype.formatToParts = undefined;
      });
      await page.goto("/");
      await expect(page.locator(".hero-clock .hc-h")).toHaveText(/^(0[0-9]|1[0-9]|2[0-3])$/);
      const actual = await page.locator(".hero-clock .hc-h").textContent();
      const expected = await page.evaluate(() => {
        const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
        return String(now.getUTCHours()).padStart(2, "0");
      });
      expect(actual).toBe(expected);
      await expect(page.locator(".hero-clock .hc-date")).not.toBeEmpty();
    } finally {
      await context.close();
    }
  });

  test("WIB date remains visible when Intl formatting is unavailable", async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: "UTC" });
    const page = await context.newPage();
    try {
      await page.addInitScript(() => { window.Intl = undefined; });
      await page.goto("/");
      const date = page.locator(".hero-clock .hc-date");
      await expect(date).toHaveText(/^(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday), \d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/);
      const expected = await page.evaluate(() => {
        const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        return days[wib.getUTCDay()] + ", " + wib.getUTCDate() + " " + months[wib.getUTCMonth()] + " " + wib.getUTCFullYear();
      });
      await expect(date).toHaveText(expected);
    } finally {
      await context.close();
    }
  });

  test("intro audio retries on gesture after synchronous failure", async ({ page }) => {
    await page.addInitScript(() => {
      window.__introAttempts = 0;
      window.Audio = function () {
        this.play = function () {
          window.__introAttempts++;
          if (window.__introAttempts === 1) throw new Error("Playback blocked");
          return Promise.resolve();
        };
      };
    });
    await page.goto("/");
    await expect.poll(() => page.evaluate(() => window.__introAttempts)).toBe(1);
    expect(await page.evaluate(() => sessionStorage.getItem("uukays-intro"))).toBeNull();
    await page.locator(".theme-toggle").click();
    await expect.poll(() => page.evaluate(() => window.__introAttempts)).toBe(2);
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("uukays-intro"))).toBe("1");
  });

  test("theme toggle switches between light and dark", async ({ page }) => {
    await page.goto("/");
    const toggle = page.locator(".theme-toggle");
    await expect(toggle).toBeVisible();
    const before = await page.locator("html").getAttribute("data-theme");
    await toggle.click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", before || "");
  });

  test("project filters show matching work and restore all work", async ({ page }) => {
    await page.goto("/karya.html");
    await page.locator(".karya-filter[data-filter='graphic']").click();
    await expect(page.locator(".karya-card:visible")).toHaveCount(2);
    await expect(page.locator(".karya-filter[data-filter='graphic']")).toHaveAttribute("aria-pressed", "true");
    await page.locator(".karya-filter[data-filter='ui']").click();
    await expect(page.locator(".karya-card:visible")).toHaveCount(1);
    await expect(page.locator(".s5-empty")).toBeHidden();
    await page.locator(".karya-filter[data-filter='all']").click();
    await expect(page.locator(".karya-card:visible")).toHaveCount(3);
    await expect(page.locator(".s5-empty")).toBeHidden();
  });

  test("photo lightbox opens and closes with Escape", async ({ page }) => {
    await page.goto("/foto.html");
    await page.locator("[data-lightbox]").first().click();
    await expect(page.locator(".lightbox")).toHaveAttribute("aria-hidden", "false");
    await page.keyboard.press("Escape");
    await expect(page.locator(".lightbox")).toHaveAttribute("aria-hidden", "true");
  });

  test("homepage activity modal opens and closes with Escape", async ({ page }) => {
    await page.goto("/");
    await page.locator("[data-modal-target]").first().click();
    await expect(page.locator(".modal.is-open")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(page.locator(".modal.is-open")).toHaveCount(0);
    await expect(page.locator("[data-modal-target]").first()).toBeFocused();
  });
  test("local images load without broken image responses", async ({ page }) => {
    const failures = [];
    page.on("requestfailed", (request) => {
      if (new URL(request.url()).origin === "http://127.0.0.1:4173") {
        failures.push(request.url() + " — " + (request.failure()?.errorText || "request failed"));
      }
    });
    page.on("pageerror", (error) => failures.push("JavaScript: " + error.message));

    for (const path of pages.filter((item) => item !== "/404.html")) {
      await page.goto(path);
      await page.locator("img").evaluateAll((images) => {
        images.forEach((image) => { image.loading = "eager"; });
      });
      await page.waitForLoadState("networkidle");
      const broken = await page.locator("img").evaluateAll((images) =>
        images.filter((image) => image.getAttribute("src") && (!image.complete || image.naturalWidth === 0))
          .map((image) => image.currentSrc || image.src)
      );
      expect(broken, "Broken images on " + path).toEqual([]);
    }
    expect(failures, "Local request or uncaught JavaScript failures").toEqual([]);
  });

  test("desktop, tablet, and narrow mobile layouts stay within viewport", async ({ page }) => {
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of pages.filter((item) => item !== "/404.html")) {
        await page.goto(path);
        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth
        }));
        expect(
          dimensions.document,
          "Horizontal overflow at " + width + "px on " + path + ": " + JSON.stringify(dimensions)
        ).toBeLessThanOrEqual(dimensions.viewport + 2);
      }
    }
  });

});

test("modal keeps keyboard focus inside and restores the trigger on close", async ({ page }) => {
  await page.goto("/");
  const trigger = page.locator("[data-modal-target]").first();
  await trigger.click();
  const modal = page.locator(".modal.is-open");
  const close = modal.locator(".close-modal");
  await expect(close).toBeFocused();
  const focusables = modal.locator('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
  await focusables.last().focus();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("interactive elements expose accessible names and form controls have labels", async ({ page }) => {
  for (const path of pages) {
    await page.goto(path);
    const issues = await page.evaluate(() => {
      const ignored = (el) => el.closest('[aria-hidden="true"], [hidden]') || el.getAttribute("type") === "hidden";
      const nameOf = (el) => {
        const labelledBy = el.getAttribute("aria-labelledby");
        const labelledText = labelledBy ? labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.innerText || "").join(" ") : "";
        const associatedLabels = el.labels ? Array.from(el.labels).map((label) => label.innerText || label.textContent || "").join(" ") : "";
        return (el.getAttribute("aria-label") || labelledText || associatedLabels || el.innerText || el.value || el.getAttribute("title") ||
          Array.from(el.querySelectorAll("img[alt]")).map((img) => img.alt).join(" ")).trim();
      };
      const unnamed = Array.from(document.querySelectorAll("a[href], button, input, select, textarea"))
        .filter((el) => !ignored(el) && !nameOf(el))
        .map((el) => el.outerHTML.slice(0, 180));
      const unlabeledFields = Array.from(document.querySelectorAll("input:not([type=hidden]), select, textarea"))
        .filter((el) => !ignored(el) && !el.labels?.length && !el.getAttribute("aria-label") && !el.getAttribute("aria-labelledby"))
        .map((el) => el.outerHTML.slice(0, 180));
      const imagesWithoutAlt = Array.from(document.querySelectorAll("img:not([alt])"))
        .map((el) => el.outerHTML.slice(0, 180));
      return { unnamed, unlabeledFields, imagesWithoutAlt };
    });
    expect(issues.unnamed, "Unnamed interactive elements on " + path).toEqual([]);
    expect(issues.unlabeledFields, "Form fields without labels on " + path).toEqual([]);
    expect(issues.imagesWithoutAlt, "Images missing alt attributes on " + path).toEqual([]);
  }
});

test("skip link is the first keyboard stop on every page", async ({ page }) => {
  for (const path of pages) {
    await page.goto(path);
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
  }
});

test("mobile menu announces its expanded and collapsed state", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.locator(".navbar-toggle");
  await expect(toggle).toHaveAttribute("aria-label", "Open menu");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).toHaveAttribute("aria-label", "Close menu");
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAttribute("aria-label", "Open menu");
});

test("local JavaScript is deferred to avoid blocking HTML parsing", async ({ page }) => {
  for (const path of pages) {
    await page.goto(path);
    const blockingScripts = await page.locator("script[src]:not([defer]):not([async])").evaluateAll((scripts) =>
      scripts.map((script) => script.getAttribute("src"))
    );
    expect(blockingScripts, "Parser-blocking scripts on " + path).toEqual([]);
  }
});

test("gallery navigation, full-frame images and focus restoration", async ({ page }) => {
  await page.goto("/foto.html");
  const items = page.locator(".foto-grid [data-lightbox]");
  const first = items.first();
  const lightbox = page.locator(".lightbox");
  await first.click();
  await expect(lightbox).toHaveAttribute("aria-hidden", "false");
  await expect(lightbox.locator(".lb-count")).toHaveText("1 / " + await items.count());
  await page.keyboard.press("ArrowRight");
  await expect(lightbox.locator(".lb-count")).toHaveText("2 / " + await items.count());
  await page.keyboard.press("ArrowLeft");
  await expect(lightbox.locator(".lb-count")).toHaveText("1 / " + await items.count());
  await page.keyboard.press("Escape");
  await expect(first).toBeFocused();
  await expect(lightbox).toHaveAttribute("aria-hidden", "true");
  const fit = await first.locator("img").evaluate((img) => getComputedStyle(img).objectFit);
  expect(fit).toBe("contain");
});

test("animation clock remains consistent without performance.now", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window.performance, "now", { value: undefined, configurable: true });
    const nativeFrame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => nativeFrame(() => callback(-1000000));
  });
  await page.goto("/");
  const hero = page.locator(".home-page-title");
  await expect(hero).toBeVisible();
  await expect(hero).toHaveClass(/is-scrambling/, { timeout: 5000 });
  await expect(hero).not.toHaveClass(/is-scrambling/, { timeout: 6000 });
});

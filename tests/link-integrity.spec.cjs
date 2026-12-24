const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");

const pages = ["/", "/profil.html", "/kegiatan.html", "/karya.html", "/foto.html", "/hadist.html"];
const root = process.cwd();

for (const route of pages) {
  test(`local links and assets exist on ${route}`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response && response.ok()).toBeTruthy();
    const urls = await page.evaluate(() => {
      const nodes = document.querySelectorAll("a[href], img[src], script[src], link[href], source[src]");
      return [...nodes].map(node => {
        const raw = node.getAttribute("href") ?? node.getAttribute("src");
        if (!raw || raw.startsWith("#")) return null;
        try {
          const url = new URL(raw, document.baseURI);
          if (!["http:", "https:"].includes(url.protocol) || url.origin !== location.origin) return null;
          return url.pathname;
        } catch { return null; }
      }).filter(Boolean);
    });
    const missing = [];
    for (const pathname of new Set(urls)) {
      let decoded;
      try { decoded = decodeURIComponent(pathname); }
      catch { missing.push(pathname); continue; }
      const target = path.resolve(root, "." + decoded, decoded.endsWith("/") ? "index.html" : "");
      if (!target.startsWith(root + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
        missing.push(pathname);
      }
    }
    expect(missing, "Missing local files: " + missing.join(", ")).toEqual([]);
  });
}

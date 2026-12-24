const { test, expect } = require("@playwright/test");

// Local lab diagnostics only; not a field-data or INP measurement.
test("record homepage lab performance", async ({ page, browserName }, testInfo) => {
  test.skip(browserName !== "chromium", "Performance entries vary by engine");
  await page.addInitScript(() => {
    const metrics = { lcpMs: null, cls: 0, supported: [] };
    window.__labVitals = metrics;
    let sessionStart = 0, lastShift = 0, sessionValue = 0;
    const types = PerformanceObserver.supportedEntryTypes || [];
    for (const type of ["largest-contentful-paint", "layout-shift"]) {
      if (!types.includes(type)) continue;
      metrics.supported.push(type);
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (type === "largest-contentful-paint") metrics.lcpMs = entry.startTime;
          if (type === "layout-shift" && !entry.hadRecentInput) {
            if (sessionValue > 0 && entry.startTime - lastShift < 1000 &&
                entry.startTime - sessionStart < 5000) {
              sessionValue += entry.value;
            } else {
              sessionStart = entry.startTime;
              sessionValue = entry.value;
            }
            lastShift = entry.startTime;
            metrics.cls = Math.max(metrics.cls, sessionValue);
          }
        }
      });
      observer.observe({ type, buffered: true });
    }
  });
  await page.goto("/", { waitUntil: "load" });
  await page.waitForTimeout(1000);
  const result = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const fcp = performance.getEntriesByName("first-contentful-paint")[0];
    return {
      ...window.__labVitals,
      fcpMs: fcp ? fcp.startTime : null,
      domContentLoadedMs: nav ? nav.domContentLoadedEventEnd : null,
      loadMs: nav ? nav.loadEventEnd : null
    };
  });
  await testInfo.attach("homepage-lab-vitals", {
    body: JSON.stringify(result, null, 2),
    contentType: "application/json"
  });
  expect(result.loadMs).not.toBeNull();
});

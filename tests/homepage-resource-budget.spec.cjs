const fs = require("node:fs");
const path = require("node:path");
const { test, expect } = require("@playwright/test");

const budgets = require("./performance-budget.config.cjs");

test("homepage stays within local resource budget", async ({ page }, testInfo) => {
  await page.goto("/", { waitUntil: "load" });
  const resources = await page.evaluate(() => {
    const entries = [
      ...performance.getEntriesByType("navigation"),
      ...performance.getEntriesByType("resource")
    ];
    return entries.filter(entry => new URL(entry.name).origin === location.origin)
      .map(entry => ({ name: entry.name, bytes: entry.encodedBodySize || 0 }));
  });
  const total = resources.reduce((sum, item) => sum + item.bytes, 0);
  const measurement = {
    measuredAt: new Date().toISOString(),
    browser: testInfo.project.name,
    budgets,
    requests: resources.length,
    encodedBytes: total,
    resources
  };
  const report = JSON.stringify(measurement, null, 2);

  // Persist a real file so the workflow's test-results artifact upload has content.
  fs.mkdirSync(testInfo.outputDir, { recursive: true });
  fs.writeFileSync(path.join(testInfo.outputDir, "homepage-resource-budget.json"), report);
  console.log("HOMEPAGE_RESOURCE_BUDGET " + JSON.stringify({
    browser: measurement.browser,
    requests: measurement.requests,
    encodedBytes: measurement.encodedBytes,
    maxRequests: budgets.maxRequests,
    maxEncodedBytes: budgets.maxEncodedBytes
  }));

  await testInfo.attach("local-resource-budget", {
    body: report,
    contentType: "application/json"
  });
  expect(resources.length, "same-origin resource count").toBeLessThanOrEqual(budgets.maxRequests);
  expect(total, "same-origin encoded response body bytes").toBeLessThanOrEqual(budgets.maxEncodedBytes);
});

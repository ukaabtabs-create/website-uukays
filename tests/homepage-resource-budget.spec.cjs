const { test, expect } = require("@playwright/test");

const budgets = require("./performance-budget.config.cjs");

test("homepage stays within local resource budget", async ({ page, baseURL }, testInfo) => {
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
  await testInfo.attach("local-resource-budget", {
    body: JSON.stringify({ budgets, requests: resources.length, encodedBytes: total, resources }, null, 2),
    contentType: "application/json"
  });
  expect(resources.length, "same-origin resource count").toBeLessThanOrEqual(budgets.maxRequests);
  expect(total, "same-origin encoded response body bytes").toBeLessThanOrEqual(budgets.maxEncodedBytes);
});

const { test, expect } = require("@playwright/test");

// WCAG 2.x relative luminance, for opaque sRGB colors only.
function luminance(rgb) {
  const linear = rgb.map(value => {
    const s = value / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test("contrast calculation reference values", () => {
  expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
  expect(contrast([100, 100, 100], [100, 100, 100])).toBeCloseTo(1, 5);
});

for (const theme of ["dark", "light"]) {
  test(`core text color tokens meet AA in ${theme} theme`, async ({ page }) => {
    await page.addInitScript(value => {
      try { localStorage.setItem("uukays-theme", value); } catch {}
    }, theme);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const pairs = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.cssText = "position:absolute;visibility:hidden;";
      document.body.appendChild(probe);
      function rgb(token) {
        probe.style.color = "var(" + token + ")";
        const value = getComputedStyle(probe).color;
        const match = value.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
        if (!match) throw new Error("Expected opaque RGB for " + token + ": " + value);
        return match.slice(1).map(Number);
      }
      try {
        return [
          ["ink / paper", rgb("--ink"), rgb("--paper")],
          ["body / paper", rgb("--body"), rgb("--paper")],
          ["ink / card", rgb("--ink"), rgb("--card")],
          ["body / card", rgb("--body"), rgb("--card")],
          ["on-accent / accent", rgb("--on-accent"), rgb("--accent")]
        ];
      } finally { probe.remove(); }
    });
    for (const [label, foreground, background] of pairs) {
      const ratio = contrast(foreground, background);
      expect(ratio, `${theme}: ${label} contrast ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
  });
}

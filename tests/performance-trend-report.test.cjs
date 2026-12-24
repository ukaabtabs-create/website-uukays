"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

const script = path.resolve(__dirname, "../scripts/performance-trend-report.cjs");

function run(samples) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "performance-trend-"));
  try {
    const files = samples.map((sample, index) => {
      const file = path.join(directory, "sample-" + index + ".json");
      fs.writeFileSync(file, JSON.stringify(sample));
      return file;
    });
    return spawnSync(process.execPath, [script, ...files], { encoding: "utf8" });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

test("renders chronological trend and keeps small samples provisional", () => {
  const result = run([
    { measuredAt: "2026-12-24T02:00:00Z", browser: "chromium", requests: 20, encodedBytes: 300 },
    { measuredAt: "2026-12-24T01:00:00Z", browser: "chromium", requests: 18, encodedBytes: 250 }
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.indexOf("2026-12-24T01:00:00Z") < result.stdout.indexOf("2026-12-24T02:00:00Z"));
  assert.match(result.stdout, /Insufficient samples/);
  assert.match(result.stderr, /at least 3 comparable CI measurements/);
});

test("rejects mixed-browser trend inputs", () => {
  const result = run([
    { browser: "chromium", requests: 18, encodedBytes: 250 },
    { browser: "firefox", requests: 20, encodedBytes: 300 }
  ]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /different browsers/);
});

"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

const analyzer = path.resolve(__dirname, "../scripts/analyze-performance-baseline.cjs");

function runAnalyzer(samples) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "performance-baseline-"));
  try {
    const files = samples.map((sample, index) => {
      const file = path.join(directory, "sample-" + (index + 1) + ".json");
      fs.writeFileSync(file, JSON.stringify(sample));
      return file;
    });
    return spawnSync(process.execPath, [analyzer, ...files], { encoding: "utf8" });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

function sample(browser, requests, encodedBytes) {
  return { browser, requests, encodedBytes };
}

test("marks fewer than three comparable samples as insufficient", () => {
  const result = runAnalyzer([sample("chromium", 18, 2748656)]);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.sampleCount, 1);
  assert.equal(report.calibrationStatus, "insufficient-samples");
  assert.deepEqual(report.requests, { min: 18, median: 18, max: 18 });
  assert.match(result.stderr, /at least 3 comparable CI runs/);
});

test("reports min, median, and max for three samples", () => {
  const result = runAnalyzer([
    sample("chromium", 18, 200),
    sample("chromium", 22, 400),
    sample("chromium", 20, 300)
  ]);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.sampleCount, 3);
  assert.equal(report.calibrationStatus, "reviewable");
  assert.deepEqual(report.requests, { min: 18, median: 20, max: 22 });
  assert.deepEqual(report.encodedBytes, { min: 200, median: 300, max: 400 });
});

test("rejects mixed-browser measurements", () => {
  const result = runAnalyzer([
    sample("chromium", 18, 200),
    sample("firefox", 20, 300)
  ]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /different browsers/);
});

test("rejects measurements without numeric metrics", () => {
  const result = runAnalyzer([{ browser: "chromium", requests: "18", encodedBytes: 200 }]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /expected numeric requests and encodedBytes/);
});

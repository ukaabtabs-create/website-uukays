#!/usr/bin/env node
"use strict";

const fs = require("node:fs");

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("Usage: node scripts/performance-trend-report.cjs <measurement.json> [measurement.json ...]");
  process.exit(2);
}

const rows = files.map(file => {
  const sample = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Number.isFinite(sample.requests) || !Number.isFinite(sample.encodedBytes)) {
    throw new Error(file + ": expected numeric requests and encodedBytes fields");
  }
  return {
    file,
    measuredAt: sample.measuredAt || "date unavailable",
    browser: sample.browser || "unknown",
    requests: sample.requests,
    encodedBytes: sample.encodedBytes
  };
}).sort((a, b) => String(a.measuredAt).localeCompare(String(b.measuredAt)));

const browsers = [...new Set(rows.map(row => row.browser))];
if (browsers.length !== 1) {
  throw new Error("Do not combine measurements from different browsers: " + browsers.join(", "));
}

const status = rows.length >= 3 ? "Reviewable (manual review required)" : "Insufficient samples (minimum 3)";
const lines = [
  "# Homepage performance trend",
  "",
  "- Browser: " + browsers[0],
  "- Samples: " + rows.length,
  "- Calibration status: " + status,
  "- This report is descriptive; it does not change performance thresholds.",
  "",
  "| Measured at | Requests | Encoded bytes | Source file |",
  "| --- | ---: | ---: | --- |",
  ...rows.map(row => "| " + row.measuredAt + " | " + row.requests + " | " + row.encodedBytes + " | " + row.file.replace(/\\|/g, "\\\\|") + " |")
];

console.log(lines.join("\n"));
if (rows.length < 3) {
  console.error("Trend is provisional: collect at least 3 comparable CI measurements.");
}

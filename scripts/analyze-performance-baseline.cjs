#!/usr/bin/env node
"use strict";

const fs = require("node:fs");

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("Usage: node scripts/analyze-performance-baseline.cjs <measurement.json> [measurement.json ...]");
  process.exit(2);
}

const measurements = files.map(file => {
  const value = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Number.isFinite(value.requests) || !Number.isFinite(value.encodedBytes)) {
    throw new Error(file + ": expected numeric requests and encodedBytes fields");
  }
  return {
    file,
    measuredAt: value.measuredAt || null,
    browser: value.browser || "unknown",
    requests: value.requests,
    encodedBytes: value.encodedBytes
  };
});

const browsers = [...new Set(measurements.map(item => item.browser))];
if (browsers.length !== 1) {
  throw new Error("Do not combine measurements from different browsers: " + browsers.join(", "));
}

function stats(key) {
  const values = measurements.map(item => item[key]).sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  const median = values.length % 2
    ? values[middle]
    : (values[middle - 1] + values[middle]) / 2;
  return { min: values[0], median, max: values[values.length - 1] };
}

const result = {
  browser: browsers[0],
  sampleCount: measurements.length,
  calibrationStatus: measurements.length >= 3 ? "reviewable" : "insufficient-samples",
  minimumRecommendedSamples: 3,
  requests: stats("requests"),
  encodedBytes: stats("encodedBytes"),
  measurements
};

console.log(JSON.stringify(result, null, 2));
if (measurements.length < 3) {
  console.error("Baseline is provisional: collect at least 3 comparable CI runs before calibration.");
}

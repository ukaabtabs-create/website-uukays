"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  isValidMeasurement,
  isSafeRunId,
  isSafeArtifactSize,
  isSafeArchiveEntry
} = require("../scripts/collect-performance-history.cjs");

const validSample = {
  browser: "chromium",
  requests: 18,
  encodedBytes: 2748656,
  measuredAt: "2026-12-24T04:24:57.046Z"
};

test("accepts a valid Chromium measurement", () => {
  assert.equal(isValidMeasurement(validSample), true);
});

test("rejects missing, non-object, and non-Chromium samples", () => {
  assert.equal(isValidMeasurement(null), false);
  assert.equal(isValidMeasurement(undefined), false);
  assert.equal(isValidMeasurement({ ...validSample, browser: "firefox" }), false);
});

test("rejects negative, fractional, unsafe, or non-numeric metrics", () => {
  for (const requests of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, "18", NaN]) {
    assert.equal(isValidMeasurement({ ...validSample, requests }), false);
  }
  for (const encodedBytes of [-1, 1.25, Number.MAX_SAFE_INTEGER + 1, "100"]) {
    assert.equal(isValidMeasurement({ ...validSample, encodedBytes }), false);
  }
});

test("requires a parseable measurement timestamp", () => {
  for (const measuredAt of ["", "not-a-date", null, 123]) {
    assert.equal(isValidMeasurement({ ...validSample, measuredAt }), false);
  }
});

test("accepts only positive decimal run and artifact identifiers", () => {
  for (const id of [1, "42", "9007199254740991"]) {
    assert.equal(isSafeRunId(id), true);
  }
  for (const id of [0, -1, "../42", "1/2", "abc", "", null, undefined]) {
    assert.equal(isSafeRunId(id), false);
  }
});

test("accepts a normal archive measurement path", () => {
  assert.equal(isSafeArchiveEntry("performance-history/homepage-resource-budget.json"), true);
});

test("rejects absolute, traversal, backslash, empty, and non-canonical archive paths", () => {
  for (const entry of [
    "/tmp/homepage-resource-budget.json",
    "../homepage-resource-budget.json",
    "a/../homepage-resource-budget.json",
    "a\\..\\homepage-resource-budget.json",
    "",
    "./homepage-resource-budget.json",
    "a/./homepage-resource-budget.json",
    "a//homepage-resource-budget.json",
    "a/",
    "C:/temp/homepage-resource-budget.json",
    "a/\0/homepage-resource-budget.json"
  ]) {
    assert.equal(isSafeArchiveEntry(entry), false, JSON.stringify(entry));
  }
});

test("accepts only positive artifact sizes up to 10 MiB", () => {
  assert.equal(isSafeArtifactSize(1), true);
  assert.equal(isSafeArtifactSize(10 * 1024 * 1024), true);
  for (const size of [0, -1, 10 * 1024 * 1024 + 1, 1.5, "1024", null, undefined]) {
    assert.equal(isSafeArtifactSize(size), false);
  }
});

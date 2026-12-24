// Run with: node tests/animation-clock.test.cjs
// Exercises the production clock in isolation, without a browser.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "..", "uukays.js"), "utf8");
const start = source.indexOf("    var lastAnimationTime = 0;");
const end = source.indexOf("    var nativeRequestFrame", start);
assert.ok(start >= 0 && end > start, "clock block must exist");
const clockSource = source.slice(start, end);
let wall = 100000, perf = 100, available = true;
const context = {
  Date: { now: () => wall },
  window: { performance: { now: () => {
    if (!available) throw new Error("clock unavailable");
    return perf;
  } } },
  isFinite
};
vm.createContext(context);
vm.runInContext(clockSource, context);
const now = () => context.animationClockNow();
assert.equal(now(), 0);
perf += 16;
assert.equal(now(), 16);
available = false;
wall += 1000;
assert.equal(now(), 16, "source switch must not jump");
wall += 20;
assert.equal(now(), 36, "fallback advances");
available = true;
perf += 500;
assert.equal(now(), 36, "recovery must not jump");
perf += 16;
assert.equal(now(), 52, "performance clock resumes");
perf = NaN;
assert.equal(now(), 52, "invalid performance clock uses fallback");
wall += 10;
assert.equal(now(), 62);
wall -= 5;
assert.equal(now(), 62, "backward wall time must not reverse animation");
console.log("Animation clock regression checks passed");

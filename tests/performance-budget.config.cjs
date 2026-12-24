// Provisional CI guardrails. Recalibrate from repeatable CI artifacts before tightening.
module.exports = Object.freeze({
  maxRequests: 100,
  maxEncodedBytes: 8 * 1024 * 1024
});

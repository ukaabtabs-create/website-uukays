# Homepage performance budget

## Scope

The automated guardrail in `tests/homepage-resource-budget.spec.cjs` measures requests and encoded response-body bytes for resources whose origin matches the homepage origin. Third-party resources are excluded. The navigation entry and resource entries are both included in the request count.

## Current thresholds

The values live in `tests/performance-budget.config.cjs`:

| Metric | Current threshold | Status |
| --- | ---: | --- |
| Same-origin entries | 100 | Provisional |
| Encoded response-body bytes | 8 MiB | Provisional |

These are initial CI guardrails, not measured production baselines, user-experience targets, or claims about current site usage. The byte total uses the browser's `encodedBodySize`; entries for which the browser reports zero contribute zero.

## Calibration procedure

1. Run the performance workflow on the same commit and Chromium environment at least three times.
2. Retain each `local-resource-budget` JSON attachment and record request count and encoded bytes.
3. Investigate outliers and confirm the page, browser, cache conditions, and test scope are comparable before changing a threshold.
4. Set a threshold from the observed repeatable baseline plus an explicitly documented growth allowance. Do not loosen a threshold solely to silence a failing run.
5. Update the config and this table together, explain the evidence in the commit or pull request, and verify the workflow after the change.

Until repeatable CI measurements are available, keep the current values marked provisional. A passing test means only that the measured run stayed under these configured limits; it does not establish a complete Core Web Vitals or real-user performance baseline.

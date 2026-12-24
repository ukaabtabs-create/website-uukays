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

## Measurement evidence

Each successful Playwright run now writes `homepage-resource-budget.json` under its test output directory. The report includes the timestamp, browser project, configured limits, same-origin entry count, encoded byte total, and per-resource measurements. The workflow uploads the `test-results/` directory as the `performance-test-diagnostics` artifact.

An earlier run did not produce a retained report. Stage 12.63 corrected that by writing the JSON file explicitly; the successful PR #52 run (51508740991) uploaded the diagnostics artifact and supplied the first retained sample below. Repeat comparable runs before changing the provisional limits.

## First retained CI sample

The first retained Chromium measurement is recorded in `tests/performance-baseline-sample.json`:

| Metric | Observed value | Configured limit |
| --- | ---: | ---: |
| Same-origin entries | 18 | 100 |
| Encoded response-body bytes | 2,748,656 (about 2.62 MiB) | 8 MiB |

Source: GitHub Actions run 51508740991 for PR #52, measured 2026-12-24. This is one CI observation only. It is not a stable baseline and must not be used alone to tighten limits.

## Multi-run trend analysis

Use the analyzer with downloaded measurement JSON files from comparable Chromium workflow runs:

```sh
node scripts/analyze-performance-baseline.cjs run-1.json run-2.json run-3.json
```

The report includes sample count and min/median/max for request count and encoded bytes. It refuses to combine different browser projects. Fewer than three samples are explicitly marked `insufficient-samples`; three or more are marked `reviewable`, not automatically calibrated. Review comparability and outliers manually before changing thresholds.


## Analyzer regression tests

Stage 12.65 adds dependency-free Node.js tests for the baseline analyzer. CI verifies that one or two samples remain marked `insufficient-samples`, three samples produce min/median/max statistics, mixed-browser data is rejected, and missing numeric metrics fail validation. These tests validate the analysis rules; they do not manufacture additional measurement samples or automatically calibrate the budget.


## Historical trend report

Generate a chronological Markdown report from downloaded measurement JSON files:

```sh
node scripts/performance-trend-report.cjs run-1.json run-2.json run-3.json
```

The report lists each sample's timestamp, request count, encoded bytes, browser, and source filename. Fewer than three samples remain explicitly provisional; three or more are only reviewable and still require manual comparability and outlier review. Mixed-browser inputs are rejected. This report is descriptive only and never changes configured thresholds.

## Automated per-run history artifacts

The performance workflow now copies the measurement JSON into a dedicated `performance-history-<run number>` artifact and generates a Markdown trend report for that run. Each artifact is retained for 30 days using the standard GitHub Actions artifact service; no external storage service or paid integration is added.

The artifact is uploaded even when the workflow reaches the history step after a test failure, but it is skipped when no measurement JSON exists. Download artifacts from separate comparable Chromium runs to build a multi-run report with:

```sh
node scripts/performance-trend-report.cjs run-1.json run-2.json run-3.json
```

Each automated artifact contains only that run's measurement, so its report remains provisional. The 30-day retention is temporary history, not permanent archival; download and preserve samples separately if they are needed beyond the retention window. This automation does not combine runs, create synthetic samples, change thresholds, or calibrate the budget.

## Cross-run history aggregation

On pushes to `main`, the workflow now uses the read-only Actions API permission to inspect up to 20 recent successful `push` runs on `main`. It downloads unexpired artifacts whose names start with `performance-history-`, extracts only the measurement JSON, and accepts only valid Chromium samples with numeric request and encoded-byte metrics and a timestamp. The current run's sample is included separately when available.

The trend report is regenerated from the collected comparable samples and remains descriptive: fewer than three samples are provisional, and three or more still require manual review. Pull-request runs do not query other runs; they report only their own measurement. Collection failures are non-blocking and leave the current run's measurement/report intact.

The collector validates that each sample is Chromium, has non-negative safe-integer request and byte metrics, and carries a parseable timestamp. Run/artifact identifiers and archive entry paths are checked before use. Regression tests cover valid and malformed samples, unsafe identifiers, and archive path traversal. The workflow grants only `actions: read` in addition to `contents: read`.\n\nThe collector validates that each sample is Chromium, has non-negative safe-integer request and byte metrics, and carries a parseable timestamp. Run/artifact identifiers and archive entry paths are checked before use. Regression tests cover valid and malformed samples, unsafe identifiers, and archive path traversal. The workflow grants only `actions: read` in addition to `contents: read`.

This is a rolling collection of up to 20 recent successful main-branch runs whose artifacts have not expired (30-day retention). It is not permanent storage, and expired/missing artifacts are skipped. No third-party service is used, and the workflow does not change thresholds or automatically calibrate the budget.


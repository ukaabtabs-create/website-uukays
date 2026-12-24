# Performance history audit — closeout

## Outcome

The staged browser-performance audit through Stage 12.71 is complete. The pipeline now records Chromium homepage resource measurements, retains per-run history artifacts, and can collect comparable measurements from recent successful pushes to `main`.

This is a CI lab-measurement and reporting workflow. It is not real-user monitoring, a complete Core Web Vitals assessment, or proof of production performance for every visitor.

## Verified scope

- The homepage resource-budget browser test measures same-origin resource entries and encoded response-body bytes.
- Current guardrails remain **provisional**: 100 same-origin entries and 8 MiB encoded response-body bytes.
- Measurement JSON is retained in a dedicated `performance-history-<run number>` artifact for 30 days.
- On pushes to `main`, the collector inspects up to 20 recent successful push runs and attempts to reuse unexpired `performance-history-*` artifacts.
- Historical samples are accepted only for Chromium and only when the required numeric metrics and timestamp are valid.
- Artifact metadata and downloaded ZIP sizes are capped at 10 MiB. Extracted measurement output is capped at 5 MiB.
- Each historical run is processed independently. A missing, oversized, corrupt, or otherwise invalid artifact is skipped without aborting the remaining collection.
- ZIP entry validation rejects absolute paths, traversal segments, empty or dot segments, backslashes, NUL characters, and Windows drive-prefixed paths.
- The workflow uses read-only `contents: read` and `actions: read` permissions.

## Validation evidence

- Stage 12.70 resilience workflow run: [GitHub Actions run 51510704617](https://github.com/ukaabtabs-create/website-uukays/actions/runs/51510704617) — completed successfully.
- Stage 12.71 final archive-validation workflow run: [GitHub Actions run 51511244971](https://github.com/ukaabtabs-create/website-uukays/actions/runs/51511244971) — completed successfully.
- The collector regression suite is wired into the Performance budget workflow with the existing analyzer and trend-report tests.
- These workflow results establish that the configured CI job passed for those commits. They do not imply that thresholds are calibrated or that every possible artifact format has been exercised.

## Interpretation and operational limits

1. Keep the 100-entry and 8 MiB thresholds provisional until at least three comparable Chromium measurements have been reviewed.
2. Three or more samples make a report reviewable, not automatically calibrated. Inspect page scope, browser environment, cache conditions, and outliers manually.
3. Cross-run collection is rolling: it is limited to up to 20 recent successful `main` push runs and artifacts still within the 30-day retention window.
4. Pull-request runs remain isolated from cross-run collection; they report the current run's own measurement.
5. Missing or expired artifacts reduce the available sample count. Do not treat absent samples as zero measurements.
6. The collector is intentionally best-effort for prior runs. A collection warning should be investigated, but it must not be confused with failure of the current run's browser-budget test.

## Cost, permissions, and deployment

- Uses GitHub Actions and its standard artifact retention; no external storage provider or paid third-party integration was added by these stages.
- No write permission was added to the workflow token.
- No performance threshold was automatically changed or calibrated.
- This audit closeout does not deploy the website or merge any additional pull request.

## Useful commands

Run the focused collector tests:

```sh
node --test tests/collect-performance-history.test.cjs
```

Generate a descriptive trend report from downloaded comparable measurement JSON files:

```sh
node scripts/performance-trend-report.cjs run-1.json run-2.json run-3.json
```

Analyze a set of candidate baseline samples:

```sh
node scripts/analyze-performance-baseline.cjs run-1.json run-2.json run-3.json
```

Review the resulting sample count and evidence before proposing any threshold change.

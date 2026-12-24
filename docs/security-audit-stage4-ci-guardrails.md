# Security Audit Stage 4: CI workflow guardrails

## Changes

- Added a concurrency group to the static-site validation workflow. A newer run for the same workflow/ref cancels an obsolete in-progress run, reducing queued duplicate checks.
- Set a 20-minute job timeout for static-site validation so stalled browser or asset checks cannot consume a runner indefinitely.
- Set explicit 10-minute timeouts on the Pages build and deploy jobs.
- Preserved the existing least-privilege permissions, immutable action pins, workflow triggers, and the rule that only `main` can deploy Pages.

## Validation performed

- Reviewed the existing workflow definitions and Playwright web-server timeout before selecting job limits.
- Confirmed the static-site workflow still runs the existing Python, JavaScript, and browser checks.
- Confirmed Pages deployment remains guarded by `github.ref == 'refs/heads/main'`.
- GitHub Actions results must be checked on the pull request after it is opened; no CI pass is assumed by this change.

## Scope and limitations

This stage changes CI orchestration only. It does not change site content, production assets, secrets, billing, or deployment configuration beyond job-level time limits. Dependency pinning/lockfiles remain a separate reproducibility item and are not represented as solved here.

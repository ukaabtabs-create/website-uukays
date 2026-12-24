# Security audit — Stage 2: workflow permission scoping

## Change

The image optimization workflow now declares a workflow-level default of `contents: read` and grants `contents: write` only to its `optimize` job.

## Why

The job still needs repository write access because it commits verified optimized assets to the fixed `stage6-professional-upgrade` branch. The permission is therefore not removed; it is scoped explicitly to the only job that performs the push. Any future jobs added to this workflow inherit the read-only default unless they explicitly request additional permissions.

## Preserved behavior

- Workflow remains manually triggered with `workflow_dispatch`.
- The checkout target remains the fixed `stage6-professional-upgrade` branch.
- Validation, browser smoke tests, and conditional commit/push behavior are unchanged.
- No secret value is exposed; the existing `GITHUB_TOKEN` remains referenced only by the commit step.

## Validation and limitations

- Reviewed the workflow diff to confirm that write access is job-scoped and the existing push target is unchanged.
- CI for this pull request must be checked after GitHub reports the run. The workflow being edited is manually triggered and may not run as part of pull-request CI.
- This change does not reduce the effective permission of the optimize job itself; it prevents unrelated future jobs from inheriting write access by default.
- Action references are still major-version tags and remain a separate supply-chain hardening item.
- No repository settings, secrets, production deployment, or branch protection rules are changed by this stage.

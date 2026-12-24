# Security audit — Stage 1 baseline

## Scope and method

This is a read-only baseline review of repository configuration and the GitHub Actions workflows present at the Stage 12.72 audit-closeout revision. It reviews the visible workflow definitions, branch metadata, and tracked file names. It does not execute code, access deployment secrets, inspect private account settings, or perform an exhaustive secret scan.

Repository: `ukaabtabs-create/website-uukays`

## Findings

### S1 — Default branch has no branch protection

**Evidence:** GitHub branch metadata reports `main` as unprotected and branch protection disabled. The listed long-lived stage branches are also unprotected.

**Risk:** Changes can be pushed or merged without repository-enforced required reviews or status checks. This increases the chance that an accidental or unreviewed change reaches the default branch.

**Recommendation:** Configure branch protection or a repository ruleset for `main`. Require pull requests and the relevant CI checks; consider requiring at least one approval if a second reviewer is available. Keep an administrator bypass only if intentionally needed.

**Priority:** Medium (repository governance).

### S2 — Image optimization workflow has repository write permission

**Evidence:** `.github/workflows/image-optimization.yml` declares workflow-level `contents: write`. It is manually triggered, checks out `stage6-professional-upgrade`, and pushes generated changes back to that same branch using `GITHUB_TOKEN`.

**Risk:** A manually started workflow has write capability for the repository for its entire job, even though the intended write operation is limited to committing optimized assets on one branch. A compromised action or unexpected script behavior in that job could use the token's broader repository write scope.

**Recommendation:** Move write permission to the narrowest job that performs the commit, keep all other jobs read-only, and retain the fixed target branch. Consider a protected environment or explicit approval for this write-capable workflow. Confirm that the workflow remains manually triggered.

**Priority:** Medium (write-capable automation).

### S3 — GitHub Actions are referenced by mutable major-version tags

**Evidence:** Workflow files use action references such as `actions/checkout@v4`, `actions/setup-python@v5`, `actions/setup-node@v4`, `actions/upload-pages-artifact@v3`, and `actions/deploy-pages@v4`.

**Risk:** Major-version tags can move as upstream maintainers publish updates. This is convenient for maintenance but provides weaker supply-chain immutability than pinning each action to a reviewed full commit SHA.

**Recommendation:** For stronger supply-chain controls, pin third-party and first-party actions to verified full commit SHAs and add a comment with the corresponding version. Establish a routine update process so pins do not become stale.

**Priority:** Low to medium (supply-chain hardening).

### S4 — CI installs Playwright dynamically without a repository lockfile

**Evidence:** `.github/workflows/site-check.yml` installs `@playwright/test` with `npm install --no-save --package-lock=false`, then installs browser engines. The tracked-file review did not find a root `package.json` or npm lockfile.

**Risk:** The exact test-runner dependency can change between workflow executions, reducing reproducibility and making dependency review less straightforward.

**Recommendation:** Decide whether browser testing should use a minimal committed package manifest and lockfile, or a deliberately pinned direct package version. Keep browser binaries aligned with the selected Playwright version.

**Priority:** Low to medium (build reproducibility).

## Positive controls observed

- `pages.yml` limits publishing to `refs/heads/main` and grants deployment permissions only to the deploy job.
- `pages.yml` and `site-check.yml` use read-only repository contents permissions for their build/validation work.
- The Pages deployment uses the dedicated `pages: write` and `id-token: write` permissions rather than broad repository write access.
- The image optimization workflow is manually triggered and targets a fixed branch rather than arbitrary user-supplied branch input.

## Explicit limitations

- No secret values were accessed. The available repository review does not expose GitHub Actions secret contents, so this report does **not** certify that no secrets have ever been committed or leaked.
- The tracked-file-name review found no obvious root environment or credential file names, but this is not equivalent to a full history-aware secret scan.
- No dynamic application penetration test, dependency vulnerability scan, or production endpoint test was run.
- Findings describe the reviewed workflow and branch metadata only; confirm current settings in GitHub before making enforcement changes.

## Stage 1 outcome

This stage records a baseline and prioritized hardening recommendations only. It does not change repository settings, rotate credentials, alter workflow permissions, merge a pull request, or deploy the website.

# Security Audit Stage 3 — Pin GitHub Actions to immutable commits

## Scope
All third-party GitHub Actions referenced by the repository's three tracked workflow files under `.github/workflows/` are pinned to full commit SHAs. The human-readable version tag is retained as an inline comment.

## Verified upstream references
Each SHA below was read from the official action repository's Git reference endpoint for the corresponding major tag on 2026-12-24.

| Action | Tag checked | Pinned commit |
| --- | --- | --- |
| actions/checkout | v4 | `11d5960a326750d5838078e36cf38b85af677262` |
| actions/setup-python | v5 | `a26af69be951a213d495a4c3e4e4022e16d87065` |
| actions/setup-node | v4 | `49933ea5288caeca8642d1e84afbd3f7d6820020` |
| actions/upload-pages-artifact | v3 | `56afc609e74202658d3ffba0e8f6dda462b719fa` |
| actions/deploy-pages | v4 | `d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e` |

## Workflow coverage
- `.github/workflows/image-optimization.yml`
- `.github/workflows/pages.yml`
- `.github/workflows/site-check.yml`

## Security effect
A full commit SHA prevents a tag from silently moving to different action code after review. Version comments preserve readability. This does not replace periodic action updates: maintainers should deliberately verify and update pinned SHAs when adopting newer releases.

## Validation and limitations
- The workflow directory was enumerated and all three workflow files were inspected.
- Every `uses:` reference in those files was pinned; no local/composite action references were found.
- Existing triggers, job logic, permission scopes, fixed optimization push target, and Pages main-only deployment condition were preserved.
- PR checks are pending GitHub Actions execution; this document does not claim CI passed.
- No secrets were read or changed. No paid services, deployment settings, or production files were changed.

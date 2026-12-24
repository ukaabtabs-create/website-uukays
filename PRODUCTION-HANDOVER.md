# Stage 11.9 — Production readiness & handover

Status: release preparation only. No merge or deployment authorized.

## Verification
- Candidate 6a2ba798d961e15993df35d20da5df1a344fdf24: Static site integrity completed successfully (run 51483817127).
- Report commit d285172b220c4bd36b9b1f45f4a27b59214c1a2c: run 51484189530 was in progress at review; check its final result.
- This handover adds another commit. Check CI on the exact final candidate before approval.

## Hosting review
- pages.yml deploys on pushes to main and on manual dispatch. Do not dispatch it during preparation.
- The workflow uploads the repository root. Review all published files for unintended content before release.
- Confirm GitHub Pages is configured to use GitHub Actions and confirm the public URL and project subpath.
- No custom domain configuration was found in the repository tree. Repository settings and live hosting have not been verified.
- robots.txt currently allows crawling; sitemap generation is deferred until the canonical URL is confirmed.

## Release procedure (requires explicit approval)
1. Complete manual acceptance in RELEASE-CANDIDATE.md and verify the exact candidate's CI.
2. Confirm public URL, metadata, sitemap, hosting settings and the contents of the deployment artifact.
3. Record the current main SHA as the rollback point and obtain owner approval.
4. Merge the reviewed candidate into main only after approval; this triggers the Pages workflow.
5. Verify the live site, navigation, assets, mobile layout, contact flow and metadata.

## Rollback
If a release regresses, review and approve a revert of the release on main to restore the previous known-good content. Confirm the resulting deployment and live site. Do not force-push main.

## Open items
- Final CI result on the exact release candidate.
- Manual browser and content acceptance.
- Confirm public URL and hosting settings.
- Owner approval for merge and deployment.

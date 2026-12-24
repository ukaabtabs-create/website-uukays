# Stage 12.5 — Release readiness

## Automated checks
- Run `python scripts/validate_site.py` for local links, metadata and assets.
- Run `python scripts/audit_images.py` for image budgets and duplicate reports.
- Run `python -m unittest discover -s tests -p "test_*.py"`.
- Install Playwright and run `npx playwright test` across Chromium, Firefox and WebKit.
- Review the latest successful Static site integrity run for the exact release commit.

## Manual release gate
- Check home, about, activities, work, gallery, hadith and all case studies on desktop and mobile.
- Check keyboard navigation, gallery lightbox, focus restoration, theme and mobile menu.
- Review image quality and loading on a slow connection; check layout shifts.
- Review legacy oversized image warnings and duplicate groups. Optimize only after checking visual quality and references; do not delete assets based on hashes alone.
- Verify social preview URLs and canonical URLs on the deployed site.

## Release procedure
1. Review the branch diff and all CI results.
2. Obtain explicit approval before merging `stage6-professional-upgrade` into `main`.
3. After merge, check the Pages deployment and smoke-test the published site.
4. If a regression occurs, revert the offending commit through a reviewed pull request.

This checklist does not certify a release or claim measured performance scores.

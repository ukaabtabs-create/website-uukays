# Stage 11.7 — Release candidate checklist

Status: candidate on `stage6-professional-upgrade`; not approved for release.
Do not merge or deploy without the owner's explicit approval.

## Automated checks
- [ ] Confirm latest commit's Static site integrity workflow passes.
- [ ] Confirm browser smoke tests pass in Chromium, Firefox and WebKit.
- [ ] Review Python metadata, security, sitemap and asset regression tests.
- [ ] Review any image budget warnings; optimize only after reviewing changes.

Run locally from the repository root:
```bash
python -m pip install Pillow
python scripts/validate_site.py
python scripts/audit_images.py
python -m unittest discover -s tests -p "test_*.py"
npm install --no-save --package-lock=false @playwright/test
npx playwright install --with-deps chromium firefox webkit
npx playwright test
```

The image optimization workflow is manual-only; it can modify the upgrade branch.
It is not required for every content change. Review its output before release.

## Manual acceptance
- [ ] Check home, profile, activities, work, photography, hadith and all five case studies.
- [ ] Check desktop, tablet and narrow mobile layouts, light/dark themes and reduced motion.
- [ ] Check keyboard navigation, menu, lightbox, modal, filters and focus restoration.
- [ ] Check contact form with valid and invalid email; it opens the visitor's email app, not a server submission.
- [ ] Check share links, copy-link feedback, social previews and 404 page.
- [ ] Confirm image rights, personal details and final English copy.

## Production configuration
- [ ] Confirm the final public base URL and hosting path with the owner.
- [ ] Generate sitemap and robots directive with `python scripts/generate_sitemap.py <production-url>`.
- [ ] Add and verify canonical URLs and social preview URLs against the final domain.
- [ ] Review GitHub Pages settings and deployment workflow before merging.
- [ ] Record the approved release commit and previous known-good commit for rollback.

## Release gate
The owner must explicitly approve the merge and deployment. A passing CI run alone
is not release approval. After an approved deployment, verify the live URL,
assets, navigation, contact flow, metadata and sitemap. If a regression occurs,
revert the release commit through a reviewed change and redeploy with approval.

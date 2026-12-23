# UKAABTABS® — Stage 6 Deployment Guide

## Before publishing
1. Review the public profile, contact address, images, and all personal details.
2. Confirm that every displayed project description and tool list accurately reflects the work.
3. Confirm the repository and the final public URL.
4. Keep the complete repository folder structure when publishing.

## GitHub Pages (GitHub Actions)
1. Push the reviewed website contents to the repository's `main` branch only when you are ready to publish.
2. In repository Settings → Pages, set the build/deployment source to **GitHub Actions**.
3. The `.github/workflows/pages.yml` workflow deploys the repository root only after a push to `main`, or when manually started from GitHub Actions.
4. Wait for the workflow to complete, then open the URL shown in the `github-pages` environment.

The current upgrade branch does not trigger a production deployment. This keeps the live site unchanged while the branch is reviewed.

For a project-site URL, check that relative asset paths work under the repository subpath. If you later use a custom domain, configure it in Settings → Pages and add the required DNS records at your domain provider.

## Generate sitemap after choosing the final URL
Run from the repository root:

```bash
python scripts/generate_sitemap.py https://your-real-domain.example
```

This creates `sitemap.xml` and updates `robots.txt` with the matching absolute sitemap URL. Replace the example URL with the actual canonical site URL; do not publish the example hostname. The script validates the URL and expected HTML pages before writing the files.

## Production verification
- Open every page and case study on desktop and mobile.
- Check the browser console and network panel for errors and missing assets.
- Test mobile navigation, theme toggle, project filters, lightboxes, copy-link controls, and keyboard focus.
- Run Lighthouse on the deployed URL (Performance, Accessibility, Best Practices, SEO).
- Verify page titles/descriptions, canonical domain, social preview image, and sitemap in Search Console.
- Test the custom `404.html` by opening a deliberately invalid URL.
- Confirm HTTPS and check all external links before sharing the site.

## Important limits
This repository includes a static integrity check, a custom 404 page, and a GitHub Pages deployment workflow. These do not verify repository permissions, DNS, a public domain, or live browser behavior. Lighthouse and assistive-technology testing must be run against the deployed site.

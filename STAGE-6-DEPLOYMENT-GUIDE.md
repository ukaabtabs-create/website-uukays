# UKAABTABS® — Stage 6 Deployment Guide

## Before publishing
1. Review the public profile, contact address, images, and all personal details.
2. Confirm that every displayed project description and tool list accurately reflects the work.
3. Choose the final GitHub repository and public domain.
4. Extract the ZIP and preserve the complete folder structure.

## GitHub Pages (GitHub Actions)
1. Create a GitHub repository and push the **contents** of this folder to its `main` branch.
2. In repository Settings → Pages, set the build/deployment source to **GitHub Actions**.
3. The included `.github/workflows/pages.yml` deploys the repository root on pushes to `main`.
4. Wait for the workflow to complete, then open the URL shown in the `github-pages` environment.

For a project-site URL, check that relative asset paths work under the repository subpath. If you later use a custom domain, configure it in Settings → Pages and add the required DNS records at your domain provider.

## Generate sitemap after choosing the final URL
Run from the extracted project root:

```bash
python scripts/generate_sitemap.py https://your-real-domain.example
```

This creates `sitemap.xml` and updates `robots.txt` with the matching absolute sitemap URL. Do not publish the example URL; replace it with the actual canonical origin. The script validates the URL, checks the expected HTML pages, writes `sitemap.xml`, and adds the sitemap URL to `robots.txt`.

## Production verification
- Open every page, case study, and the interactive magazine on desktop and mobile.
- Check the browser console and network panel for errors and missing assets.
- Test mobile navigation, theme toggle, project filters, lightboxes, copy-link controls, and keyboard focus.
- Run Lighthouse on the deployed URL (Performance, Accessibility, Best Practices, SEO).
- Verify page titles/descriptions, canonical domain, social preview image, and sitemap in Search Console.
- Test the custom `404.html` by opening a deliberately invalid URL.
- Confirm HTTPS and check all external links before sharing the site.

## Important limits
This package adds deployment automation and a custom 404 page, but it cannot verify a GitHub account, repository permissions, DNS, a public domain, or live browser behavior. Lighthouse and assistive-technology testing must be run against the deployed site.

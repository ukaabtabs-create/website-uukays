# UKAABTABS® — Stage 6 Upgrade (Review Branch)

This branch contains the Stage 6 enhancement assets. It is pushed to GitHub on
`stage6-professional-upgrade`; it has **not** been merged into `main` and is
not live on the published website.

## Included
- `stage6-upgrade.css`: full-image portrait framing (`object-fit: contain`),
  image-card refinements, keyboard focus visibility, and reduced-motion support.
- `stage6-english.js`: conservative exact-string English replacements for
  Indonesian interface copy identified during the repository audit.

## Before release
1. Integrate the stylesheet and script into the relevant HTML pages.
2. Translate remaining Indonesian source copy directly in the HTML/JS; the
   runtime map is intentionally partial and does not translate every sentence.
3. Verify all pages at desktop and mobile widths.
4. Confirm the intended replacement portrait asset. The current profile image
   remains `assets/optimized/pt.webp`; no new portrait asset was included in
   this branch.
5. Run a full browser check before merging into `main`.

Arabic religious source text and personal factual details are intentionally
left unchanged. The portrait rule prevents cropping but may leave background
space around the image, preserving the complete photo.

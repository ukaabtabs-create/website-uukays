# UKAABTABS® — Stage 4 Changelog

## Experience and motion
- Added a shared, lightweight IntersectionObserver reveal system.
- Added subtle pointer-based hero movement on fine-pointer devices.
- Added reduced-motion support and graceful fallback when IntersectionObserver is unavailable.
- Added visible keyboard focus styling and improved navigation hover feedback.
- Kept content visible if JavaScript is disabled.

## Content and consistency
- Translated key secondary-page headings, descriptions, skip links, menu labels, and selected image descriptions into English.
- Recovered a small page-level CSS fragment that had been appended after the closing HTML tag in `hadist.html`, and moved it into the shared brand stylesheet.
- Added shared motion assets to all six portfolio pages.

## Test status
- Static local asset references and JavaScript syntax checked.
- ZIP integrity checked after packaging.
- Browser visual QA, keyboard walkthrough, and real-device testing remain before publishing.

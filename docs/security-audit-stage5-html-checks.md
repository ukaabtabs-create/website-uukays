# Security Audit Stage 5: HTML security regression checks

## Changes

- Expanded executable URL checks to cover `href`, `src`, `action`, `formaction`, and `xlink:href`.
- Rejects JavaScript and VBScript URL schemes, plus HTML data URLs, after removing ASCII whitespace/control characters from the scheme check.
- Flags meta-refresh elements for explicit security review.
- Added focused regression tests for these cases while retaining checks for inline event handlers, unsafe new-tab links, and externally hosted scripts.
- The existing scan continues to inspect all root-level HTML pages.

## Validation and limitations

- Added deterministic parser-level test cases for unsafe URL schemes and meta-refresh.
- Existing page-wide checks remain in place and run through the repository's Python unittest workflow.
- This is a static HTML guardrail, not a browser-based penetration test, CSP audit, dependency scan, or guarantee against every XSS vector.
- CI must run on the pull request; no passing result is assumed.

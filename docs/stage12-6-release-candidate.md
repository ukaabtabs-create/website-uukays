# Stage 12.6 — Final Release Candidate

Status: HOLD — verification pending. No merge or deployment authorized.

## Inspection snapshot
- Candidate before this report: `6a9feb23d582267e6b878903ebf821e60e640ff8`.
- Main at inspection: `446e5c404d1a4f699cd04915517062958de8f2b3`.
- Upgrade branch: 173 commits ahead, 0 behind main at inspection; recheck before merge.
- [Candidate CI](https://github.com/ukaabtabs-create/website-uukays/actions/runs/51485502548): in progress at inspection.
- [Filter fix CI](https://github.com/ukaabtabs-create/website-uukays/actions/runs/51485468505): in progress at inspection.
- This report creates a new candidate commit; verify its own CI too.

## Required gates
- [ ] Latest candidate passes Static site integrity, including browser smoke tests.
- [ ] Review branch diff and deployment artifact for unintended files.
- [ ] Manually accept desktop, tablet and mobile layouts, both themes and keyboard navigation.
- [ ] Check gallery, project filters, case studies, contact flow and image quality.
- [ ] Confirm public URL, hosting settings, canonical/social metadata and sitemap.
- [ ] Record rollback commit and obtain explicit owner approval.

## Release procedure
Follow RELEASE-CANDIDATE.md and docs/stage12-release-checklist.md. Do not merge to main or trigger Pages deployment without explicit approval. After an approved release, verify the live site and use a reviewed revert if needed.

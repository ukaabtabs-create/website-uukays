# UKAABTABS® — Personal Website & Creative Portfolio

Personal website of Ukasyah 'Abdurrohman, built as a home for personal stories, activities, selected creative work, photography, and learning notes.

## Project

A responsive, multi-page website with an editorial visual direction, monochrome surfaces, and a bright accent. The project is intentionally built with a lightweight static stack.

### Highlights

- Responsive navigation for desktop and mobile.
- Light/dark theme preference.
- Dedicated pages for profile, activities, selected work, photo gallery, and hadith notes.
- Five project case studies with overview, process, approach, and outcomes.
- Category filters for UI Design, Graphic Design, Photography, and Development.
- Keyboard skip link, visible focus states, Escape-to-close navigation, and lightbox focus handling.
- Lazy-loaded gallery imagery, asynchronous image decoding, and page-specific Open Graph / Twitter metadata.
- Reduced-motion support.

## Pages

| Page | Description |
| --- | --- |
| [Home](index.html) | Introduction and selected highlights |
| [Profile](profil.html) | Personal profile |
| [Activities](kegiatan.html) | Activity stories |
| [Selected work](karya.html) | Filterable creative showcase |
| [Photography](foto.html) | Photo gallery |
| [Hadith](hadist.html) | Selected reminders |
| [Porsche poster case study](case-study-porsche.html) | Automotive graphic design |
| [Fragrance poster case study](case-study-fragrance.html) | Product-promotion graphic design |
| [Dashboard case study](case-study-dashboard.html) | UI design exploration |
| [Outdoor photo story](case-study-outdoor-photography.html) | Photography curation and presentation |
| [Personal website case study](case-study-personal-website.html) | Front-end development |

## Technology

- HTML5
- CSS3
- Vanilla JavaScript
- Google Fonts

No framework or build step is required. Gallery images are lazy-loaded; source image compression and a CDN pipeline remain optional future performance improvements.

## Run locally

Open the repository folder in a terminal and run:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

You can also use the Live Server extension in Visual Studio Code.

## Project structure

- `*.html` — site pages and case studies
- `uukays.css`, `uukays-v2.css` — original visual system
- `stage5.css` — showcase, responsive finishing, and accessibility styles
- `uukays.js` — shared site interactions
- `stage5.js` — category filtering and empty states
- `stage5-a11y.js` — keyboard and accessibility enhancements
- Image files in the repository root — portfolio and gallery assets

## Content accuracy

Project descriptions are based on the work currently shown on the site. Specific software, client names, measured outcomes, and project dates are intentionally not claimed where they have not been provided.

## Contact

- Email: [ukaabtabs@gmail.com](mailto:ukaabtabs@gmail.com)
- Instagram: [@uukays](https://www.instagram.com/uukays)

---

© 2026 UKAABTABS® · Ukasyah 'Abdurrohman

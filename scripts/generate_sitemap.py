#!/usr/bin/env python3
"""Generate an XML sitemap and matching robots.txt for the public site."""

from __future__ import annotations

import argparse
from pathlib import Path
from urllib.parse import urlsplit
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
PAGES = (
    "index.html",
    "profil.html",
    "kegiatan.html",
    "karya.html",
    "foto.html",
    "hadist.html",
    "case-study-porsche.html",
    "case-study-fragrance.html",
    "case-study-dashboard.html",
    "case-study-outdoor-photography.html",
    "case-study-personal-website.html",
)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site_url", help="Canonical production origin or project URL")
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=ROOT,
        help="Directory where sitemap.xml and robots.txt are written (default: repository root)",
    )
    args = parser.parse_args()

    base = args.site_url.strip().rstrip("/")
    parsed = urlsplit(base)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc or parsed.query or parsed.fragment:
        parser.error("site_url must be an absolute http(s) URL without query or fragment")
    if parsed.hostname in {"example.com", "your-real-domain.example"}:
        parser.error("Replace the example hostname with the real production URL")

    missing = [page for page in PAGES if not (ROOT / page).is_file()]
    if missing:
        parser.error("Missing expected page(s): " + ", ".join(missing))

    output_dir = args.output_dir.resolve()
    output_dir.mkdir(parents=True, exist_ok=True)
    urls = "\n".join(
        f"  <url><loc>{escape(base + '/' + page)}</loc></url>" for page in PAGES
    )
    sitemap = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{urls}\n"
        "</urlset>\n"
    )
    (output_dir / "sitemap.xml").write_text(sitemap, encoding="utf-8")

    source_robots = ROOT / "robots.txt"
    output_robots = output_dir / "robots.txt"
    existing = (
        output_robots.read_text(encoding="utf-8")
        if output_robots.exists()
        else source_robots.read_text(encoding="utf-8")
        if source_robots.exists()
        else "User-agent: *\nAllow: /\n"
    )
    lines = [line for line in existing.splitlines() if not line.lower().startswith("sitemap:")]
    lines.append(f"Sitemap: {base}/sitemap.xml")
    output_robots.write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")
    print(f"Generated sitemap.xml with {len(PAGES)} pages in {output_dir}.")
    print(f"Updated robots.txt for {base}.")


if __name__ == "__main__":
    main()

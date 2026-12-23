#!/usr/bin/env python3
"""Validate local pages, links, image alternatives, and metadata for UKAABTABS."""
from __future__ import annotations

from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.refs: list[tuple[str, str]] = []
        self.ids: list[str] = []
        self.missing_alt = 0
        self.lang = ""
        self.title = ""
        self.description = ""
        self.inside_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if tag == "html":
            self.lang = (values.get("lang") or "").strip()
        if tag == "title":
            self.inside_title = True
        element_id = (values.get("id") or "").strip()
        if element_id:
            self.ids.append(element_id)
        if tag == "img" and "alt" not in values:
            self.missing_alt += 1
        for key in ("src", "href"):
            value = (values.get(key) or "").strip()
            if value:
                self.refs.append((tag, value))
        if tag == "meta" and (values.get("name") or "").lower() == "description":
            self.description = (values.get("content") or "").strip()

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self.inside_title = False

    def handle_data(self, data: str) -> None:
        if self.inside_title:
            self.title += data.strip()

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)


html_files = sorted(path for path in ROOT.rglob("*.html") if ".git" not in path.parts)
errors: list[str] = []
parsed_pages: dict[Path, PageParser] = {}

if not html_files:
    errors.append("No HTML pages found.")

for page in html_files:
    parser = PageParser()
    try:
        parser.feed(page.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError) as exc:
        errors.append(f"{page.relative_to(ROOT)}: could not read HTML ({exc})")
        continue
    parsed_pages[page] = parser
    relative = page.relative_to(ROOT)
    if parser.lang.lower() != "en":
        errors.append(f'{relative}: expected <html lang="en">.')
    if not parser.title.strip():
        errors.append(f"{relative}: missing or empty <title>.")
    if not parser.description:
        errors.append(f"{relative}: missing or empty meta description.")
    if parser.missing_alt:
        errors.append(f"{relative}: {parser.missing_alt} image(s) missing alt attributes.")
    for duplicate in (item for item, count in Counter(parser.ids).items() if count > 1):
        errors.append(f"{relative}: duplicate id attribute: {duplicate}")

for page, parser in parsed_pages.items():
    relative = page.relative_to(ROOT)
    for tag, ref in parser.refs:
        parsed = urlsplit(ref)
        if parsed.scheme or parsed.netloc or ref.startswith("data:"):
            continue
        target_path = unquote(parsed.path)
        target = (ROOT / target_path.lstrip("/")) if target_path.startswith("/") else ((page.parent / target_path) if target_path else page)
        if target.is_dir():
            target = target / "index.html"
        if not target.exists():
            errors.append(f"{relative}: broken local {tag} reference: {ref}")
            continue
        if parsed.fragment and target.suffix.lower() == ".html" and target in parsed_pages:
            fragment = unquote(parsed.fragment)
            if fragment and fragment not in parsed_pages[target].ids:
                errors.append(f"{relative}: missing fragment target in {target.relative_to(ROOT)}: #{fragment}")

if errors:
    print("\\n".join("ERROR: " + item for item in errors))
    raise SystemExit(1)

print(
    f"OK: checked {len(parsed_pages)} HTML pages; local links, fragments, "
    "image alt attributes, language, titles, descriptions, and duplicate IDs passed."
)

#!/usr/bin/env python3
"""Validate local pages, links, image alternatives, and metadata for UKAABTABS."""
from __future__ import annotations

from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit
from css_asset_audit import find_broken_css_assets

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
        self.og_image = ""
        self.canonical_count = 0
        self.main_count = 0
        self.skip_targets: list[str] = []
        self.inside_title = False
        self.preconnect_hosts: set[str] = set()
        self.preconnect_counts: Counter[str] = Counter()
        self.lazy_images_without_async_decode = 0
        self.hero_background = ""
        self.preloaded_images: set[str] = set()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if tag == "div" and "hero-bg" in (values.get("class") or "").split():
            match = re.search(r"url\(\s*['\"]?([^'\")]+)", values.get("style") or "", re.I)
            if match:
                self.hero_background = unquote(match.group(1).strip())
        if tag == "link" and "preload" in (values.get("rel") or "").lower().split() and (values.get("as") or "").lower() == "image":
            image_path = unquote(urlsplit((values.get("href") or "").strip()).path)
            if image_path:
                self.preloaded_images.add(image_path)
        if tag == "main":
            self.main_count += 1
        if tag == "a" and "skip-link" in (values.get("class") or "").split():
            self.skip_targets.append((values.get("href") or "").strip())
        if tag == "html":
            self.lang = (values.get("lang") or "").strip()
        if tag == "title":
            self.inside_title = True
        element_id = (values.get("id") or "").strip()
        if element_id:
            self.ids.append(element_id)
        if tag == "img" and "alt" not in values:
            self.missing_alt += 1
        if tag == "img" and (values.get("loading") or "").lower() == "lazy":
            if (values.get("decoding") or "").lower() != "async":
                self.lazy_images_without_async_decode += 1
        if tag == "link" and "preconnect" in (values.get("rel") or "").lower().split():
            host = urlsplit((values.get("href") or "").strip()).netloc.lower()
            if host:
                self.preconnect_hosts.add(host)
                self.preconnect_counts[host] += 1
        for key in ("src", "href"):
            value = (values.get(key) or "").strip()
            if value:
                self.refs.append((tag, value))
        if tag == "meta" and (values.get("name") or "").lower() == "description":
            self.description = (values.get("content") or "").strip()
        if tag == "meta" and (values.get("property") or "").lower() == "og:image":
            self.og_image = (values.get("content") or "").strip()
        if tag == "link" and "canonical" in (values.get("rel") or "").lower().split():
            self.canonical_count += 1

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

errors.extend(find_broken_css_assets(ROOT))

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
    if parser.main_count != 1:
        errors.append(f"{relative}: expected exactly one main landmark.")
    if not parser.skip_targets:
        errors.append(f"{relative}: missing skip-to-content link.")
    elif not any(target.startswith("#") and target[1:] in parser.ids for target in parser.skip_targets):
        errors.append(f"{relative}: skip-to-content link must target an existing page landmark.")
    if parser.lang.lower() != "en":
        errors.append(f'{relative}: expected <html lang="en">.')
    if not parser.title.strip():
        errors.append(f"{relative}: missing or empty <title>.")
    if not parser.description:
        errors.append(f"{relative}: missing or empty meta description.")
    if parser.hero_background and parser.hero_background not in parser.preloaded_images:
        errors.append(f"{relative}: hero background image must have a high-priority image preload: {parser.hero_background}.")
    if parser.missing_alt:
        errors.append(f"{relative}: {parser.missing_alt} image(s) missing alt attributes.")
    if parser.lazy_images_without_async_decode:
        errors.append(f"{relative}: {parser.lazy_images_without_async_decode} lazy image(s) missing decoding=\"async\".")
    uses_google_fonts = any("fonts.googleapis.com" in ref for tag, ref in parser.refs if tag == "link")
    if uses_google_fonts:
        for host in ("fonts.googleapis.com", "fonts.gstatic.com"):
            if host not in parser.preconnect_hosts:
                errors.append(f"{relative}: missing preconnect hint for {host}.")
            elif parser.preconnect_counts[host] > 1:
                errors.append(f"{relative}: duplicate preconnect hints for {host}.")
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
    print("\n".join("ERROR: " + item for item in errors))
    raise SystemExit(1)

IMAGE_WARNING_BYTES = 1_500 * 1024
large_images = sorted(
    (
        (asset.stat().st_size, asset.relative_to(ROOT))
        for asset in ROOT.rglob("*")
        if asset.is_file()
        and asset.suffix.lower() in {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"}
        and ".git" not in asset.parts
        and asset.stat().st_size > IMAGE_WARNING_BYTES
    ),
    reverse=True,
)

print(
    f"OK: checked {len(parsed_pages)} HTML pages; local links, fragments, "
    "image alt attributes, hero preloads, language, titles, descriptions, and duplicate IDs passed."
)
if large_images:
    print(f"WARNING: {len(large_images)} image asset(s) exceed 1.5 MiB:")
    for size, asset in large_images:
        print(f"  {asset}: {size / (1024 * 1024):.2f} MiB")
else:
    print("OK: no image assets exceed 1.5 MiB.")
seo_warnings: list[str] = []
for page, parser in parsed_pages.items():
    if page.name == "404.html":
        continue
    relative = page.relative_to(ROOT)
    if not parser.og_image:
        seo_warnings.append(f"{relative}: missing Open Graph image (og:image).")
    if parser.canonical_count == 0:
        seo_warnings.append(f"{relative}: canonical URL not configured; confirm the production URL first.")
    elif parser.canonical_count > 1:
        seo_warnings.append(f"{relative}: duplicate canonical URL tags.")

if seo_warnings:
    print(f"SEO preflight: {len(seo_warnings)} item(s) need review:")
    for warning in seo_warnings:
        print(f"  WARNING: {warning}")
else:
    print("OK: social preview images and canonical URL tags are configured.")

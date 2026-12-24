#!/usr/bin/env python3
"""Build and check the public Pages artifact without deploying it."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import shutil
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "_site"
EXTENSIONS = {".html", ".css", ".js", ".jpg", ".jpeg", ".png", ".webp", ".mp3"}
SPECIAL = {"robots.txt", "sitemap.xml"}
CSS_URL = re.compile(r"url\(\s*(['\"]?)(.*?)\1\s*\)", re.I)

class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in {"src", "href", "poster"} and value:
                self.urls.append(value)

def add_intrinsic_image_dimensions(page: Path, output_root: Path = OUT) -> int:
    """Add real local-image dimensions to built HTML to reserve layout space."""
    html = page.read_text(encoding="utf-8")
    added = 0
    image_tag = re.compile(r"<img\\b[^>]*>", re.I)
    attribute = re.compile(r"""\\b(src|width|height)\\s*=\\s*(["'])(.*?)\\2""", re.I)

    def update_tag(match):
        nonlocal added
        tag = match.group(0)
        attrs = {m.group(1).lower(): m.group(3) for m in attribute.finditer(tag)}
        src = attrs.get("src", "")
        if not src or src.startswith(("data:", "http:", "https:", "//")):
            return tag
        parsed = urlsplit(src)
        if parsed.scheme or parsed.netloc or not parsed.path:
            return tag
        decoded = unquote(parsed.path)
        target = (output_root / decoded.lstrip("/")) if decoded.startswith("/") else (page.parent / decoded)
        target = target.resolve()
        if not target.is_relative_to(output_root.resolve()) or not target.is_file():
            return tag
        if "width" in attrs and "height" in attrs:
            return tag
        try:
            with Image.open(target) as image:
                width, height = image.size
        except (OSError, ValueError):
            return tag
        additions = ""
        if "width" not in attrs:
            additions += f' width="{width}"'
        if "height" not in attrs:
            additions += f' height="{height}"'
        if additions:
            added += 1
            return tag[:-2] + additions + " />" if tag.endswith("/>") else tag[:-1] + additions + ">"
        return tag

    updated = image_tag.sub(update_tag, html)
    if updated != html:
        page.write_text(updated, encoding="utf-8")
    return added


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    sources = [p for p in ROOT.iterdir() if p.is_file() and
               (p.suffix.lower() in EXTENSIONS or p.name in SPECIAL)]
    optimized = ROOT / "assets" / "optimized"
    if optimized.exists():
        sources.extend(optimized.rglob("*.webp"))
    for source in sources:
        if source.is_symlink():
            raise SystemExit(f"Refusing symlink: {source}")
        target = OUT / source.relative_to(ROOT)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
    for required in ("index.html", "404.html"):
        if not (OUT / required).is_file():
            raise SystemExit(f"Missing required page: {required}")
    dimensioned = 0
    for page in sorted(OUT.rglob("*.html")):
        dimensioned += add_intrinsic_image_dimensions(page)
    print(f"Intrinsic image dimensions added: {dimensioned} images")

    errors = []
    for page in sorted(OUT.rglob("*")):
        if page.suffix.lower() == ".html":
            parser = References()
            parser.feed(page.read_text(encoding="utf-8"))
            urls = parser.urls
        elif page.suffix.lower() == ".css":
            urls = [m.group(2) for m in CSS_URL.finditer(page.read_text(encoding="utf-8"))]
        else:
            continue
        for url in urls:
            parsed = urlsplit(url.strip())
            if parsed.scheme or parsed.netloc or not parsed.path:
                continue
            path = unquote(parsed.path)
            target = (OUT / path.lstrip("/")) if path.startswith("/") else (page.parent / path)
            target = target.resolve()
            if target.is_dir():
                target = target / "index.html"
            if not target.is_relative_to(OUT.resolve()) or not target.is_file():
                errors.append(f"{page.relative_to(OUT)}: {url}")
    if errors:
        raise SystemExit("Missing or unsafe public references:\n" + "\n".join(errors))
    print(f"Public artifact verified: {len(sources)} files")

if __name__ == "__main__":
    main()

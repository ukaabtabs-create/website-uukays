#!/usr/bin/env python3
"""Build and check the public Pages artifact without deploying it."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "_site"
SITE_URL = "https://ukaabtabs-create.github.io/website-uukays"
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

    # Generate SEO files in the deploy artifact, not in the checked-out source tree.
    subprocess.run(
        [
            sys.executable,
            str(ROOT / "scripts" / "generate_sitemap.py"),
            SITE_URL,
            "--output-dir",
            str(OUT),
        ],
        check=True,
    )

    for required in ("index.html", "404.html", "robots.txt", "sitemap.xml"):
        if not (OUT / required).is_file():
            raise SystemExit(f"Missing required public artifact file: {required}")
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
    print(f"Public artifact verified: {len(sources) + 2} files")


if __name__ == "__main__":
    main()

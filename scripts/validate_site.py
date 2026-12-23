#!/usr/bin/env python3
"""Lightweight integrity checks for the static UKAABTABS website."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse, unquote
import re
ROOT = Path(__file__).resolve().parents[1]
PAGES = ["index.html", "profil.html", "kegiatan.html", "foto.html", "hadist.html", "karya.html"]
class AssetParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("src", "href"):
            value = attrs.get(key, "").strip()
            if value:
                self.refs.append(value)
errors = []
for page in PAGES:
    file = ROOT / page
    if not file.is_file():
        errors.append(f"Missing page: {page}")
        continue
    parser = AssetParser()
    parser.feed(file.read_text(encoding="utf-8"))
    for ref in parser.refs:
        parsed = urlparse(ref)
        if parsed.scheme or parsed.netloc or ref.startswith(("#", "data:")):
            continue
        target = unquote(parsed.path)
        if not target:
            continue
        if not (ROOT / target).is_file():
            errors.append(f"{page}: missing local asset/link: {target}")
# Catch references to the old, absent optimized-assets directory.
for page in PAGES:
    file = ROOT / page
    if file.is_file() and "assets/optimized/" in file.read_text(encoding="utf-8"):
        errors.append(f"{page}: stale assets/optimized path remains")
if errors:
    print("\n".join("ERROR: " + item for item in errors))
    raise SystemExit(1)
print(f"OK: checked {len(PAGES)} pages; all local href/src references exist.")

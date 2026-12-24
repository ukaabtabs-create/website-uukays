#!/usr/bin/env python3
"""Static security checks for the public portfolio."""
from html.parser import HTMLParser
from pathlib import Path
import unittest
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


class SecurityParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.issues = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in attrs:
            if key.lower().startswith("on"):
                self.issues.append(f"inline event handler: {tag} {key}")
        for key in ("href", "src", "action"):
            value = (attrs.get(key) or "").strip()
            if value.lower().startswith("javascript:"):
                self.issues.append(f"javascript URL: {tag} {key}")
        if tag == "a" and (attrs.get("target") or "").lower() == "_blank":
            rel = (attrs.get("rel") or "").lower().split()
            if "noopener" not in rel and "noreferrer" not in rel:
                self.issues.append("new tab link without opener protection")
        if tag == "script" and attrs.get("src"):
            src = urlsplit(attrs["src"])
            if src.scheme or src.netloc:
                self.issues.append("external script requires security review")


class SecurityTests(unittest.TestCase):
    def test_public_pages(self):
        for page in sorted(ROOT.glob("*.html")):
            with self.subTest(page=page.name):
                parser = SecurityParser()
                parser.feed(page.read_text(encoding="utf-8"))
                self.assertEqual([], parser.issues)


if __name__ == "__main__":
    unittest.main()

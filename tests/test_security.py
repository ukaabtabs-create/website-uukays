#!/usr/bin/env python3
"""Static security checks for the public portfolio."""
from html.parser import HTMLParser
from pathlib import Path
import unittest
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
URL_ATTRIBUTES = ("href", "src", "action", "formaction", "xlink:href")


class SecurityParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.issues = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in attrs:
            if key.lower().startswith("on"):
                self.issues.append(f"inline event handler: {tag} {key}")

        for key in URL_ATTRIBUTES:
            value = (attrs.get(key) or "").strip()
            # Ignore embedded ASCII whitespace/control characters when checking
            # schemes, preventing simple obfuscation of executable URL schemes.
            normalized = "".join(ch for ch in value if ord(ch) > 32).lower()
            scheme = urlsplit(normalized).scheme
            if scheme in ("javascript", "vbscript") or normalized.startswith("data:text/html"):
                self.issues.append(f"unsafe URL scheme: {tag} {key}")

        if tag == "a" and (attrs.get("target") or "").lower() == "_blank":
            rel = (attrs.get("rel") or "").lower().split()
            if "noopener" not in rel and "noreferrer" not in rel:
                self.issues.append("new tab link without opener protection")

        if tag == "script" and attrs.get("src"):
            src = urlsplit(attrs["src"])
            if src.scheme or src.netloc:
                self.issues.append("external script requires security review")

        if tag == "meta" and (attrs.get("http-equiv") or "").lower() == "refresh":
            self.issues.append("meta refresh requires security review")


class SecurityTests(unittest.TestCase):
    def test_rejects_executable_url_schemes(self):
        samples = (
            '<a href="javascript:alert(1)">x</a>',
            '<img src=" java\nscript:alert(1)">',
            '<form action="vbscript:msgbox(1)"></form>',
            '<button formaction="data:text/html,hello"></button>',
            '<svg><a xlink:href="javascript:alert(1)"></a></svg>',
        )
        for sample in samples:
            with self.subTest(sample=sample):
                parser = SecurityParser()
                parser.feed(sample)
                self.assertTrue(parser.issues)

    def test_rejects_meta_refresh(self):
        parser = SecurityParser()
        parser.feed('<meta http-equiv="refresh" content="0;url=https://example.com">')
        self.assertIn("meta refresh requires security review", parser.issues)

    def test_public_pages(self):
        for page in sorted(ROOT.glob("*.html")):
            with self.subTest(page=page.name):
                parser = SecurityParser()
                parser.feed(page.read_text(encoding="utf-8"))
                self.assertEqual([], parser.issues)


if __name__ == "__main__":
    unittest.main()

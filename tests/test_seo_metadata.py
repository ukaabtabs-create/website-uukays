#!/usr/bin/env python3
"""Check search and social metadata on public portfolio pages."""
from html.parser import HTMLParser
from pathlib import Path
import unittest
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
PAGES = ("index.html", "profil.html", "kegiatan.html", "karya.html",
         "foto.html", "hadist.html", "case-study-porsche.html",
         "case-study-fragrance.html", "case-study-dashboard.html",
         "case-study-outdoor-photography.html", "case-study-personal-website.html")


class HeadParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_head = False
        self.in_title = False
        self.title = ""
        self.meta = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "head":
            self.in_head = True
        if not self.in_head:
            return
        if tag == "title":
            self.in_title = True
        if tag == "meta":
            key = attrs.get("property") or attrs.get("name")
            if key:
                self.meta.setdefault(key.lower(), []).append(attrs.get("content", ""))

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag == "head":
            self.in_head = False

    def handle_data(self, data):
        if self.in_head and self.in_title:
            self.title += data


class MetadataTests(unittest.TestCase):
    def test_public_pages(self):
        titles = set()
        for page in PAGES:
            with self.subTest(page=page):
                parser = HeadParser()
                parser.feed((ROOT / page).read_text(encoding="utf-8"))
                self.assertTrue(parser.title.strip())
                self.assertNotIn(parser.title, titles)
                titles.add(parser.title)
                for key in ("description", "og:title", "og:description",
                            "og:image", "twitter:card", "twitter:title",
                            "twitter:description", "twitter:image"):
                    values = parser.meta.get(key, [])
                    self.assertEqual(len(values), 1, key)
                    self.assertTrue(values[0].strip(), key)
                for key in ("og:image", "twitter:image"):
                    url = urlsplit(parser.meta[key][0])
                    self.assertEqual(url.scheme, "https")
                    self.assertTrue(url.netloc)
                    prefix = "/ukaabtabs-create/website-uukays/main/"
                    if url.netloc == "raw.githubusercontent.com" and url.path.startswith(prefix):
                        asset = unquote(url.path[len(prefix):])
                        self.assertTrue((ROOT / asset).is_file(), asset)

    def test_not_found_is_not_indexable(self):
        parser = HeadParser()
        parser.feed((ROOT / "404.html").read_text(encoding="utf-8"))
        self.assertIn("noindex", ",".join(parser.meta.get("robots", [])).lower())


if __name__ == "__main__":
    unittest.main()

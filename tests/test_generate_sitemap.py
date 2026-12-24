#!/usr/bin/env python3
"""Regression tests for the sitemap generator."""
from __future__ import annotations

import contextlib
import io
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from xml.etree import ElementTree

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import generate_sitemap


class GenerateSitemapTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.root = Path(self.temp_dir.name)
        for page in generate_sitemap.PAGES:
            (self.root / page).write_text("<!doctype html>", encoding="utf-8")
        (self.root / "robots.txt").write_text(
            "User-agent: *\nDisallow: /private/\nSitemap: https://old.example/sitemap.xml\n",
            encoding="utf-8",
        )
        self.root_patch = patch.object(generate_sitemap, "ROOT", self.root)
        self.root_patch.start()

    def tearDown(self) -> None:
        self.root_patch.stop()
        self.temp_dir.cleanup()

    def run_generator(self, url: str) -> None:
        with patch.object(sys, "argv", ["generate_sitemap.py", url]):
            with contextlib.redirect_stdout(io.StringIO()):
                generate_sitemap.main()

    def test_generates_valid_sitemap_for_project_path(self) -> None:
        base = "https://ukaabtabs-create.github.io/website-uukays"
        self.run_generator(base)
        document = ElementTree.parse(self.root / "sitemap.xml")
        namespace = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locations = [node.text for node in document.findall(".//sm:loc", namespace)]
        self.assertEqual(len(generate_sitemap.PAGES), len(locations))
        self.assertEqual(f"{base}/index.html", locations[0])
        robots = (self.root / "robots.txt").read_text(encoding="utf-8")
        self.assertIn("Disallow: /private/", robots)
        self.assertEqual(1, robots.count("Sitemap:"))
        self.assertIn(f"Sitemap: {base}/sitemap.xml", robots)

    def test_repeated_generation_does_not_duplicate_sitemap_directive(self) -> None:
        self.run_generator("https://site.example")
        self.run_generator("https://site.example")
        robots = (self.root / "robots.txt").read_text(encoding="utf-8")
        self.assertEqual(1, robots.count("Sitemap:"))

    def test_rejects_example_hostname_without_writing_files(self) -> None:
        with self.assertRaises(SystemExit):
            self.run_generator("https://example.com")
        self.assertFalse((self.root / "sitemap.xml").exists())

    def test_rejects_query_and_fragment(self) -> None:
        for url in ("https://site.example/?preview=1", "https://site.example/#top"):
            with self.subTest(url=url), self.assertRaises(SystemExit):
                self.run_generator(url)
        self.assertFalse((self.root / "sitemap.xml").exists())

    def test_rejects_missing_expected_page(self) -> None:
        (self.root / generate_sitemap.PAGES[-1]).unlink()
        with self.assertRaises(SystemExit):
            self.run_generator("https://site.example")
        self.assertFalse((self.root / "sitemap.xml").exists())

    def test_writes_generated_files_to_build_output_directory(self) -> None:
        output = self.root / "_site"
        (output).mkdir()
        (output / "robots.txt").write_text("User-agent: *\\nAllow: /\\n", encoding="utf-8")
        base = "https://ukaabtabs-create.github.io/website-uukays"
        with patch.object(
            sys, "argv",
            ["generate_sitemap.py", base, "--output-dir", str(output)],
        ):
            with contextlib.redirect_stdout(io.StringIO()):
                generate_sitemap.main()
        self.assertTrue((output / "sitemap.xml").is_file())
        self.assertIn(
            f"Sitemap: {base}/sitemap.xml",
            (output / "robots.txt").read_text(encoding="utf-8"),
        )
        self.assertFalse((self.root / "sitemap.xml").exists())
        # The source robots.txt is intentionally left untouched.
        self.assertIn(
            "Sitemap: https://old.example/sitemap.xml",
            (self.root / "robots.txt").read_text(encoding="utf-8"),
        )


if __name__ == "__main__":
    unittest.main()

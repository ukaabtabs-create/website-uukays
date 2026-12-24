#!/usr/bin/env python3
"""Regression tests for intrinsic image dimensions in the public build."""
from pathlib import Path
import sys
import tempfile
import unittest

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from build_public_site import add_intrinsic_image_dimensions


class IntrinsicImageDimensionsTests(unittest.TestCase):
    def test_adds_real_dimensions_for_local_image(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "assets").mkdir()
            Image.new("RGB", (640, 480)).save(root / "assets" / "sample.png")
            page = root / "index.html"
            page.write_text('<img src="assets/sample.png" alt="sample">', encoding="utf-8")

            self.assertEqual(add_intrinsic_image_dimensions(page, root), 1)
            self.assertIn('width="640" height="480"', page.read_text(encoding="utf-8"))

    def test_preserves_existing_dimensions_and_external_images(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            page = root / "index.html"
            original = ('<img src="https://example.com/a.png" alt="remote">'
                        '<img src="missing.png" width="12" height="9" alt="fixed">')
            page.write_text(original, encoding="utf-8")

            self.assertEqual(add_intrinsic_image_dimensions(page, root), 0)
            self.assertEqual(page.read_text(encoding="utf-8"), original)

    def test_fills_only_missing_dimension(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            Image.new("RGB", (320, 200)).save(root / "sample.png")
            page = root / "index.html"
            page.write_text('<img src="sample.png" width="320" alt="sample">', encoding="utf-8")

            self.assertEqual(add_intrinsic_image_dimensions(page, root), 1)
            self.assertRegex(page.read_text(encoding="utf-8"), r'width="320"[^>]*height="200"')


if __name__ == "__main__":
    unittest.main()

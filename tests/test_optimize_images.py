from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from PIL import Image
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from optimize_images import MAX_EDGE, optimize_images


class OptimizeImagesTests(unittest.TestCase):
    def test_large_gallery_photos_are_in_the_optimization_pipeline(self) -> None:
        expected = {
            "IMG_20260304_220723 (1)(3).jpg",
            "uu1.jpeg", "uu2.jpg", "uu3.jpg", "uu4.jpg", "uu5.jpg", "uu6.jpg",
        }
        self.assertTrue(expected.issubset(set(__import__("optimize_images").SOURCE_IMAGES)))

    def test_converts_referenced_image_and_updates_html(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            source = root / "pt.png"
            Image.new("RGB", (2400, 1200), (30, 80, 120)).save(source)
            page = root / "profil.html"
            page.write_text('<img src="pt.png" alt="portrait">', encoding="utf-8")

            report = optimize_images(root)
            output = root / "assets" / "optimized" / "pt.webp"
            self.assertTrue(output.is_file())
            self.assertEqual(1, report["pt.png"]["references_updated"])
            self.assertIn("assets/optimized/pt.webp", page.read_text(encoding="utf-8"))
            self.assertTrue(source.is_file())
            with Image.open(output) as converted:
                self.assertEqual((MAX_EDGE, 960), converted.size)
                self.assertEqual("WEBP", converted.format)

    def test_preserves_transparency(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            Image.new("RGBA", (100, 80), (20, 40, 60, 90)).save(root / "pt.png")
            (root / "profil.html").write_text('<img src="pt.png">', encoding="utf-8")
            optimize_images(root)
            with Image.open(root / "assets/optimized/pt.webp") as converted:
                self.assertEqual("RGBA", converted.mode)
                self.assertLess(abs(converted.getpixel((0, 0))[3] - 90), 3)

    def test_skips_unreferenced_images(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            Image.new("RGB", (20, 20)).save(root / "pt.png")
            (root / "profil.html").write_text("<p>No image here</p>", encoding="utf-8")
            self.assertEqual({}, optimize_images(root))
            self.assertFalse((root / "assets" / "optimized" / "pt.webp").exists())

    def test_updates_every_html_reference(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            Image.new("RGB", (40, 30)).save(root / "pt.png")
            (root / "index.html").write_text('<img src="pt.png">', encoding="utf-8")
            (root / "profil.html").write_text('<img src="pt.png">', encoding="utf-8")
            report = optimize_images(root)
            self.assertEqual(2, report["pt.png"]["references_updated"])
            for name in ("index.html", "profil.html"):
                self.assertIn("assets/optimized/pt.webp", (root / name).read_text(encoding="utf-8"))

    def test_repeat_run_is_deterministic(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            Image.new("RGB", (64, 64), (80, 100, 120)).save(root / "pt.png")
            (root / "profil.html").write_text('<img src="pt.png">', encoding="utf-8")
            optimize_images(root)
            output = root / "assets" / "optimized" / "pt.webp"
            first = output.read_bytes()
            optimize_images(root)
            self.assertEqual(first, output.read_bytes())


if __name__ == "__main__":
    unittest.main()

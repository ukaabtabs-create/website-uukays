from __future__ import annotations

import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class GalleryLayoutTests(unittest.TestCase):
    def test_gallery_images_reserve_space_without_cropping_photos(self) -> None:
        css = (ROOT / "stage12-gallery.css").read_text(encoding="utf-8")
        match = re.search(
            r"\.foto-grid\s+\.foto-item\s+img\s*\{([^}]+)\}",
            css,
            re.S,
        )
        self.assertIsNotNone(match, "Gallery image rule must exist.")
        declarations = match.group(1)
        self.assertRegex(declarations, r"aspect-ratio\s*:\s*4\s*/\s*3\s*;")
        self.assertRegex(declarations, r"object-fit\s*:\s*contain\s*;")


if __name__ == "__main__":
    unittest.main()

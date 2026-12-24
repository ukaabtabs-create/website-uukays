from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from css_asset_audit import find_broken_css_assets


class CssAssetAuditTests(unittest.TestCase):
    def test_accepts_existing_local_assets(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "assets").mkdir()
            (root / "assets" / "photo.webp").write_bytes(b"image")
            (root / "site.css").write_text(
                'body { background-image: url("assets/photo.webp"); }',
                encoding="utf-8",
            )
            self.assertEqual([], find_broken_css_assets(root))

    def test_reports_missing_local_assets(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "site.css").write_text(
                'body { background: url("assets/missing.webp") center; }',
                encoding="utf-8",
            )
            errors = find_broken_css_assets(root)
            self.assertEqual(1, len(errors))
            self.assertIn("broken local CSS asset reference", errors[0])

    def test_ignores_remote_data_and_fragment_urls(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "site.css").write_text(
                'a { background: url(https://example.com/a.png); }'
                'b { background: url(data:image/png;base64,abc); }'
                'c { mask: url(#icon); }',
                encoding="utf-8",
            )
            self.assertEqual([], find_broken_css_assets(root))


if __name__ == "__main__":
    unittest.main()

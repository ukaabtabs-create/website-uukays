from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import audit_images


class ImageAuditTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)

    def tearDown(self) -> None:
        self.temp.cleanup()

    def test_accepts_small_images(self) -> None:
        (self.root / "small.webp").write_bytes(b"small image")
        errors, warnings, duplicates, duplicate_bytes = audit_images.inspect_images(self.root)
        self.assertEqual([], errors)
        self.assertEqual([], warnings)
        self.assertEqual([], duplicates)
        self.assertEqual(0, duplicate_bytes)

    def test_rejects_new_oversized_image(self) -> None:
        (self.root / "new-photo.jpg").write_bytes(b"x" * (audit_images.IMAGE_BUDGET_BYTES + 1))
        errors, _, _, _ = audit_images.inspect_images(self.root)
        self.assertTrue(any("new image" in item for item in errors))

    def test_reports_identical_files_and_redundant_bytes(self) -> None:
        payload = b"same photo bytes"
        (self.root / "first.jpg").write_bytes(payload)
        (self.root / "copy.jpg").write_bytes(payload)
        _, _, duplicates, duplicate_bytes = audit_images.inspect_images(self.root)
        self.assertEqual([("copy.jpg", "first.jpg")], duplicates)
        self.assertEqual(len(payload), duplicate_bytes)

    def test_allows_grandfathered_asset_without_growth(self) -> None:
        filename = "legacy.jpg"
        size = audit_images.IMAGE_BUDGET_BYTES + 100
        (self.root / filename).write_bytes(b"x" * size)
        with patch.dict(audit_images.OVERSIZED_BASELINE, {filename: size}):
            errors, warnings, _, _ = audit_images.inspect_images(self.root)
        self.assertEqual([], errors)
        self.assertTrue(any("legacy oversized" in item for item in warnings))

    def test_rejects_growth_of_grandfathered_asset(self) -> None:
        filename = "legacy.jpg"
        baseline_size = audit_images.IMAGE_BUDGET_BYTES + 100
        (self.root / filename).write_bytes(b"x" * (baseline_size + 1))
        with patch.dict(audit_images.OVERSIZED_BASELINE, {filename: baseline_size}):
            errors, _, _, _ = audit_images.inspect_images(self.root)
        self.assertTrue(any("grew from" in item for item in errors))


if __name__ == "__main__":
    unittest.main()

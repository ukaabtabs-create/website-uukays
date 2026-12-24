#!/usr/bin/env python3
"""Guard image payload sizes and report byte-identical duplicate assets."""
from __future__ import annotations

import hashlib
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IMAGE_SUFFIXES = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"}
IMAGE_BUDGET_BYTES = 1_500 * 1024

# Existing oversized files are grandfathered in so this audit can prevent
# regressions without blocking the current site. Reduce this list as assets
# are genuinely optimized.
OVERSIZED_BASELINE = {
    # Existing gallery photo, capped at its current size pending optimization.
    "foto_asli_dari_video.png": 1_789_156,
    "IMG_20260304_220723 (1).jpg": 3_679_899,
    "IMG_20260517_132108.jpg": 4_344_851,
    "IMG_20260607_062507.jpg": 5_955_237,
    "IMG_20260607_065203.jpg": 2_910_310,
    "IMG_20260607_065704.jpg": 4_172_437,
    "IMG_20260618_124347.jpg": 3_015_343,
    "IMG_20260806_195225.jpg": 5_286_250,
    "foto_futsal_14.jpg": 2_681_772,
    "foto_sertifikat_tahfidz.jpg": 3_496_914,
    "foto_sholat_bersama.jpg": 3_912_313,
    "pt.png": 2_640_086,
    "uu prof.png": 1_987_956,
    "uu7.jpg": 3_496_914,
    "voli_ukasyah.jpg": 3_255_360,
}


def inspect_images(root: Path = ROOT) -> tuple[list[str], list[str], list[tuple[str, ...]], int]:
    errors: list[str] = []
    warnings: list[str] = []
    hashes: dict[str, list[str]] = defaultdict(list)
    image_files = sorted(
        path for path in root.rglob("*")
        if path.is_file() and path.suffix.lower() in IMAGE_SUFFIXES
        and not any(part in {".git", "_site"} for part in path.relative_to(root).parts)
    )

    for asset in image_files:
        relative = asset.relative_to(root).as_posix()
        size = asset.stat().st_size
        digest = hashlib.sha256(asset.read_bytes()).hexdigest()
        hashes[digest].append(relative)
        if size > IMAGE_BUDGET_BYTES:
            baseline_size = OVERSIZED_BASELINE.get(relative)
            if baseline_size is None:
                errors.append(
                    f"{relative}: new image is {size / 1048576:.2f} MiB; "
                    f"budget is {IMAGE_BUDGET_BYTES / 1048576:.2f} MiB."
                )
            elif size > baseline_size:
                errors.append(
                    f"{relative}: grew from {baseline_size} to {size} bytes; "
                    "optimize it before increasing the image budget."
                )
            else:
                warnings.append(
                    f"{relative}: legacy oversized asset ({size / 1048576:.2f} MiB)."
                )

    duplicates = [tuple(paths) for paths in hashes.values() if len(paths) > 1]
    duplicate_bytes = sum(
        sum((root / path).stat().st_size for path in paths[1:])
        for paths in duplicates
    )
    return errors, warnings, duplicates, duplicate_bytes


def main() -> int:
    errors, warnings, duplicates, duplicate_bytes = inspect_images()
    print(f"Image audit: inspected {sum(1 for p in ROOT.rglob('*') if p.is_file() and p.suffix.lower() in IMAGE_SUFFIXES and not any(part in {'.git', '_site'} for part in p.relative_to(ROOT).parts))} image assets.")
    for warning in warnings:
        print(f"WARNING: {warning}")
    if duplicates:
        print(f"Duplicate audit: {len(duplicates)} byte-identical group(s); potential redundant storage {duplicate_bytes / 1048576:.2f} MiB.")
        for group in duplicates:
            print("  " + " = ".join(group))
    else:
        print("OK: no byte-identical duplicate images.")
    if errors:
        for error in errors:
            print(f"ERROR: {error}")
        return 1
    print("OK: no new oversized images or image-budget regressions.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

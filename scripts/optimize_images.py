#!/usr/bin/env python3
"""Create optimized WebP derivatives for the site's largest referenced photos."""
from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
MAX_EDGE = 1920
WEBP_QUALITY = 84

# Only referenced, oversized source photos are converted. Originals stay intact.
SOURCE_IMAGES = (
    "pt.png",
    "IMG_20260517_132108.jpg",
    "IMG_20260607_065704.jpg",
    "IMG_20260618_124347.jpg",
    "IMG_20260806_195225.jpg",
    "foto_futsal_14.jpg",
    "foto_sholat_bersama.jpg",
    "uu7.jpg",
    "voli_ukasyah.jpg",
    # Additional gallery photos: generate WebP derivatives during the Pages build.
    "IMG_20260304_220723 (1)(3).jpg",
    "uu1.jpeg",
    "uu2.jpg",
    "uu3.jpg",
    "uu4.jpg",
    "uu5.jpg",
    "uu6.jpg",
)


def _webp_path(root: Path, source_name: str) -> Path:
    return root / "assets" / "optimized" / f"{Path(source_name).stem}.webp"


def optimize_images(root: Path = ROOT) -> dict[str, dict[str, int | str]]:
    """Convert referenced source images and update local HTML src references."""
    html_files = sorted(root.glob("*.html"))
    page_text = {path: path.read_text(encoding="utf-8") for path in html_files}
    report: dict[str, dict[str, int | str]] = {}

    for source_name in SOURCE_IMAGES:
        source = root / source_name
        if not source.is_file():
            continue
        reference_count = sum(text.count(source_name) for text in page_text.values())
        if reference_count == 0:
            continue

        destination = _webp_path(root, source_name)
        destination.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(source) as opened:
            image = ImageOps.exif_transpose(opened)
            image.thumbnail((MAX_EDGE, MAX_EDGE), Image.Resampling.LANCZOS)
            has_alpha = "A" in image.getbands() or "transparency" in image.info
            converted = image.convert("RGBA" if has_alpha else "RGB")
            save_options = {
                "format": "WEBP",
                "quality": WEBP_QUALITY,
                "method": 6,
            }
            icc_profile = image.info.get("icc_profile")
            if icc_profile:
                save_options["icc_profile"] = icc_profile
            if has_alpha:
                save_options["alpha_quality"] = 100
            converted.save(destination, **save_options)
            width, height = converted.size
            converted.close()

        optimized_reference = f"assets/optimized/{destination.name}"
        for html_path, content in page_text.items():
            page_text[html_path] = content.replace(source_name, optimized_reference)

        report[source_name] = {
            "output": optimized_reference,
            "source_bytes": source.stat().st_size,
            "optimized_bytes": destination.stat().st_size,
            "width": width,
            "height": height,
            "references_updated": reference_count,
        }

    for html_path, content in page_text.items():
        if content != html_path.read_text(encoding="utf-8"):
            html_path.write_text(content, encoding="utf-8")

    return report


def main() -> int:
    report = optimize_images()
    if not report:
        print("No referenced source images required conversion.")
        return 0
    total_source = sum(int(item["source_bytes"]) for item in report.values())
    total_optimized = sum(int(item["optimized_bytes"]) for item in report.values())
    print("WebP optimization report:")
    for source, item in report.items():
        saved = int(item["source_bytes"]) - int(item["optimized_bytes"])
        ratio = (saved / int(item["source_bytes"]) * 100) if item["source_bytes"] else 0
        print(
            f"  {source} -> {item['output']}: "
            f"{item['source_bytes']:,} -> {item['optimized_bytes']:,} bytes "
            f"({ratio:.1f}% smaller), {item['width']}x{item['height']}, "
            f"{item['references_updated']} references"
        )
    print(
        f"TOTAL: {total_source:,} -> {total_optimized:,} bytes "
        f"({(total_source-total_optimized)/total_source*100:.1f}% smaller)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

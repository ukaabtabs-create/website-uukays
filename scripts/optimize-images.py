"""Generate review-only WebP copies. Requires Pillow (optional).
Usage: python scripts/optimize-images.py --output-dir image-preview path/to/photo.jpg
Originals are never overwritten. Review quality and update HTML manually.
"""
import argparse
from pathlib import Path
from PIL import Image, ImageOps


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("images", nargs="+", type=Path)
    parser.add_argument("--output-dir", required=True, type=Path)
    parser.add_argument("--max-width", type=int, default=1600)
    parser.add_argument("--quality", type=int, default=82)
    args = parser.parse_args()
    if args.max_width < 1 or not 1 <= args.quality <= 100:
        parser.error("max-width must be positive and quality must be 1–100")
    args.output_dir.mkdir(parents=True, exist_ok=True)
    for source in args.images:
        target = args.output_dir / (source.stem + ".webp")
        if target.exists() or target.resolve() == source.resolve():
            raise FileExistsError(f"Refusing to overwrite: {target}")
        with Image.open(source) as original:
            if getattr(original, "n_frames", 1) != 1:
                raise ValueError(f"Animated image not supported: {source}")
            image = ImageOps.exif_transpose(original)
            image = image.convert("RGBA" if "A" in image.getbands() or "transparency" in image.info else "RGB")
            if image.width > args.max_width:
                height = max(1, round(image.height * args.max_width / image.width))
                image = image.resize((args.max_width, height), Image.Resampling.LANCZOS)
            # Exclusive creation protects existing files, including in concurrent runs.
            with target.open("xb") as output:
                image.save(output, "WEBP", quality=args.quality, method=6)
        print(f"{source}: {source.stat().st_size} bytes -> {target}: {target.stat().st_size} bytes")


if __name__ == "__main__":
    main()

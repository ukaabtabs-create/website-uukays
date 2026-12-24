"""Validate local url() assets referenced by stylesheets."""
from __future__ import annotations

import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

URL_PATTERN = re.compile(r"url\(\s*(['\"]?)(.*?)\1\s*\)", re.IGNORECASE)


def find_broken_css_assets(root: Path) -> list[str]:
    errors: list[str] = []
    for stylesheet in sorted(root.rglob("*.css")):
        if ".git" in stylesheet.parts:
            continue
        try:
            content = stylesheet.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as exc:
            errors.append(f"{stylesheet.relative_to(root)}: could not read stylesheet ({exc})")
            continue
        for match in URL_PATTERN.finditer(content):
            raw_url = match.group(2).strip()
            parsed = urlsplit(raw_url)
            if not parsed.path or parsed.scheme or parsed.netloc or raw_url.startswith("#"):
                continue
            target_path = unquote(parsed.path)
            target = root / target_path.lstrip("/") if target_path.startswith("/") else stylesheet.parent / target_path
            if not target.exists():
                errors.append(
                    f"{stylesheet.relative_to(root)}: broken local CSS asset reference: {raw_url}"
                )
    return errors

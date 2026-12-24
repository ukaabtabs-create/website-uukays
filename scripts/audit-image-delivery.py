"""Read-only static image delivery audit for root HTML pages.
Run: python scripts/audit-image-delivery.py
Findings are review hints, not browser performance measurements.
"""
from html.parser import HTMLParser
from pathlib import Path
import sys
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


class ImageAudit(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.page = page
        self.findings = []
        self.count = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "img":
            self.count += 1
            src = a.get("src", "")
            if not src:  # May be populated by a lightbox at runtime.
                return
            notes = []
            url = urlsplit(src)
            if not url.scheme and not url.netloc and url.path:
                local = unquote(url.path)
                target = ROOT / local.lstrip("/") if local.startswith("/") else self.page.parent / local
                if not target.is_file():
                    notes.append("local image not found")
            if "alt" not in a:
                notes.append("missing alt attribute")
            if a.get("loading", "").lower() == "lazy" and a.get("fetchpriority", "").lower() == "high":
                notes.append("lazy loading conflicts with high fetch priority")
            if a.get("decoding", "").lower() not in ("async", "sync", "auto"):
                notes.append("review decoding attribute")
            if not a.get("width") or not a.get("height"):
                notes.append("review intrinsic dimensions or CSS aspect ratio")
            if notes:
                self.findings.append(f"{self.getpos()[0]}: {src}: " + "; ".join(notes))
        elif tag == "link" and a.get("rel", "").lower() == "preload" and a.get("as", "").lower() == "image":
            if a.get("fetchpriority", "").lower() == "low":
                self.findings.append(f"{self.getpos()[0]}: image preload has low priority")


def main():
    pages = sorted(ROOT.glob("*.html"))
    if not pages:
        print("No root HTML pages found", file=sys.stderr)
        return 1
    for page in pages:
        audit = ImageAudit(page)
        audit.feed(page.read_text(encoding="utf-8"))
        print(f"{page.name}: {audit.count} image elements")
        for finding in audit.findings:
            print("  " + finding)
    print("Review hints only; verify above-the-fold images and layout in a browser.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

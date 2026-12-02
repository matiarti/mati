#!/usr/bin/env python3
"""Align sitemap, canonical, og:url, and internal hrefs with extensionless URLs."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = "https://matheusmartins.com"


def to_clean_href(href: str):
    if not href.endswith(".html"):
        return None
    if href.startswith(("http://", "https://", "mailto:", "#")):
        return None
    if href.startswith("vendor/") or "embed" in href:
        return None
    h = href[3:] if href.startswith("../") else href
    if h == "about.html":
        return "/about"
    if h == "index.html":
        return "/"
    if h.startswith("case-studies/"):
        return "/" + h[:-5]
    if "/" not in h:
        return "/case-studies/" + h[:-5]
    return None


def rewrite_file(path: Path) -> bool:
    text = path.read_text(encoding="utf-8")
    orig = text

    text = re.sub(
        rf"{re.escape(DOMAIN)}(/[^\"<\s]*?)\.html",
        rf"{DOMAIN}\1",
        text,
    )

    def repl(m):
        href = m.group(1)
        clean = to_clean_href(href)
        if clean is None:
            return m.group(0)
        return f'href="{clean}"'

    text = re.sub(r'href="([^"]+)"', repl, text)
    if text != orig:
        path.write_text(text, encoding="utf-8")
        return True
    return False


def main():
    smap_path = ROOT / "sitemap.xml"
    smap = smap_path.read_text(encoding="utf-8")
    smap_new = re.sub(
        rf"({re.escape(DOMAIN)}/[^<\s]+)\.html",
        r"\1",
        smap,
    )
    smap_path.write_text(smap_new, encoding="utf-8")

    paths = list(ROOT.glob("*.html")) + list((ROOT / "case-studies").glob("*.html"))
    n = sum(1 for p in paths if rewrite_file(p))
    print(f"updated {n} html files; sitemap.xml")


if __name__ == "__main__":
    main()
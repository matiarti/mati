#!/usr/bin/env python3
"""Add data-i18n keys to case study HTML using English source locale."""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
CASE_DIR = ROOT / "case-studies"
SOURCE_DIR = ROOT / "i18n" / "source" / "case-studies"


def strip_tags(s: str) -> str:
    return re.sub(r"<[^>]+>", "", s).strip()


def normalize(s: str) -> str:
    return re.sub(r"\s+", " ", strip_tags(s)).strip()


def add_attr(opening: str, key: str) -> str:
    if 'data-i18n="' in opening:
        return opening
    if opening.endswith(">"):
        return opening[:-1] + f' data-i18n="{key}">'
    return opening


def annotate(path: pathlib.Path) -> None:
    page = path.stem
    src_path = SOURCE_DIR / f"{page}.json"
    if not src_path.exists():
        print("skip", page)
        return

    data = json.loads(src_path.read_text(encoding="utf-8"))
    keys = {k: v for k, v in data.items() if k != "meta"}
    rev = {normalize(v): k for k, v in keys.items()}

    text = path.read_text(encoding="utf-8")

    text = text.replace(
        '<body class="antialiased">',
        f'<body class="antialiased" data-i18n-page="case-studies/{page}">',
        1,
    )

    if "../i18n/i18n.js" not in text:
        text = text.replace(
            '<script src="../script.js"></script>',
            '<script src="../i18n/i18n.js" data-base="../i18n"></script>\n'
            '<script src="../script.js"></script>',
        )

    text = text.replace(
        '<p class="cs-subtitle" data-letters>',
        '<p class="cs-subtitle" data-letters data-i18n="content.subtitle">',
        1,
    )

    text = text.replace(
        '<p class="cs-label">Key decisions</p>',
        '<p class="cs-label" data-i18n="meta.keyDecisions">Key decisions</p>',
    )

    for label, lk in (
        ("Role", "role"),
        ("Timeline", "timeline"),
        ("Team", "team"),
        ("Market", "market"),
        ("Scope", "scope"),
        ("Problem", "problem"),
        ("Options", "options"),
        ("Call", "call"),
        ("Tradeoff", "tradeoff"),
    ):
        text = text.replace(
            f"<dt>{label}</dt>",
            f'<dt data-i18n="meta.labels.{lk}">{label}</dt>',
        )

    def tag(m):
        opening, inner, closing = m.group(1), m.group(2), m.group(3)
        if "data-i18n=" in opening:
            return m.group(0)
        key = rev.get(normalize(inner))
        if not key:
            return m.group(0)
        return add_attr(opening, key) + inner + closing

    for pattern in (
        r"(<dd>)(.*?)(</dd>)",
        r'(<p class="cs-caption">)(.*?)(</p>)',
        r'(<h2 class="decision-title">)(.*?)(</h2>)',
    ):
        text = re.sub(pattern, tag, text, flags=re.S)

    def desc_block(m):
        block = m.group(0)
        if "data-i18n=" in block:
            return block
        ps = []
        for p in re.finditer(r"<p>(.*?)</p>", block, re.S):
            inner = p.group(1)
            key = rev.get(normalize(inner), "")
            if key:
                ps.append(f'    <p data-i18n="{key}">{inner}</p>')
            else:
                ps.append(f"    <p>{inner}</p>")
        return '<div class="cs-description">\n' + "\n".join(ps) + "\n  </div>"

    text = re.sub(
        r'<div class="cs-description">.*?</div>',
        desc_block,
        text,
        flags=re.S,
    )

    path.write_text(text, encoding="utf-8")
    print("annotated", page)


def main():
    for html in sorted(CASE_DIR.glob("*.html")):
        annotate(html)


if __name__ == "__main__":
    main()
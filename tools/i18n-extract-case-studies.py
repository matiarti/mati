#!/usr/bin/env python3
"""Extract English strings from case study HTML into i18n/source/case-studies/."""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
CASE_DIR = ROOT / "case-studies"
OUT_DIR = ROOT / "i18n" / "source" / "case-studies"


def strip_tags(s: str) -> str:
    return re.sub(r"<[^>]+>", "", s).strip()


def extract(path: pathlib.Path) -> dict:
    text = path.read_text(encoding="utf-8")
    keys: dict[str, str] = {}

    m = re.search(r'class="cs-subtitle"[^>]*>([^<]+)', text)
    if m:
        keys["content.subtitle"] = m.group(1).strip()

    for block in re.finditer(r'<dl class="cs-meta">(.*?)</dl>', text, re.S):
        for pair in re.finditer(r"<div><dt>([^<]*)</dt><dd>(.*?)</dd></div>", block.group(1), re.S):
            dt = pair.group(1).strip().lower()
            keys[f"content.meta.{dt}"] = strip_tags(pair.group(2))

    d = 0
    for block in re.finditer(r'<div class="cs-description">(.*?)</div>', text, re.S):
        for p in re.finditer(r"<p>(.*?)</p>", block.group(1), re.S):
            keys[f"content.desc.{d}"] = strip_tags(p.group(1))
            d += 1

    cap = 1
    for p in re.finditer(r'class="cs-caption">([^<]+)</p>', text):
        keys[f"content.caption.{cap}"] = p.group(1).strip()
        cap += 1

    t = 3
    for h in re.finditer(r'class="decision-title">([^<]+)</h2>', text):
        keys[f"content.decision.title.{t}"] = h.group(1).strip()
        t += 5

    counters = {"problem": 4, "options": 5, "call": 6, "tradeoff": 7}
    for art in re.finditer(r'<article class="decision[^"]*">(.*?)</article>', text, re.S):
        for row in re.finditer(r"<div><dt>([^<]*)</dt><dd>(.*?)</dd></div>", art.group(1), re.S):
            label = row.group(1).strip().lower()
            if label not in counters:
                continue
            keys[f"content.decision.{label}.{counters[label]}"] = strip_tags(row.group(2))
            counters[label] += 4

    title = re.search(r"<title>([^<]+)</title>", text)
    out = {"meta": {"title": title.group(1).strip() if title else ""}}
    out.update(keys)
    return out


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for path in sorted(CASE_DIR.glob("*.html")):
        data = extract(path)
        (OUT_DIR / f"{path.stem}.json").write_text(
            json.dumps(data, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(path.stem, len(data) - 1, "strings")


if __name__ == "__main__":
    main()
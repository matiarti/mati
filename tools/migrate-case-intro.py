#!/usr/bin/env python3
"""One-off: align case study hero intros with GoTherapy pattern."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CASE_DIR = ROOT / "case-studies"
I18N_SRC = ROOT / "i18n" / "source" / "case-studies"
I18N_PT = ROOT / "i18n" / "locales" / "pt" / "case-studies"

BADGE_DEFAULTS: dict[str, list[str]] = {
    "gotherapy": ["Brand", "Product", "Design system"],
    "forkeen": ["Business", "Sales", "Design leadership"],
    "certta": ["Audit", "Visual redesign", "Design system"],
    "pixelroads": ["Audit", "Design system", "Redesign"],
    "finbold": ["Brand", "Website", "Web app"],
    "vrib": ["Brand", "UX/UI", "Conversion"],
    "console": ["Brand", "Website", "Portal"],
    "combine": ["Website", "Templates", "Code"],
    "origin": ["Product", "Onboarding", "Research"],
    "zigloo": ["Brand", "Mobile app", "Family finance"],
}

# slug -> (col3 label key suffix, col3 content key, col4 label, col4 content key)
STAT_COLS: dict[str, tuple[str, str, str, str]] = {
    "gotherapy": ("result", "content.meta.result", "market", "content.meta.market"),
    "forkeen": ("result", "content.meta.result", "team", "content.meta.team"),
    "certta": ("output", "content.meta.deliverable", "team", "content.meta.team"),
    "pixelroads": ("output", "content.meta.output", "team", "content.meta.team"),
    "finbold": ("output", "content.meta.scope", "team", "content.meta.team"),
    "vrib": ("result", "content.meta.result", "team", "content.meta.team"),
    "console": ("output", "content.meta.scope", "team", "content.meta.team"),
    "combine": ("output", "content.meta.scope", "team", "content.meta.team"),
    "origin": ("output", "content.meta.company", "team", "content.meta.team"),
    "zigloo": ("output", "content.meta.scope", "team", "content.meta.team"),
}

SITE_URLS: dict[str, str | None] = {
    "gotherapy": "https://gotherapy.lt/",
    "forkeen": "https://forkeen.com/",
    "certta": "https://www.certta.ai/",
    "pixelroads": "https://pixelroads.vercel.app/",
    "finbold": "https://finbold.com/",
    "vrib": "https://vrib.bb/",
    "origin": "https://useorigin.com/",
    "combine": "https://combinegr.com/",
    "console": None,
    "zigloo": None,
}

STAT_SHORT: dict[str, dict[str, str]] = {
    "certta": {
        "content.meta.team": "3 squads · 4–6 each",
        "content.meta.deliverable": "Audit · redesign · DS",
    },
    "forkeen": {
        "content.meta.result": "~$124k year-one revenue",
        "content.meta.team": "3 designers · 3 devs",
    },
    "pixelroads": {
        "content.meta.output": "Figma + coded build",
        "content.meta.team": "PM · tech · design",
    },
    "finbold": {"content.meta.team": "Lean cross-func team", "content.meta.scope": "Brand · site · app"},
    "vrib": {
        "content.meta.result": "+75% bookings",
        "content.meta.team": "Forkeen squad",
    },
    "console": {
        "content.meta.scope": "Brand · portal · AI",
        "content.meta.team": "CEO · CTO · 2 devs",
    },
    "combine": {
        "content.meta.scope": "Site · templates · code",
        "content.meta.team": "Luis + team of 3",
    },
    "origin": {
        "content.meta.company": "US fintech startup",
        "content.meta.team": "3 devs · 2 design",
    },
    "zigloo": {
        "content.meta.scope": "Brand · iOS app",
        "content.meta.team": "Solo · investor review",
    },
}

EXTRA_META: dict[str, dict[str, str]] = {
    "combine": {"content.meta.timeline": "2024 – 2025"},
    "origin": {"content.meta.timeline": "2022 – 2023"},
    "vrib": {"content.meta.result": "+75% bookings"},
}

PT_BADGES: dict[str, list[str]] = {
    "gotherapy": ["Marca", "Produto", "Design system"],
    "forkeen": ["Negócio", "Vendas", "Liderança de design"],
    "certta": ["Auditoria", "Redesign visual", "Design system"],
    "pixelroads": ["Auditoria", "Design system", "Redesign"],
    "finbold": ["Marca", "Site", "Web app"],
    "vrib": ["Marca", "UX/UI", "Conversão"],
    "console": ["Marca", "Site", "Portal"],
    "combine": ["Site", "Templates", "Código"],
    "origin": ["Produto", "Onboarding", "Pesquisa"],
    "zigloo": ["Marca", "App mobile", "Finanças em família"],
}


def badges_html(count: int = 3) -> str:
    items = []
    for i in range(count):
        if i < 3:
            items.append(
                f'      <li class="cs-scope-badges__item"><span data-i18n="content.meta.badge.{i}">Badge</span></li>'
            )
    return (
        '    <ul class="cs-scope-badges" aria-label="Scope">\n'
        + "\n".join(items)
        + "\n    </ul>\n"
    )


def facts_html(slug: str) -> str:
    c3_label, c3_key, c4_label, c4_key = STAT_COLS[slug]
    return f"""  <div class="cs-meta-panel cs-meta-panel--facts">
    <dl class="cs-meta cs-meta--facts">
      <div class="cs-meta__cell">
        <dt data-i18n="meta.labels.role">Role</dt>
        <dd data-i18n="content.meta.role">Role</dd>
      </div>
      <div class="cs-meta__cell">
        <dt data-i18n="meta.labels.timeline">Timeline</dt>
        <dd data-i18n="content.meta.timeline">Timeline</dd>
      </div>
      <div class="cs-meta__cell">
        <dt data-i18n="meta.labels.{c3_label}">{c3_label.title()}</dt>
        <dd data-i18n="{c3_key}">Fact</dd>
      </div>
      <div class="cs-meta__cell">
        <dt data-i18n="meta.labels.{c4_label}">{c4_label.title()}</dt>
        <dd data-i18n="{c4_key}">Fact</dd>
      </div>
    </dl>
  </div>
"""


def cta_html(url: str) -> str:
    return f"""  <div class="cs-intro-cta">
    <a class="cs-site-link cs-site-link--prominent" href="{url}" target="_blank" rel="noopener noreferrer">
      <span data-i18n="meta.visitWebsite">Visit website</span>
      <svg class="cs-site-link__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
    </a>
  </div>
"""


def patch_html(slug: str) -> None:
    path = CASE_DIR / f"{slug}.html"
    text = path.read_text(encoding="utf-8")
    badge_count = 2 if slug == "zigloo" else 3

    # Insert badges after </h1> if not present
    if "cs-scope-badges" not in text:
        text = text.replace(
            '<h1 class="cs-title">',
            '<h1 class="cs-title">',
        )
        text = re.sub(
            r"(<h1 class=\"cs-title\">[^<]+</h1>)\n",
            r"\1\n" + badges_html(badge_count),
            text,
            count=1,
        )

    # Replace meta brief block
    brief_pattern = re.compile(
        r"  <div class=\"cs-meta-panel cs-meta-panel--brief\">.*?</div>\n",
        re.DOTALL,
    )
    intro_block = facts_html(slug)
    url = SITE_URLS.get(slug)
    if url:
        intro_block += "\n" + cta_html(url) + "\n"
    if brief_pattern.search(text):
        text = brief_pattern.sub(intro_block, text, count=1)
    elif "cs-meta-panel--facts" not in text:
        text = text.replace(
            "</section>\n\n",
            f"</section>\n\n{intro_block}\n",
            1,
        )

    # gotherapy already has facts; ensure brief removed
    path.write_text(text, encoding="utf-8")


def patch_i18n(slug: str) -> None:
    for base in (I18N_SRC, I18N_PT):
        path = base / f"{slug}.json"
        if not path.exists():
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        flat = data
        if "meta" in data and isinstance(data["meta"], dict):
            # keep nested meta for title only
            pass
        badges = BADGE_DEFAULTS[slug] if base == I18N_SRC else PT_BADGES.get(slug, BADGE_DEFAULTS[slug])
        for i, b in enumerate(badges[:3]):
            flat[f"content.meta.badge.{i}"] = b
        if slug in EXTRA_META:
            flat.update(EXTRA_META[slug])
        if slug in STAT_SHORT:
            flat.update(STAT_SHORT[slug])
        path.write_text(json.dumps(flat, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    for slug in STAT_COLS:
        if slug == "gotherapy":
            patch_i18n(slug)
            continue
        patch_i18n(slug)
        patch_html(slug)
        print("updated", slug)


if __name__ == "__main__":
    main()
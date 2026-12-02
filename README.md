# Matheus Martins | Portfolio

Personal site for [Matheus Martins](https://matheusmartins.com): product designer, Head of Design at GoTherapy, former founder of Forkeen.

Layout and motion are inspired by [Daniel Destefanis](https://www.danield.design/) (hero glass card, 6-column bento work grid, case-study tiles). No build step: plain HTML, CSS, and a small amount of vanilla JS.

The former Next.js (Meridian) app is no longer on `main`. Recover it from Git with commit [`104678f`](https://github.com/matiarti/mati/commit/104678f) if needed.

## Stack

- HTML5
- CSS (custom properties, grid, glassmorphism)
- Vanilla JavaScript (`script.js`: theme toggle, nav dropdowns, scroll reveal, local time)
- [Archivo](https://www.fontshare.com/fonts/archivo) (Fontshare)

## Develop locally

Serve the repo root with **clean URLs** (same as Vercel: `/case-studies/gotherapy`, `/about`, no `.html`):

```bash
python3 tools/serve.py --port 5173
```

Open [http://localhost:5173/case-studies/gotherapy](http://localhost:5173/case-studies/gotherapy).

`python3 -m http.server` does not map extensionless paths; use `tools/serve.py` or open files with `.html` (e.g. `/case-studies/gotherapy.html`).

## Structure

| Path | Purpose |
|------|---------|
| `index.html` | Home: hero + work bento grid |
| `about.html` | About page |
| `styles.css` | Global styles, bento grid tokens |
| `about.css` | About-specific styles |
| `about-hollow.js` | About hero embed loader (respects reduced motion) |
| `vendor/codevember-2026/` | Vendored [Codevember #7 Hollow](https://spite.github.io/codevember-2026/7/) (pruned; day `7/` + shared modules) |
| `script.js` | Shared interactions |
| `case-studies/` | Per-project case study pages + `case-study.css` / `case-study.js` |
| `assets/` | Logos, hero imagery, case-study screenshots |
| `assets/about/` | About page portraits (WebP + JPEG, 640w / 960w) |

## Theming

- Light/dark mode via `data-theme` on `<html>` (toggle in the hero).
- Logo swaps between `assets/logo-light.png` and `assets/logo-dark.png` in the nav.

## Language (EN default, pt-BR)

- **English** is the source of truth in HTML (SEO: `lang="en"`, meta, canonical, crawled copy).
- **pt-BR** loads from `i18n/locales/pt/*.json` when the visitor chooses **PT** in the nav (saved in `localStorage` as `locale`).
- Markup uses `data-i18n` keys; `i18n/i18n.js` swaps visible copy client-side.
- Case study English strings for tooling live in `i18n/source/case-studies/` (not loaded at runtime).
- Helper scripts: `tools/i18n-extract-case-studies.py`, `tools/i18n-annotate-case-studies.py`.

## Deploy

Upload the repository root to any static host (GitHub Pages, Netlify, Cloudflare Pages, S3, etc.). Entry point is `index.html`.

Production domain: **https://matheusmartins.com** (canonical URLs, `sitemap.xml`, and Open Graph tags use extensionless paths; Vercel `cleanUrls` serves `*.html` without `.html`).

On GitHub Pages, set the site root to `/` and ensure case-study links resolve (`case-studies/*.html`).

**Vercel:** [`vercel.json`](./vercel.json) forces a static deploy (no Next.js). In the project **Settings → General**, set **Framework Preset** to **Other**, clear **Build Command** and **Install Command**, set **Output Directory** to `.` or leave empty, then **Redeploy** latest `main`. [`/.vercelignore`](./.vercelignore) keeps `node_modules` and draft backups off the deployment.

### Launch checklist

| Item | Location |
|------|----------|
| SEO + social meta | `index.html`, `about.html`, `case-studies/*.html` |
| `robots.txt` + `sitemap.xml` | repo root |
| Custom 404 | `404.html` (Vercel/GitHub Pages) |
| Security / cache headers | `vercel.json` |

## License

All rights reserved unless otherwise noted in asset filenames or case-study credits.
# Matheus Martins — Portfolio

Personal site for [Matheus Martins](https://matheusmartins.com) — product designer, founder of Forkeen, Head of Design at GoTherapy.

Layout and motion are inspired by [Daniel Destefanis](https://www.danield.design/) (hero glass card, 6-column bento work grid, case-study tiles). No build step: plain HTML, CSS, and a small amount of vanilla JS.

The former Next.js (Meridian) app is no longer on `main`. Recover it from Git with commit [`104678f`](https://github.com/matiarti/mati/commit/104678f) if needed.

## Stack

- HTML5
- CSS (custom properties, grid, glassmorphism)
- Vanilla JavaScript (`script.js` — theme toggle, nav dropdowns, scroll reveal, local time)
- [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) (Google Fonts)

## Develop locally

Serve the repo root (any static server works):

```bash
python3 -m http.server 8765
```

Open [http://localhost:8765](http://localhost:8765) (or `http://127.0.0.1:8765`).

## Structure

| Path | Purpose |
|------|---------|
| `index.html` | Home — hero + work bento grid |
| `about.html` | About page |
| `styles.css` | Global styles, bento grid tokens |
| `about.css` | About-specific styles |
| `script.js` | Shared interactions |
| `case-studies/` | Per-project case study pages + `case-study.css` / `case-study.js` |
| `assets/` | Logos, hero imagery, case-study screenshots |

## Theming

- Light/dark mode via `data-theme` on `<html>` (toggle in the hero).
- Logo swaps between `assets/logo-light.png` and `assets/logo-dark.png` in the nav.

## Deploy

Upload the repository root to any static host (GitHub Pages, Netlify, Cloudflare Pages, S3, etc.). Entry point is `index.html`.

On GitHub Pages, set the site root to `/` and ensure case-study links resolve (`case-studies/*.html`).

**Vercel:** [`vercel.json`](./vercel.json) forces a static deploy (no Next.js). In the project **Settings → General**, set **Framework Preset** to **Other**, clear **Build Command** and **Install Command**, set **Output Directory** to `.` or leave empty, then **Redeploy** latest `main`.

## License

All rights reserved unless otherwise noted in asset filenames or case-study credits.
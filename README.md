# Matheus Martins — Portfolio

Personal site for [Matheus Martins](https://matheusmartins.com) — product designer, founder of Forkeen, Head of Design at GoTherapy.

Layout and motion are inspired by [Daniel Destefanis](https://www.danield.design/) (hero glass card, 6-column bento work grid, case-study tiles). No build step: plain HTML, CSS, and a small amount of vanilla JS.

The previous Next.js site remains on the [`portfolio-static`](https://github.com/matiarti/mati/tree/portfolio-static) branch (same static files) and the old app history on GitHub under that branch’s merge-base with the former `main` — recover from Git if you need the Meridian/Next codebase.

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

**Vercel:** remove or replace the Next.js project settings; this repo no longer has `package.json`. Use a static deployment with output directory `.` and no build command.

## License

All rights reserved unless otherwise noted in asset filenames or case-study credits.
# Case study layout (GoTherapy pattern)

All work case studies share `case-study.css`. Mobile product shots use **screenshot-layout** (Daniel-style grey tiles).

## Mobile assets

- Export composited phone WebP at **528×1146**.
- File naming: `*-phone.webp` under `assets/<project>/`.
- Drop into pair, trio, or single partials (see `case-studies/partials/`).

## Story arc (numbered `cs-label`)

Use the GoTherapy sequence where it fits:

1. `01 · Where we started` (`id="story-before"`) — intro in `cs-description--intro`, then supporting media.
2. `02 · What shipped` (`id="story-today"`) — product/studio proof (screenshots, bento, year-one note).
3. Optional `cs-description` — role + bet before decisions (GoTherapy `content.desc.1` / `content.desc.2`).
4. `03 · Key turns` (`id="story-turns"`) — `article.decision` cards; evidence in `full-width-section` + `wide-shot` + `cs-caption` after each decision (not nested `decision-media` inside the card).
5. Later numbered sections — project-specific (Forkeen: studio OS, hats, brand).
6. `Outcomes` — `ul.signals`.
7. `next-case` link.

Section rhythm for GoTherapy and Forkeen is in `case-study.css` (`decision`, `full-width-section`, `screenshot-layout`, `signals` margins).

## Blocks

| Pattern | HTML |
|--------|------|
| Intro | Hero: title → `cs-scope-badges` (scope) → subtitle. Then `cs-meta-panel--facts` (4-column stats). Then optional `cs-intro-cta` with `cs-site-link--prominent` when the project has a public URL. |
| Pair | `screenshot-layout` + `screenshot-layout__container` |
| Trio | + `screenshot-layout__container--trio` |
| Single | + `screenshot-layout__container--single` |
| Desktop / video | `full-width-section` + `wide-shot` (optional `wide-shot--desktop`, `wide-shot--bleed wide-shot--inset` for diagrams) |
| Brand grid (2–4 squares) | `brand-grid brand-grid--square` |
| App Store strip | `app-store-launch` (project-specific) |
| Forkeen anchor clients | `forkeen-anchors` — FigJam in `full-width-section`, then `forkeen-anchors__grid` link cards |
| Forkeen homepage bento | `forkeen-bento` + `forkeen-bento__grid` (see `styles.css`) |
| Forkeen studio OS map | `hats hats--forkeen hats--studio-lanes` (five lane cards) |
| Roles grid | `hats` + `hat` (6 items = 3×2) |
| Client wall | `chips-section` + `chips` |
| Stack pills | `stack-logos` + `stack-logo` (GoTherapy system section, Forkeen VRIB) |

## Migrating old rows

Replace `screenshot-section` + `screenshot-row` + `figure.shot` with `screenshot-layout` and `screenshot-layout__tall-image`. Keep existing `*-sm.webp` paths until new phone exports are ready.

## Copy

Follow [content-guidelines.md](./content-guidelines.md): no em dashes in user-facing text.
# Case study layout (GoTherapy pattern)

All work case studies share `case-study.css`. Mobile product shots use **screenshot-layout** (Daniel-style grey tiles).

## Mobile assets

- Export composited phone WebP at **528×1146**.
- File naming: `*-phone.webp` under `assets/<project>/`.
- Drop into pair, trio, or single partials (see `case-studies/partials/`).

## Blocks

| Pattern | HTML |
|--------|------|
| Meta brief | `cs-meta-panel cs-meta-panel--brief`: optional `cs-site-link`, then `cs-meta-brief__lead` (role), `cs-meta-brief__line` (timeline · team), `cs-meta-brief__line--muted` (scope · output or extra) |
| Pair | `screenshot-layout` + `screenshot-layout__container` |
| Trio | + `screenshot-layout__container--trio` |
| Single | + `screenshot-layout__container--single` |
| Desktop / video | `full-width-section` + `wide-shot` |
| Brand grid (2–4 squares) | `brand-grid brand-grid--square` |
| App Store strip | `app-store-launch` (project-specific) |

## Migrating old rows

Replace `screenshot-section` + `screenshot-row` + `figure.shot` with `screenshot-layout` and `screenshot-layout__tall-image`. Keep existing `*-sm.webp` paths until new phone exports are ready.

## Copy

Follow [content-guidelines.md](./content-guidelines.md): no em dashes in user-facing text.
# Doop canvas mirror — `new-design-system` (`c4ZFEpJzAN`)

The Doop canvas is the source of truth for the expanded Tactile UI system. This folder holds snapshots exported from it; do not edit these first.

## What lives on the canvas

- **Pages:** Foundations (3 frames), Reference (4 material gallery frames), Components (138 frames).
- **Components:** 153 `Tactile *` components (131 + 22 added in Phase 1 on 2026-12-16) + 10 unused legacy v0.1 components; 161 frames on Components.
- **Showcase:** 7 numbered group frames on Components (162 live `<doop-use>` cells covering all 153 Tactile components).
- **HeroUI atlas:** `HeroUI coverage — 148 components mapped` (frame `YzJvQlZJgx`, Components page): 84 have · 14 partial · 50 missing; Free tier 73/73 covered.
- **Guideline:** `tactile-ui` on the canvas was updated 2026-12-16 with current page names, component counts, the HeroUI atlas summary, and the legacy audit.

## Snapshots here

- `tokens.css` — exported with Doop `get_tokens(format="css")` on 2026-12-16. Includes the Linen default and the `paper`, `blueprint`, `graphite` themes.
- `tactile-ui-guideline.md` — snapshot of the `tactile-ui` guideline after the 2026-12-16 inventory update.
- `components/` — exported backup of all 153 Tactile components: `raw.json`, `manifest.json`, cleaned `html/<slug>.html`, `css/<slug>.css`, and `tactile.css`. See `components/README.md`.

The documented HTTP endpoints (`/api/canvases/c4ZFEpJzAN/tokens?format=css` and `/api/canvases/c4ZFEpJzAN/styleguide.md`) return `401 unauthorized` to an unauthenticated local request, so the MCP tools were used instead.

## Coverage data

- `../hero-ui-coverage.md` — human-readable mapping of all 148 HeroUI components.
- `../hero-ui-coverage.json` — machine-readable version of the same map.

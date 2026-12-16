# Doop canvas mirror — `new-design-system` (`c4ZFEpJzAN`)

The Doop canvas is the source of truth for the expanded Tactile UI system. This folder holds snapshots exported from it; do not edit these first.

## What lives on the canvas

- **Pages:** Foundations (3 frames), Reference (4 material gallery frames), Components (138 frames).
- **Components:** 131 `Tactile *` components + 10 unused legacy v0.1 components.
- **Showcase:** 7 numbered group frames on Components (141 live `<doop-use>` cells covering all 131 Tactile components).
- **HeroUI atlas:** `HeroUI coverage — 148 components mapped` (frame `YzJvQlZJgx`, Components page). Generated 2026-12-16 from `get_canvas` and a `get_component` audit.
- **Guideline:** `tactile-ui` on the canvas was updated 2026-12-16 with current page names, component counts, the HeroUI atlas summary, and the legacy audit.

## Snapshots here

- `tokens.css` — exported with Doop `get_tokens(format="css")` on 2026-12-16. Includes the Linen default and the `paper`, `blueprint`, `graphite` themes.
- `tactile-ui-guideline.md` — snapshot of the `tactile-ui` guideline after the 2026-12-16 inventory update.

The documented HTTP endpoints (`/api/canvases/c4ZFEpJzAN/tokens?format=css` and `/api/canvases/c4ZFEpJzAN/styleguide.md`) return `401 unauthorized` to an unauthenticated local request, so the MCP tools were used instead.

## Coverage data

- `../hero-ui-coverage.md` — human-readable mapping of all 148 HeroUI components.
- `../hero-ui-coverage.json` — machine-readable version of the same map.

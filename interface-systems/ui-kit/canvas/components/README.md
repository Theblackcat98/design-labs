# Tactile components — Doop export / backup

Snapshot of all **153 `Tactile *` components** from Doop canvas `c4ZFEpJzAN` ("new-design-system"), exported 2026-12-16 via Doop MCP `get_canvas` + `get_component`.

## Files

| Path | What it is |
|---|---|
| `raw.json` | Exact verbose backup of every component as returned by `get_component`: raw `template` (with `data-doop-*` bindings and nested component IDs), `css`, `props`, `slots`, `usage`, `rev`, `updated_at`, `main_frame_id`, usage data. Safe to re-import or diff. |
| `manifest.json` | Compact index: `name`, `slug`, `id`, `signature`, `description`, `props`, `slots`, `uses` (resolved nested Tactile components), `rev`, `updated_at`, `main_frame_id`, `main_image_url`, and relative file paths. |
| `html/<slug>.html` | Cleaned template for app work. `data-doop-*` attributes removed; nested component IDs in `component="…"` resolved to component names. Default prop values only. |
| `css/<slug>.css` | Exact component CSS scoped/named as on the canvas. |
| `tactile.css` | Concatenation of all component CSS in manifest order. Convenience only — shared class names (e.g. `.pop-head`, `.tswatch`) can overlap across components, so prefer `css/<slug>.css` or scope per component. |

Source metadata is in both JSON files under `source`.

## Using it in an app

1. Include `../tokens.css` (Linen default + `paper` / `blueprint` / `graphite` theme blocks). Rename `[data-doop-theme="…"]` to your app's theme attribute if needed.
2. Add a base reset in your app: `* { margin: 0; box-sizing: border-box }` and set body font/color from tokens. Component CSS intentionally has no global `*` reset.
3. Add the fonts yourself (Inter and JetBrains Mono; Doop's `<link data-doop-webfonts>` is runtime-injected).
4. Copy the component CSS you need; templates are fragments, not full documents.
5. Replace `<doop-use component="Tactile X" …></doop-use>` placeholders in `html/<slug>.html` with your framework component/template for `Tactile X`. Check `uses` in `manifest.json` for dependencies. Some templates use Doop `<slot>` / `<template slot="…">`; map those to your framework's children/slots.
6. Implement behavior in your app: Doop templates capture visual layout and states (`data-state`, `data-tone`, `aria-*`, `role`), not runtime logic. Descriptions note “wired in code” for interactions such as popovers, calendar navigation, focus traps, filtering, drag and gestures. The original base kit's JS lives in `interface-systems/ui-kit/index.html` and `template.html`.

## Not included

- 10 unused legacy v0.1 components (`Badge`, `Button`, `Callout`, `Card`, `filter-chip`, `Input`, `list-row`, `NavItem`, `tag`, `thematic-chip`) — intentionally omitted; listed in `manifest.json` under `source.legacy_omitted`.
- Canvas frames (Foundations, group frames, Patterns, gallery renders). Their tokens, guideline and coverage atlas snapshots live one level up.
- Expanded `<doop-use>` trees: `html/` keeps nested component references as placeholders; `raw.json` keeps the original raw templates.

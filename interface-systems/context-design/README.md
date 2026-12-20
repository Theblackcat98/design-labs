# Context design language

The UI/UX system of Hermes **Context** (`hermes-context`) and the redesigned **Token
Lens** (v0.4) — packaged so any other app can be built in the same style: tokens,
a plain-CSS component kit, a vanilla-JS runtime, a thorough written spec, and a
self-contained living specimen.

Open `index.html` in a browser (double-click or serve it): no CDN, no fonts, no build
step, works on a phone. Open `starter.html` for a minimal working app shell.

| | |
| --- | --- |
| Source | `Theblackcat98/hermes-context` @ `dd6590c` — `hermes-context/desktop/plugin.js` (1,751 lines), `token-lens/desktop/plugin.js` (1,354 lines) |
| Heritage | OpenCode Desktop's Context tab (MIT); independent design system for Hermes plugins |
| Look | dark, dense, data-first; one neutral ink ramp; category-only colour; `.5px` hairlines; two-tier dimming; 0.12–0.18 s ease motion |
| Base type | 13 px / 1.35 (12.5 px on phones) |
| Column | 940 px max |
| Categories | 17 (Context) + 12 (Token Lens) hues, assigned and stable |
| Icons | 20 inline 24×24 stroke glyphs (`1.6` stroke) |
| Dependencies | none |

## Files

| File | What it is | Use it when |
| --- | --- | --- |
| [`index.html`](index.html) | self-contained living specimen: palette swatches, both hue families, type scale, live components (topbar/chips, hero header + rings, rail, interactive treemap + ledger, Added/Total/Cache strip, stacked bars, finding + tags + status, Raw-context dialog with wire-order tape), motion table, rules | to see the system, to copy markup from, to show someone |
| [`design-spec.md`](design-spec.md) | the manual — token architecture, colour tables, surface recipes, dimming matrix, type scale, geometry, every component's anatomy/states/interactions, hover state machine, motion table, breakpoints, host gotchas, how to build a new app, class map | before writing any code |
| [`tokens.json`](tokens.json) | machine-readable values: bridge map, fallback palette, category tables, recipes, dimming, typography, radii, layout, thresholds, motion, icon paths | generators, Figma, audits |
| [`tokens.css`](tokens.css) | `:root` custom properties — host bridge (`--ui-*` with dark fallbacks), category hues, motion, dimming; `.cx-theme` fallback theme class | drop-in for any app |
| [`context-ui.css`](context-ui.css) | reusable `cx-` component stylesheet (shell → topbar → chips → hero → rail → treemap → charts → ledger → tags → status → dialog/tape/raw viewer → responsive → reduced motion) | the components, framework-free |
| [`context-ui.js`](context-ui.js) | vanilla runtime: `fmtTok/fmtNum/fmtPct/fmtInt`, `CX.icon()`, `CX.graceHover()`, `CX.layoutTreemap()`, `CX.buildMap()`, `CX.THRESHOLDS` | interactions without React |
| [`starter.html`](starter.html) | minimal working app shell (topbar, hero, rail, treemap, ledger) on top of the kit | starting a new app |
| [`hermes-context.json`](hermes-context.json) | per-source inventory: categories, components, interaction list, class map | provenance / comparison |
| [`token-lens.json`](token-lens.json) | per-source inventory for Token Lens v0.4 | provenance / comparison |
| [`shell.html`](shell.html) | gallery template consumed by `build.py` (specimen markup, gallery CSS and JS) | editing the specimen |
| [`build.py`](build.py) | inlines `tokens.css`, `context-ui.css`, `context-ui.js` and `tokens.json` into `shell.html` → `index.html` | after editing any source file |
| [`cover.png`](cover.png) | 1440×900 screenshot of the specimen (design-labs Studio cover) | index card |

Rebuild the self-contained page after edits:

```bash
python3 build.py           # rewrite index.html
python3 build.py --check   # verify it is current (exit 1 if stale)
```

## The system in one screen

**Ink:** `#e8e8ea` → `#b9b9c0` → `#8a8a93` → `#66666e` on `#17171a` cards (`#1d1d21`
wells, `#141416` dialogs). Never pure white or black.
**Signal:** accent `#7c9cff` (focus / ring / soft focus), warn `#e2b341`, danger
`#e5534b`. Nothing else is saturated except category hues (muted, mid-lightness).
**Hairlines:** `.5px` at `#2a2a2f`; `1px` `#3a3a42` only for the dialog edge.
**Radii:** 3 controls · 4 buttons/tags/tiles-inner · 5 tiles · 6 cards/rows · 7 tray ·
10 dialog · 999 pills. One shadow: dialog `0 24px 64px rgba(0,0,0,.5)`.
**Type:** 13/1.35 base; title 15/600; hero 16/500; sections 12; buttons 11; tags 10.5;
axis 10; `.cx-num` = tabular figures everywhere.
**Motion:** `.12s` buttons/chips · `.14s` sub-rows · `.15s` bars/chevrons/tape ·
`.18s` rows/tiles/rail · dialog pop `.18s cubic-bezier(.2,.8,.3,1)` · **115 ms** hover
leave-grace (60 ms in the raw dialog) · `prefers-reduced-motion` turns everything off.
**Dimming:** hover-dim (`tiles .62 · rows .70 · rail .36 · bars .30`) beats
selection-dim (`tiles .42 · rows .54 · rail .28`); hit elements flip to inverse ink.
**Treemap:** squarified; buckets <1.8 % fold into one tile (when the fold ≥0.8 %);
labels only when `width ≥ chars×7.2 + 34` and height ≥24 px.

## Using it in another app

1. Copy `tokens.css`, `context-ui.css`, `context-ui.js` (or start from `starter.html`).
2. `<html class="cx-theme">` for the dark standalone theme — remove that class inside a
   Hermes host so the `--ui-*` theme variables take over.
3. Wrap content in `<div class="cx-root">`; compose in the house order: topbar (title +
   one control + meta) → hero header (ring + one figure) → 4 px rail → one treemap →
   one chart → ledger rows.
4. Read `design-spec.md` §3–§8 for the values and §11 for the build checklist, including
   the pitfalls (the host's 44 px `min-height` on buttons, near-white accent in dark
   themes, inline background defeating inverse-ink states).

## How this was produced

Every value comes from the two plugin sources above (read, not guessed): the `CSS`
template strings and `CAT` maps in `hermes-context/desktop/plugin.js` and
`token-lens/desktop/plugin.js`, plus the screenshots in `docs/screenshots/` of the
hermes-context repo for visual confirmation. `tokens.json` is the aggregate;
`hermes-context.json` and `token-lens.json` are per-source inventories. `context-ui.*`
is a normalised, framework-agnostic re-implementation (`hc-`/`tl-` → `cx-`, semantic
state classes); class and state mapping tables are at the end of `design-spec.md`.

The specimen was QA'd in headless Chromium at 1440×1000 and 390×844: no horizontal
overflow, treemap re-lays out on resize, selection/hover/expansion/dialog/tape
interactions verified, console clean.

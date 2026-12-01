# Loader Atlas — 89 procedural loops

One self-contained page: `index.html`. No CDN, no fonts, no build step, no server. Double-click it or serve it — 89 loading animations, all drawn with plain Canvas 2D, all sharing one `requestAnimationFrame` loop.

| | |
| --- | --- |
| Animations | 89 (deduplicated from 115 across six source files) |
| File size | ~245 KB, everything inline |
| Dependencies | none |
| Controls | Bespoke / Ember Wave palette, 0.5×–1.5× speed, pause, category chips, name search, click any tile to inspect |

## Why 115 became 89

Six galleries were merged. Where the same animation existed in more than one file, the fuller implementation won and the rest were dropped — so the grid never shows the same loop twice.

| Survivor | Source | Superseded |
| --- | --- | --- |
| 26 five-star collection pieces | gallery 1 | the 14 matching loops in the vol. 2 gallery |
| 25 remastered v2 pieces | gallery 2 | the vol. 2 originals of the same concepts |
| 24 kinetic-atlas pieces | gallery 3 | — (all unique) |
| 5 vol. 2 concepts nobody else had — Hourglass Flip, Balance Beam, Escapement, Orbiting Relay, Moon Phases | gallery 4 | — |
| 4 fusion-lab pieces — Helix Glass Stack, Loxodrome Cage, Cascade Cards, Harmonic Sphere | gallery 5 | — |
| 5 bespoke-lab pieces — Iso Courtyard, Geodesic Scan, Louvered Torus, Quad-Mitosis, Eclipse Porthole | gallery 6 | the fusion lab's earlier Quad Mitosis |

Concepts that were upgraded rather than duplicated keep the richer build: `Dual Brackets` over `Pulse Brackets`, `Dual Cradle` over `Cradle Arc`, `Gyro Discs` over `Spinning Disc`, `Sacred Lotus` over `Breathing Lotus`, `Dual Kepler` over `Kepler Comet`, `Astrolabe Dial` over `True North`, `Aperture Breath` (8 iris blades + focus bezel) over the 6-blade original.

## Categories

`minimal` 9 · `fluid` 5 · `kinetic` 10 · `isometric` 10 · `spatial` 21 · `optical` 17 · `organic` 6 · `celestial` 7 · `wild` 4

Each animation object is `{ id, name, cat, from, desc, draw(ctx, t, size, theme) }`, plus optional `state` / `update(dt, simTime)` for the two physics-driven pieces (Hex Ricochet, Liquid Chrome). To add one, drop another object in the `animations` array — the grid, chips, search and inspector are generated from it.

## Rebuilding

`build.py` regenerates `index.html` from the six galleries in `sources/` — stdlib only, no arguments:

```bash
python3 loaders/build.py            # rewrite index.html
python3 loaders/build.py --check    # regenerate in memory and diff; exits 1 on any change
```

`KEEP` in the script is the deduplication manifest: one `(source, index, category)` row per surviving concept, in the order they exist in the originals. `shell.html` is the page template the animations are spliced into — the `/*__ANIMATIONS__*/` marker is where the array goes. With unchanged sources the output is byte-identical to the committed file, so a diff after a rebuild means the template or the merge logic changed, not the formatting.

## Notes

- Only on-screen tiles render: an `IntersectionObserver` keeps 89 canvases from churning at once, which is what makes the page usable on a phone.
- `CanvasRenderingContext2D.roundRect` is polyfilled for older Safari/WebView.
- Ember Wave swaps every animation's palette through a shared `theme` object rather than per-animation overrides.

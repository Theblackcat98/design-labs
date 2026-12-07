# design-labs

UI kits, desktop skins, and generative wallpaper studies.

## Contents

| Folder | What is in it |
| --- | --- |
| [`ui-kit/`](ui-kit/) | Tactile UI specification (`ui-brief.md`), a live component gallery (`index.html`) and an app-agnostic starter shell (`template.html`) |
| [`hermesdesktop/`](hermesdesktop/) | Hermes Desktop and CLI skin themes: `ag1.yaml`, `ag2.yaml`, `ag3.yaml`, `antigravity-onyx.yaml` |
| [`herdr-app/`](herdr-app/) | Procedural wallpaper generators written with Python and Pillow, and their rendered 2400x1400 PNGs |
| [`palettes/`](palettes/) | 100 palettes (860 colours) copied from eight design posts — ramps, gradients, semantic tokens, Flexoki, OKLCH scales, hue families, duotone ramps, halftone inks — as JSON, CSS variables, a browsable shelf, and two plate renderers that redraw every set as a horizontal 1440x900 print |
| [`loaders/`](loaders/) | Loader Atlas: 97 procedural loading animations on Canvas 2D, deduplicated from seven galleries into one self-contained `index.html` (272 KB, zero dependencies) |
| [`motion-lab/`](motion-lab/) | Interactive motion-design specimens (`index.html`) and fullscreen kinetic plates (`backgrounds.html`) |
| [`orrery/`](orrery/) | Interactive Three.js orrery — the celestial mechanics behind it are written up in `MECHANICS.md` |
| [`aurelia/`](aurelia/) | Aurelia: interactive clockwork orrery in Three.js — three worlds orbiting a star, with a catalogue HUD, daylight and nocturne themes |

Loose files in the repo root:

- `toyota-1zz-engine.html` — Interactive procedural Three.js model of the Toyota 1ZZ-FE engine.
- `living-room.html` — Single-file Three.js recreation of a golden-hour living room.
- `HWKfVo_bYAAdBV6.jpeg` — cubench chart comparing five computer-use tools on the same 40 Linux desktop tasks.

## Wallpapers

| Aurora ribbons | Halftone graphite |
| --- | --- |
| ![Aurora ribbons](herdr-app/aurora_ribbons.png) | ![Halftone graphite](herdr-app/halftone_graphite.png) |
| `aurora_ribbons.py` | `halftone_graphite.py` |

| Isometric weave | Topographic contours |
| --- | --- |
| ![Isometric weave](herdr-app/isometric_weave.png) | ![Topographic contours](herdr-app/topo_contours.png) |
| `isometric_weave.py` | `topo_contours.py` |

Each generator draws a 2400x1400 image with [Pillow](https://pypi.org/project/pillow/) and writes a PNG next to the script (overwriting the one in the repo). `topo_contours.py` keeps the centre quiet for a home-screen prompt.

```bash
pip install pillow
python3 herdr-app/aurora_ribbons.py
```

Size, palette and the other parameters are constants at the top of each script.

## UI kit

Open `ui-kit/index.html` in a browser for the component gallery. `ui-kit/template.html` is the starter shell for a new app; `ui-kit/ui-brief.md` is the written specification both follow.

## Home page

`index.html` is a showcase of everything in this folder. Nothing is registered by hand: `home.mjs` scans the folder, every top-level folder becomes a section, and every file becomes a card.

- `node home.mjs` — serve the repo with a live index at `http://localhost:4173`, on every network interface (it prints the LAN URL, so phones and other machines on the network can open it). Drop a file in, reload, it is listed.
- `node home.mjs build` — rewrite `catalog.js`, the index used when `index.html` is opened directly or hosted statically.

Titles and descriptions are read from the files themselves (`<title>`, meta description, Python docstrings, YAML fields, markdown headings). A `Contents` line above describes a lab, or overrides the description of the file it names. Hidden folders, `assets/`, `node_modules/`, and `__pycache__/` are skipped.

### GitHub Pages

`index.html` is also the GitHub Pages page, styled after [TheBlackCat](https://theblackcat98.github.io/TheBlackCat/). The `Pages` workflow (`.github/workflows/pages.yml`) rebuilds `catalog.js` on every push to `main` and deploys the repository as a static site, so a new folder or file appears without editing the page. In the repository settings, set Pages → Build and deployment → Source to **GitHub Actions**.

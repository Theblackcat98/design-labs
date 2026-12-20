# design-labs

Design experiments organized by discipline, with a local Studio and Showcase app.

## Contents

| Category | What is in it |
| --- | --- |
| [`interface-systems/`](interface-systems/) | UI kit, Context design language, Hermes Desktop skins, and the Spindle marketing site |
| [`color-studies/`](color-studies/) | Palette Shelf: palettes, color tokens, CSS variables, and renderers |
| [`motion-interaction/`](motion-interaction/) | Loader Atlas and interactive motion-design specimens |
| [`generative-visuals/`](generative-visuals/) | Wallpaper generators, Copilot visual experiments, and standalone illustrations |
| [`interactive-worlds/`](interactive-worlds/) | FATHOM, Aurelia, Orrery, Showcase, Sundial Bridge, Wave Tank, Anglepoise Lamp, the Sculta × Jolteon mug study, and standalone 3D studies |

## Wallpapers

| Aurora ribbons | Halftone graphite |
| --- | --- |
| ![Aurora ribbons](generative-visuals/wallpapers/herdr-app/aurora_ribbons.png) | ![Halftone graphite](generative-visuals/wallpapers/herdr-app/halftone_graphite.png) |
| `aurora_ribbons.py` | `halftone_graphite.py` |

| Isometric weave | Topographic contours |
| --- | --- |
| ![Isometric weave](generative-visuals/wallpapers/herdr-app/isometric_weave.png) | ![Topographic contours](generative-visuals/wallpapers/herdr-app/topo_contours.png) |
| `isometric_weave.py` | `topo_contours.py` |

Each generator draws a 2400x1400 image with [Pillow](https://pypi.org/project/pillow/) and writes a PNG next to the script (overwriting the one in the repo). `topo_contours.py` keeps the centre quiet for a home-screen prompt.

```bash
pip install pillow
python3 generative-visuals/wallpapers/herdr-app/aurora_ribbons.py
```

Size, palette and the other parameters are constants at the top of each script.

## UI kit

Open `interface-systems/ui-kit/index.html` in a browser for the component gallery. `interface-systems/ui-kit/template.html` is the starter shell for a new app; `interface-systems/ui-kit/ui-brief.md` is the written specification both follow.

The expanded Tactile system (153 components, tokens and themes) lives on the Doop canvas `c4ZFEpJzAN` ("new-design-system"). See `interface-systems/ui-kit/hero-ui-coverage.md` for the HeroUI 148-component coverage atlas and `interface-systems/ui-kit/canvas/` for snapshots exported from the canvas — including a full component export/backup in `canvas/components/` (`raw.json`, `manifest.json`, HTML/CSS per component).

## Context design language

![Context design language specimen — treemap and ledger](interface-systems/context-design/screenshots/06-treemap-ledger.png)

`interface-systems/context-design/` is the design system of the Hermes **Context** plugin and the **Token Lens** redesign: `design-spec.md` (full UI/UX spec — colours, type, geometry, components, interactions, motion, breakpoints, build guide, and a derived-components section for building other apps: buttons, fields, dropdown menus, selection controls, tabs, tables, feedback), `tokens.json` + `tokens.css`, a framework-free kit (`context-ui.css` + `context-ui.js`) covering the source components and those derived ones, a minimal `starter.html`, a self-contained living specimen (`index.html`, rebuilt with `python3 interface-systems/context-design/build.py`), and `screenshots/` holding the desktop and phone captures.

## Studio app

See [`app/README.md`](app/README.md) for running the local-first project browser and showcase.

## Home page

`index.html` is a showcase of everything in this folder. Nothing is registered by hand: `home.mjs` scans the folder, every top-level folder becomes a section, and every file becomes a card.

- `node home.mjs` — serve the repo with a live index at `http://localhost:4173`, on every network interface (it prints the LAN URL, so phones and other machines on the network can open it). Drop a file in, reload, it is listed.
- `node home.mjs build` — rewrite `catalog.js`, the index used when `index.html` is opened directly or hosted statically.

Titles and descriptions are read from the files themselves (`<title>`, meta description, Python docstrings, YAML fields, markdown headings). A `Contents` line above describes a lab, or overrides the description of the file it names. Hidden folders, `assets/`, `node_modules/`, and `__pycache__/` are skipped.

### GitHub Pages

`index.html` is also the GitHub Pages page, styled after [TheBlackCat](https://theblackcat98.github.io/TheBlackCat/). The `Pages` workflow (`.github/workflows/pages.yml`) rebuilds `catalog.js` on every push to `main` and deploys the repository as a static site, so a new folder or file appears without editing the page. In the repository settings, set Pages → Build and deployment → Source to **GitHub Actions**.

# design-labs

UI kits, desktop skins, and generative wallpaper studies.

## Contents

| Folder | What is in it |
| --- | --- |
| [`ui-kit/`](ui-kit/) | Tactile UI specification (`ui-brief.md`), a live component gallery (`index.html`) and an app-agnostic starter shell (`template.html`) |
| [`hermesdesktop/`](hermesdesktop/) | Hermes Desktop and CLI skin themes: `ag1.yaml`, `ag2.yaml`, `ag3.yaml`, `antigravity-onyx.yaml` |
| [`herdr-app/`](herdr-app/) | Procedural wallpaper generators written with Python and Pillow, and their rendered 2400x1400 PNGs |
| [`palettes/`](palettes/) | 100 palettes (860 colours) copied from eight design posts — ramps, gradients, semantic tokens, Flexoki, OKLCH scales, hue families, duotone ramps, halftone inks — as JSON, CSS variables, a browsable shelf, and a plate renderer that redraws each halftone card as a horizontal 1440x900 print |
| [`loaders/`](loaders/) | Loader Atlas: 97 procedural loading animations on Canvas 2D, deduplicated from seven galleries into one self-contained `index.html` (272 KB, zero dependencies) |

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

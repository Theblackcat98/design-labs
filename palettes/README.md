# Palettes

100 palettes (860 colours) lifted from eight design posts. Open
[`index.html`](index.html) for the shelf: one self-contained page, no server, no
network.

| Source | What is in it | Palettes |
| --- | --- | --- |
| [`metal-ramps.json`](metal-ramps.json) | Gradient ramps with four printed stops at 0 / 33 / 67 / 100 % — Graphite, Titanium, Aluminum, Steel, Silver, Platinum, Gold, Brass, Bronze, Copper | 10 |
| [`gradients.json`](gradients.json) | Five-stop gradients (Midnight Bloom, Grape Soda, Peacock, Steel Sky, Volcanic …) | 20 |
| [`tokens.json`](tokens.json) | Semantic product ramps, 50–900 each, with a role tag: canvas, surface, muted, ink, primary, info, accent, warning, success, danger | 10 |
| [`flexoki.json`](flexoki.json) | Flexoki (Steph Ango, MIT) light/dark base and eight hue ramps | 10 |
| [`oklch-scales.json`](oklch-scales.json) | Ten hue families generated in OKLCH at L 0.92 / 0.56 / 0.26 | 10 |
| [`hue-families.json`](hue-families.json) | Twenty nine-step hue ramps (100–900), tagged spectral / vivid / neutral / warm / cool / deep / natural | 20 |
| [`duotone-gradients.json`](duotone-gradients.json) | Ten duotone ramps where every step is itself a left→right gradient, two hexes per step | 10 |
| [`halftone-motion.json`](halftone-motion.json) | Ten motion-loop cards from @amananimates, five inks each, FAMILY / LOOP spec instead of a screen | 10 |
| [`halftone-inks.json`](halftone-inks.json) | Ten halftone studies, five inks each (paper + four inks) with the dot shape and cell size printed on the card — Ember Halftone, Sage Screen, Indigo Grid, Mono Plus, Rose Ring, Ocean Dither, Sunset Diamond, Night Halftone, Lilac Hatch, Moss Triangle | 10 |

Also here:

- [`palettes.json`](palettes.json) — every set in one document, with source URLs.
- [`palettes.css`](palettes.css) — the whole shelf as `:root` custom properties
  (`--metal-ramps-graphite-p0`, `--tokens-paper-50`, `--gradient-midnight-bloom-p50`,
  `--halftone-inks-ember-halftone-p0`, …).
- [`build.py`](build.py) — the generator. `python3 build.py` merges the per-post
  JSON into `palettes.json` and re-renders `index.html` + `palettes.css`. The page's
  counts are emitted from the data, so never hand-edit those three files.
- [`plate_sets.py`](plate_sets.py) — one landscape plate per palette, in that set's
  own card idiom (metal spec column, gradient sidebar, token-as-page, Flexoki spec
  sheet, gradient pages with vertical ramps, duotone rows). `python3 plate_sets.py`
  writes `plates/<series>/`, `python3 plate_sets.py <series> 3 <dir>` renders three
  for review. These are the plates on the eight collection pages.
- [`setplates.py`](setplates.py) — one landscape plate per set (superseded by
  `plate_sets.py` for the site; kept for the one-plate-per-set view) (the whole set in
  its own idiom: brushed metal bands, glow bands, 50-900 blocks, duotone slices).
  `python3 setplates.py` writes `setplates/`, `python3 setplates.py <series> <dir>`
  one file. The seven plates on the shelf page came from this.
- [`plates.py`](plates.py) — the halftone plate renderer. One 1440x900 horizontal
  plate per palette (real screen at the card's own shape/cell/angle, five inks
  interpolated in linear light, ten-step tone scale, ink bar, spec block):
  `python3 plates.py` writes `plates/`, `python3 plates.py <slug> <dir>` one file.
  The plates published on the site live in `TheBlackCat/static/palette-shelf/halftone/`.

## How the values were read

Each post shipped 6–20 tall PNG cards. The cards were downloaded at
`?name=orig` and every stop was pulled two ways:

1. **OCR** of the hex the card prints, using tesseract word boxes so each value
   stays attached to the row it sits on.
2. **Pixel sampling** of the painted swatch — modal colour of a flat fill, or the
   left rail block for the gradient cards.

Where both agree, the printed hex is kept. Where the card prints nothing (the
OKLCH scales, the hue families, the sampled strip on the metal cards), the sampled
value is used and the set says so.
Chip fills are flat, so JPEG noise lands within a couple of units; the JSON keeps
the printed value and the sampler only breaks ties.

Shape conventions: ramps carry `{"step": n, "hex": …}`, gradients carry
`{"pos": pct, "hex": …}` and run left→right = FROM → VIA → TO, and the duotone
ramps carry `{"step": n, "from": …, "to": …}` — the two ends of that step's own
horizontal gradient. The duotone cards also print a FROM / TO / ANGLE block, but
those three rows are the same colour written as hex, RGB and OKLCH, so it is
decoration, not gradient geometry. The halftone cards are five inks per card,
also `{"pos": pct, "hex": …}` at 0 / 25 / 50 / 75 / 100 %, plus the dot shape,
cell size and screen angle the card prints above the ink bar.

## Sources

| Post | Author | Rows |
| --- | --- | --- |
| [metal_gradient_library.exe](https://x.com/aecyydesign/status/2127416232051613829) | [@aecyydesign](https://x.com/aecyydesign) | 10 ramps |
| [Gradient Color Palettes](https://x.com/yahyavision/status/2127408073782284443) | [@yahyavision](https://x.com/yahyavision) | 20 gradients |
| [a clean product starts with a clean palette](https://x.com/volkanakielle/status/2127090722142892328) | [@volkanakielle](https://x.com/volkanakielle) | 10 token ramps |
| [色系配置图 for AI](https://x.com/double_burger_2/status/2127307614195454169) | [@double_burger_2](https://x.com/double_burger_2) | 10 Flexoki cards |
| [modern gradients](https://x.com/seanaiux/status/2127383643807240392) | [@seanaiux](https://x.com/seanaiux) | 10 OKLCH scales |
| [a gradient palette worth saving](https://x.com/HoussamDesigner/status/2127445154399408613) | [@HoussamDesigner](https://x.com/HoussamDesigner) | 20 hue ramps |
| [gradients bring it to life](https://x.com/heyyashd/status/2127440115970801680) | [@heyyashd](https://x.com/heyyashd) | 10 duotone ramps |
| [absolutely loving these gradient color palettes](https://x.com/zahragr8r/status/2128709793938600437) | [@zahragr8r](https://x.com/zahragr8r) | 10 halftone ink sets |

One more post from the same batch
([@athrix_codes](https://x.com/athrix_codes/status/2127262050686841286)) is six
typefaces, not colour, so it is not in here.

Flexoki is MIT, © Steph Ango — the cards are a re-spec of that published palette,
so those hexes are the official ones. The other five sets are the posters' own
work; this folder keeps the colour data with a link back to each post rather than
redistributing their images.

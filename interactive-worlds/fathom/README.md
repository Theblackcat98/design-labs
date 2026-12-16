# FATHOM · Issue No. 07

A complete, interactive natural-science magazine: 21 fixed-format pages, a closed cover and ten facing spreads descending from the sunlight zone to the trenches.

Open `index.html` directly, or serve the design-labs repository with `node home.mjs` and choose FATHOM.

## Reader controls

- **Right / Left Arrow**, **Page Down / Page Up**, or the edge buttons: turn pages
- **C** or **Contents**: open the visual spread index
- **Z**: toggle close-inspection zoom; drag to pan
- **F**: toggle fullscreen
- **Home / End**: front cover / final spread
- **Escape**: close the contents drawer or leave zoom
- Horizontal swipe also turns pages on touch screens

At narrow widths, each page is presented individually. The URL hash follows the current first page, so individual spreads can be linked directly (for example, `#page-12`).

## Files

- `index.html` — accessible reader shell and controls
- `styles.css` — fixed print geometry, editorial typography, responsive reader and page-turn motion
- `artwork.js` — all original procedural SVG plates, diagrams, the dive-watch advertisement and barcode
- `pages.js` — complete original editorial copy and page composition
- `reader.js` — pagination, scaling, keyboard/touch navigation, contents, zoom and fullscreen

No runtime dependencies, remote images, tracking or font downloads. Newsreader and JetBrains Mono load from the repository's shared `assets/fonts/` directory.

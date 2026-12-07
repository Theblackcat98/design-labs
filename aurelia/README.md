# Aurelia

A clockwork orrery you can explore: one star, three worlds, an engraved dial,
and a camera you can fly around the instrument. Built with Three.js, no build
step, no external assets.

## Open it

Double-click `index.html`, or serve the folder:

```sh
python3 -m http.server 8080
# → http://localhost:8080
```

Three.js is vendored in `vendor/three.min.js` (r149, MIT), so it works offline
and straight from `file://` with no network connection.

## What's in it

- **A procedural instrument** — the orrery is modelled in code: an engraved
  brass dial with 120 ticks and a text band, a pedestal, a column, an armillary
  meridian, three tilted orbital arms with planets, a ringed world, a moon, a
  comet trail behind each arm, a glass-shelled star, and a floating field of
  dust.
- **Two moods** — *Daylight* (default) is porcelain and bronze; *Nocturne*
  turns the piece into a glowing instrument in a star field. The whole scene
  (materials, lights, exposure, environment map, stars, glows) re-tunes on
  switch; the choice is remembered in `localStorage`.
- **Real navigation** — drag to orbit with inertia, scroll or pinch to zoom,
  and select any body to fly to it. The camera keeps following a selected body
  as it orbits.
- **Body cards** — selecting a body opens a card with its class, orbital data,
  and a short note. The catalogue at the bottom does the same from the
  keyboard.
- **Deep links** — `?theme=dark#halcyon` restores a theme and focuses a body.
- **Details** — engraved rim text, a counter-rotating needle, two meshing
  gears, a slowly precessing armillary, breathing starlight, twinkling stars,
  and a soft contact shadow under the base.
- **Accessible by design** — the canvas carries a scene description, every
  control has a label and visible focus ring, and `prefers-reduced-motion`
  removes the intro, idle drift, and UI animation.

## Controls

| Input | Action |
| --- | --- |
| Drag | Orbit the camera |
| Scroll / pinch | Zoom |
| Click a body or a catalogue chip | Focus that body |
| Click empty space, `Esc`, or Overview | Return to the full instrument |
| `Space` | Pause / resume the orbits |
| `1` `2` `3` `4` | Focus Sol, Vesper, Halcyon, Morrow |
| `L` | Toggle labels |
| `T` | Toggle comet trails |
| `D` | Toggle Daylight / Nocturne |

The toolbar also has orbit speed (0–2.5×), trails, labels, chimes, and theme.
Selecting a body plays a short synthesized bell (no audio files).

## The bodies

| Body | Class | Orbit | Period |
| --- | --- | --- | --- |
| Sol | G-type star | centre | — |
| Vesper | Ember world | 1.05 u | 88 d |
| Halcyon | Glass world · moon Thalassa | 1.62 u | 214 d |
| Morrow | Ringed world | 2.20 u | 431 d |

Aurelia is a fictional system made for the instrument; the numbers are part of
the object's fiction, not astronomy.

## Files

- `index.html` — markup and the UI chrome
- `styles.css` — Beautiful UI design tokens and layout, both themes
- `app.js` — the Three.js scene, materials, interaction, and UI logic
- `vendor/three.min.js` — Three.js r149 (MIT)

## Notes

- No frameworks, bundlers, or external images: all geometry is procedural and
  all textures (glow, contact shadow, rim text, environment) are drawn at
  runtime into canvases.
- Orbit controls are custom (damped spherical camera with pointer and pinch
  support) rather than an add-on, so the whole piece stays in two files of
  code.
- The scene is drawn with ACES tone mapping and a generated PMREM environment
  map, which is what gives the brass its warm highlights in the dark theme and
  its quieter bronze in daylight.
- The UI follows the Beautiful UI design system; the scene palette lives in
  `THEMES` in `app.js`.

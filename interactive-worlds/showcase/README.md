# Showcase

A single-page interactive showpiece: a real-time Three.js scene wrapped in the
Beautiful UI design system. No build step, no framework.

## Open it

Double-click `index.html`, or serve the folder:

```sh
python3 -m http.server 8080
# → http://localhost:8080
```

Three.js (r187) loads from the jsDelivr CDN via an import map, so the first
load needs a network connection. The module script is inlined in `index.html`
specifically so the page also works from `file://`.

## What's in it

- **Hero scene** — transmissive iridescent gem (MeshPhysicalMaterial), emissive
  core, custom fresnel-aura `ShaderMaterial`, four metallic satellites on
  tilted orbits, IBL from `RoomEnvironment` + PMREM, soft shadows, dust
  particles, OrbitControls with damping and auto-orbit.
- **Adaptive quality** — the live FPS readout feeds back into the renderer:
  three sustained seconds under 30 fps step pixel ratio down, then drop the
  shadow pass and swap the gem to a transmission-free material. A ten-second
  window above 55 fps steps quality back up, so transient stutters don't
  stick. The readout card reports the current tier.
- **Loading state** — an equalizer-bar loader sits in the hero until the
  first frame renders; a 12 s watchdog swaps it for a boot-error card if the
  CDN or WebGL never comes up.
- **Scroll depth** — the hero canvas drifts and dims as it leaves the
  viewport; the anatomy header and card grid fade up once on entry. Both are
  skipped or instant under `prefers-reduced-motion`.
- **Accessibility** — the canvas carries `role="img"` with a scene
  description; switches and swatches use `aria-checked` / `aria-pressed`;
  motion respects `prefers-reduced-motion`.
- **Control panel** — palette (design-system semantic colors), speed,
  auto-orbit, wireframe, camera reset, PNG snapshot (composited over the page
  background).
- **Anatomy cards** — live `renderer.info` readout, clickable design-token
  swatches (copy hex), the three easing curves with hover runners, type scale,
  keyboard shortcuts, and the aura GLSL.
- **Theming** — light default, dark toggle, persisted in `localStorage`,
  frozen-transition repaint per the design system.

## Controls

| Input | Action |
| --- | --- |
| Drag / scroll | Orbit / zoom |
| Click satellite or gem | Kick (pulse) |
| `Space` | Toggle auto-orbit |
| `P` | Cycle palette |
| `R` | Reset camera |
| `S` | Save PNG snapshot |
| `T` | Light / dark theme |

## Files

- `index.html` — markup + inlined scene/UI module
- `styles.css` — Beautiful UI tokens and components (light + dark)
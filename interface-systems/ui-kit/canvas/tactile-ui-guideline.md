> Snapshot exported from Doop canvas `c4ZFEpJzAN` guideline `tactile-ui` on 2026-12-16. The live canvas copy is authoritative.

# Tactile UI — extracted kit

Source: `interface-systems/ui-kit/index.html` (verbatim frames on the Reference page: Linen default, Paper, Blueprint, Graphite).
Coverage atlas: `HeroUI coverage — 148 components mapped` frame (id `YzJvQlZJgx`) on Components, backed by `interface-systems/ui-kit/hero-ui-coverage.md` + `.json` in the repo. Tactile is now the only colour kit on this canvas: the bookish v0.1 `--color-*` tokens were deleted at the user's request (its font families `--font-display/-sans/-mono` were kept). All Tactile names are prefixed; existing v0.1 frames are untouched unless restyled (Foundations 01 and Components 02 now are — see Pages).

## Pages
- Foundations (3 frames): `01 · Foundations — Six tokens, four materials` (live sheet; material looks switch via `data-doop-theme`), `02 · Components — Tactile kit in use`, and `Patterns — Recipes in use` (six composed recipes with implementation steps).
- Reference (4 frames): the verbatim gallery frames — Linen (default), Paper, Blueprint, Graphite.
- Components (161 frames): 7 numbered group frames + single-component main frames + `HeroUI coverage — 148 components mapped` atlas. The old Roadmap page was deleted; its 5 PARKED reservations are preserved below.

## Tokens (51)
Core six, default = Linen: `--ink #1d1c1a`, `--paper #ebe6dc`, `--line #3a352d`, `--accent #e5533d`, `--lift #ffffff`, `--rim rgba(255,255,255,.55)`. Themes `paper`/`blueprint`/`graphite` declared; switch a frame with `data-doop-theme="paper|blueprint|graphite"` on its <html>.
Derived: `--hover` ink 8%, `--hover-strong` 13%, `--hairline` 18%, `--hairline-soft` 10%, `--sep` 14%, `--pill` 8%, `--dock` paper 74% + lift, `--pop` 88%, `--card` 90%, `--toast-bg` ink 92%, `--scrim` ink 22%, `--accent-tint` accent 12%.
Presets: `--preset-{linen,paper,blueprint,graphite,walnut,sage,deep-sea,clay,denim,plum,mocha,terracotta}-{bg,fg}`.
Lifted: `--tactile-font-sans` (Inter…), `--tactile-font-mono`, radii dock22/pop16/sheet20/thumb11/material14, controls 32/28. Focus ring: `0 0 0 2px color-mix(in oklab, var(--accent) 80%, transparent)`.

## Components (153 Tactile-prefixed, mains on the Components page; plus 10 unused legacy v0.1 components)
Primitives: Icon Button (icon slot; state resting|on|cue|disabled), Pill, Logo, Swatch (paper/ink), Keycap, Scrubber, Gauge Button, Ring Button, Voice Pill, Pad, Typebox Input, Segmented Control (active 0|1|2), Rotation Button, Mode Tabs (active 0|1|2), Form Input (state resting|error), Select, Switch (state off|on), Tag (tone resting|accent|ink), Progress Bar (level 0|25|50|75|100), Tabs (active 0|1|2).
Patterns: Fold, Dock, Popover, Preset Thumb, Theme Look, Menu Item, Key Row, Token Tile, Material Tile, Spec Card, Toast, Palette Row, Section Head, Brand Row, Token Strip, Material Row, Look Grid, Menu, Shortcuts Card, Preset Grid, Pad Grid, Masthead, Contents Nav, Theme Picker Popover, Typebox Popover, Palette Groups, Motion Row, Voice Row.
Overlays/HUD: Sheet (format png|svg|pdf), Tour Card (try-state), HUD Node, Exam Badge, Palette, Top Pill (tutor|back), HUD Canvas, Canvas Bar, Scrim, Tour Step.

## Notes
- Icons 16×16 stroke 1.5 currentColor from the source ICO map; supply via the Icon Button `icon` slot.
- Springs: press 80ms/220ms `cubic-bezier(.3,1.6,.5,1)`; segmented 420ms 1.3 overshoot; fold 500ms; cue 1.6s infinite (only loop). Collapse under prefers-reduced-motion in code.
- Rule: no new hexes in Tactile work — derive from --ink/--paper/--accent in Oklab, or tokenise first.
- Open decisions (Roadmap > System gaps): status colours, display serif, spacing scale reuse, kit naming/replacement of v0.1, template.html extraction.

## Phase 1/2 checklist coverage
Phase 1 MVP core: tokens (Tactile colour/spacing/type/radii + --motion-* durations/easings + --elevation-* shadows), Box/Stack/Grid/Divider, Heading/Text, Icon, Button + Icon Button, Form Input (TextField), Checkbox/Radio/Switch, Select, Card, Tag/Badge, Dialog (Sheet), Alert + Toast.
Phase 2: every checklist category is covered by a Tactile component or a named equivalent — Accordion = Fold, CodeBlock (Kbd) = Keycap, CommandPalette = Palette, Backdrop (Scrim) = Scrim, BottomNav ≈ Dock (both exist), Modal = Dialog + Sheet, Chip = Tag/Pill, Slider ≈ Scrubber (generic Slider also built), List = List Row, Table/DataGrid = Table + Table Row. Remaining reservations: the 5 PARKED items only.

## Pages (grouped)
Components page is navigated through 7 numbered group frames (01 Primitives 54 cells, 02 Surfaces & Overlays 23 cells, 03 Navigation & Menus 19 cells, 04 Data Display 15 cells, 05 Feedback & Status 13 cells, 06 Tactile-specific 18 cells, 07 Foundations & Product Shell 20 cells = 162 live <doop-use> cells covering all 153 Tactile components; a few components repeat across groups). The 130 single-component main frames remain as the component library — deleting a main deletes its component and breaks every group cell instancing it, so do not remove them to save space.

## HeroUI coverage atlas (added 2026-12-16)
- Frame: `HeroUI coverage — 148 components mapped` (id `YzJvQlZJgx`) on Components; repo source of truth: `interface-systems/ui-kit/hero-ui-coverage.md` + `.json`.
- 148 HeroUI components mapped: **84 have · 14 partial · 50 missing**. Free tier: **73/73 covered; 0 gaps**. Remaining Free-tier partials: ToggleButtonGroup (multi-select not built) and ColorPicker (compose Color Area + Color Slider + Color Field + Color Swatch Picker).
- Partial = an analog exists; extend or alias it, do not duplicate. HeroUI PascalCase names are reference keys only — do not rename existing Tactile components or regroup the 131 mains.
- Missing is concentrated in specialist Pro sets: Charts 8, AI 19, Voice 5 (32 of 50); 18 others (all Pro).
- Legacy v0.1 components (Badge, Button, Callout, Card, filter-chip, Input, list-row, NavItem, tag, thematic-chip) have 0 instances and no main frame — retire candidates pending owner confirmation. Keep the `Tactile ` prefix on the live set.

## Phase 1 additions (2026-12-16 — 22 components)
Closed all 9 Free-tier HeroUI gaps and promoted 16 partials. New components: Close Button, Label, Description, Error Message, Checkbox Group, Fieldset, Input Group, Date Field, Range Calendar, Date Range Picker, Color Field, Color Area, Color Slider, Color Swatch Picker (all 01 Primitives); Scroll Shadow (02); Disclosure, Disclosure Group, Toolbar, Dropdown, List Box (03); Progress Circle, Tag Group (05). Group cell counts above updated; atlas refreshed.

## PARKED (preserved — Roadmap page deleted)
The 5 parked reservations survived only here after the Roadmap page (backlog, gaps, reserved frames) was removed from the canvas: Tactile Marquee Overlay (HUD selection rect standalone), Tactile Param Handle (HUD resize-handle SVG standalone), Tactile Swatch Button (dock composite: Icon Button + Swatch + Theme Picker), Tactile Sound Toggle (dock sound button synced with master voice pill), Tactile Gesture Dim (dock active-gesture dimming demo). Build on demand.

## Doop persisted-DOM rule — read before editing JS-heavy frames
- Doop persists the RENDERED DOM (post-script), not the source HTML. Any load-time generation (append/insertAdjacentHTML/cloneNode) duplicates on reload unless it is idempotent, and each save compounds it (8 -> 16 -> 32...). This caused the duplicate icons, motion rows, preset thumbs, pads and saved cells in the gallery frames.
- Rule: clear before generating — container.replaceChildren() (or remove existing injected nodes) at the top of every generator/injector. Never append into a container that may already hold stored nodes. In the gallery frames all five generators + the icon injector now do this.
- When editing such a frame, audit ALL generators (grep append / insertAdjacentHTML / createElement / cloneNode), not just the flagged one. Palette/toast/scrubbers were safe because they replaceChildren.
- Verify in the RENDERED DOM (inspect_frame counts/text, screenshot crops), never from stored HTML alone: stored 1x can render 2x, stored 2x can render 1x after a runtime clear.
- After a runtime-clear fix, bloated stored copies are harmless (cleared every load), and the next save persists a clean single set. Prefer runtime clears over regex-stripping nested generated markup.
- Component CSS has no global * reset: set box-sizing:border-box explicitly on width:100% + padding elements (Typebox spillover fix). Pseudo-element overlay layers need an explicit z-index against later siblings (HUD guide fix: z-index 4, below canvas-bar 5).
- Patching frame HTML from agent scripts: use split/join, not String.replace, for strings containing $ (replacement-pattern collapsing broke the icon injector once).

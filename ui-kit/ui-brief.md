# Tactile Spatial UI/UX & Interaction System Specification

## 1. Core Design Philosophy & Principles

1. **Zero-Chrome, Workspace-First Architecture**: The primary interactive viewport occupies `100%` of the screen (`position: fixed; inset: 0; overflow: hidden`). There are no static headers, sidebars, or status bars. All controls float as compact, self-contained islands inset `16px` from the viewport edges.
2. **Physicalized Paper & Ink Materiality**: Surfaces are modeled after physical card stock and pigment rather than flat digital panels. Every floating element is a frosted, translucent sheet derived from the active background (`--paper`) and foreground (`--ink`) tokens, framed by a `0.5px` hairline border, an inner `1px` top specular rim, and multi-layered ink-tinted shadows.
3. **Single-Token Oklab Color Derivation**: The entire UI uses **only 6 semantic CSS custom properties** (`--ink`, `--paper`, `--accent`, `--line`, `--lift`, `--rim`). Every hover state, border, active tint, scrim, disabled state, and drop shadow is computed dynamically via `color-mix(in oklab, ...)`. Because all contrast is relative to `--ink` and `--paper`, switching between warm, cool, high-contrast, and dark themes requires **zero theme-specific CSS overrides**.
4. **Unobtrusive, Context-Aware Chrome**: The interface actively yields to user focus:
   - **Active Workspace Auto-Dim**: While the user is actively dragging or manipulating content in the main viewport, the floating dock automatically dims to `38%` opacity so it never visually competes with the work.
   - **"Warm-Bar" Tooltip Pacing**: Tooltips have a `500ms` cold-start delay so casual cursor movement never triggers visual noise, but switch to `0ms` instant-scrubbing once the user lingers on the dock.
   - **Automatic Conflict Suppression**: Tooltips automatically hide if a popover menu is open, a toast notification is visible, or the user is actively interacting with the workspace.
   - **Progressive Disclosure Folds**: Secondary sub-actions remain hidden inside zero-width animated accordion folds until their parent mode toggle is activated.
5. **Multi-Sensory Tactility**: Every visual interaction is paired with spring-physics motion (overshoot cubic-beziers) and real-time procedural WebAudio synthesis (panned spatial ticks, musical confirmation intervals, directional undo/redo glides, and pitch-ratcheted scrubbers).

---

## 2. Color System & Material Palettes

### 2.1 Semantic Token Architecture
Define these 6 custom properties on the root application container (`#app`):

| Token | Role |
| :--- | :--- |
| `--ink` | Primary foreground, typography, icons, active segmented pill fill, tooltip surface |
| `--paper` | Primary viewport background, inverted text color on `--ink` or `--accent` surfaces |
| `--accent` | Active toggle state, primary CTA readiness, selection cages, focus rings, active indicators |
| `--line` | Subtle structural lines and secondary workspace guides |
| `--lift` | Pure highlight mixer (`#ffffff`) blended with `--paper` in `oklab` to elevate floating surfaces |
| `--rim` | Specular top inner-border highlight (`rgba(255,255,255, alpha)`) |

### 2.2 Built-In Material Palettes ("Themes")
Theme changes cross-fade smoothly across the entire application via `transition: background-color .4s ease, color .4s ease`.

| Theme Name | `--ink` | `--paper` | `--line` | `--accent` | `--lift` | `--rim` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Linen** *(Default Warm)* | `#1d1c1a` | `#ebe6dc` | `#3a352d` | `#e5533d` | `#ffffff` | `rgba(255,255,255,.55)` |
| **Paper** *(Cool Neutral)* | `#202020` | `#e8e5e8` | `#2c2c2c` | `#e5533d` | `#ffffff` | `rgba(255,255,255,.55)` |
| **Blueprint** *(Technical)* | `#eef4ff` | `#1d3f8c` | `#9ab4ea` | `#ffd166` | `#ffffff` | `rgba(255,255,255,.14)` |
| **Graphite** *(Dark Mode)* | `#ebe8e1` | `#1b1b1d` | `#ebe8e1` | `#ff7a59` | `#ffffff` | `rgba(255,255,255,.09)` |

### 2.3 Oklab Surface & State Recipes
Construct all UI surfaces and interaction states using these exact `color-mix(in oklab, ...)` formulas:

*   **Floating Dock Surface**: `color-mix(in oklab, var(--paper) 74%, var(--lift))` + `backdrop-filter: blur(18px) saturate(1.5)`
*   **Popover Surface**: `color-mix(in oklab, var(--paper) 88%, var(--lift))` + `backdrop-filter: blur(18px) saturate(1.5)`
*   **Modal Dialog & Coachmark Card Surface**: `color-mix(in oklab, var(--paper) 90%, var(--lift))` + `backdrop-filter: blur(18px) saturate(1.5)`
*   **Toast Notification Surface**: `color-mix(in oklab, var(--ink) 92%, transparent)` (Text: `var(--paper)`)
*   **Modal Backdrop Scrim**: `color-mix(in oklab, var(--ink) 22%, transparent)` + `backdrop-filter: blur(6px)`
*   **Surface Elevation Shadow & Hairline Stack (Floating Dock)**:
    ```css
    box-shadow:
      0 0 0 .5px color-mix(in oklab, var(--ink) 18%, transparent),
      inset 0 1px 0 0 var(--rim),
      0 14px 34px -16px color-mix(in oklab, var(--ink) 50%, transparent),
      0 2px 6px -2px color-mix(in oklab, var(--ink) 14%, transparent);
    ```
*   **Surface Elevation Shadow & Hairline Stack (Popovers)**:
    ```css
    box-shadow:
      0 0 0 .5px color-mix(in oklab, var(--ink) 18%, transparent),
      inset 0 1px 0 0 var(--rim),
      0 22px 48px -18px color-mix(in oklab, var(--ink) 55%, transparent);
    ```
*   **Button Hover Fill**: `color-mix(in oklab, var(--ink) 8%, transparent)`
*   **Button Active Toggle Fill (`.is-on`)**: `color: var(--accent); background: color-mix(in oklab, var(--accent) 12%, transparent)`
*   **Vertical Dock Divider (`.sep`)**: `color-mix(in oklab, var(--ink) 14%, transparent)`
*   **Subtle Pill Button Fill (`.pill`)**: `color-mix(in oklab, var(--ink) 8%, transparent)` (Hover: `13%`)

---

## 3. Typography & Iconography

### 3.1 Font Stacks
*   **Primary UI Sans**:
    ```css
    font-family: ui-sans-serif, system-ui, -apple-system, "SF Pro Text", "Inter", "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    ```
*   **Monospace (Shortcuts, Numeric Readouts, Metadata)**:
    ```css
    font-family: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, monospace;
    font-variant-numeric: tabular-nums;
    ```

### 3.2 Typographic Scale
| Element | Size | Weight | Tracking / Line-Height | Opacity / Color |
| :--- | :--- | :--- | :--- | :--- |
| **Coachmark Title (`h3`)** | `15px` | `600` | `-0.005em` / `1.25` | `100% --ink` |
| **Popover Text Input** | `16px` | `600` | `0.06em` / `1.0` (Uppercase) | `100% --ink` |
| **Menu Item / Shortcut Row** | `12.5px` | `500` | `normal` / `1.4` | `100% --ink` |
| **Coachmark Body (`p`)** | `12.5px` | `400` | `normal` / `1.55` | `78% --ink` |
| **Action Pill Button (`.pill`)** | `12.5px` | `500` | `normal` / `1.0` | `100% --ink` |
| **Top-Right Pill / Toast / Readout** | `12px` | `500`–`600` | `0.01em` (`-0.02em` mono) | `80%`–`100%` |
| **Tooltip (`.tip`)** | `11.5px` | `500` | `0.01em` / `1.0` | `var(--paper)` |
| **Popover Section Header** | `11px` | `600` | `0.08em` (Uppercase) | `50% --ink` |
| **Swatch Label / Helper Note** | `11px` | `400`–`500` | `normal` | `55%`–`62% --ink` |
| **Inline `<kbd>` / Step Counter** | `10.5px` | `500`–`600` | `0.07em` (Counter) | `45%`–`55%` |

### 3.3 Iconography Standards
*   All dock icons use a `16×16` viewBox (`width: 16px; height: 16px; display: block`).
*   Stroke attributes: `fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"`.
*   Contrast-split icons combine a `1.5px` stroked outer silhouette with a `fill="currentColor" stroke="none"` inner path.

---

## 4. Spatial Architecture & Floating Chrome

### 4.1 Top-Left Brand Badge (`.logo`)
*   **Position**: `position: absolute; left: 16px; top: 16px; z-index: 6; border-radius: 50%; line-height: 0`.
*   **Dimensions**: `28px × 28px` circular mark.
*   **Physics**:
    *   `transition: transform .22s cubic-bezier(.3, 1.6, .5, 1), opacity .3s ease;`
    *   `@media (hover:hover) { .logo:hover { transform: scale(1.08); } }`
    *   `.logo:active { transform: scale(.94); }`
    *   `.logo:focus-visible { box-shadow: 0 0 0 2px var(--paper), 0 0 0 4px var(--accent); }`

### 4.2 Top-Right Contextual Pills (`.tutor` & `.back`)
Both buttons occupy the same top-right coordinates (`position: absolute; right: 16px; top: 16px; z-index: 6; height: 30px; border-radius: 999px`) and swap visibility depending on whether the user is in the default view or an isolated sub-view.

*   **Secondary Utility Trigger (`.tutor`)**:
    *   `padding: 0 13px; font-size: 12px; font-weight: 600; letter-spacing: .01em`.
    *   Resting: `color: color-mix(in oklab, var(--ink) 66%, transparent); background: color-mix(in oklab, var(--ink) 6%, transparent)`.
    *   Hover / Focus-visible: `color: var(--ink); background: color-mix(in oklab, var(--ink) 12%, transparent)`.
    *   Active: `transform: scale(.96)`.
    *   Dismissed State (`.is-away`): `opacity: 0; transform: translateY(-6px); pointer-events: none` (`transition: opacity .25s ease, transform .35s cubic-bezier(.32, .72, 0, 1)`).
*   **Sub-View Return Pill (`.back`)**:
    *   `padding: 0 9px 0 10px; display: flex; align-items: center; gap: 6px`.
    *   Contains a `13×13px` left-chevron SVG, `"Back"` label, and `<kbd>esc</kbd>`.
    *   Hidden by default (`opacity: 0; transform: translateY(-6px); pointer-events: none`).
    *   Active State (`.is-on`): Enters with a `0.25s` transition delay on opacity and transform so the primary dock finishes fading out before the return pill appears.

### 4.3 Bottom-Center Floating Dock (`.bar`)
*   **Position & Box Model**:
    ```css
    position: absolute; left: 50%; bottom: 16px; z-index: 5;
    display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 2px;
    width: max-content; max-width: calc(100% - 24px);
    padding: 5px; border-radius: 22px;
    transform: translateX(-50%);
    ```
*   **Initial Boot Entrance (`@keyframes rise`)**:
    *   `animation: rise .8s cubic-bezier(.2, .9, .25, 1) .45s backwards;`
    *   `from { opacity: 0; transform: translate(-50%, 16px) scale(.96); }`
    *   `to { opacity: 1; transform: translate(-50%, 0) scale(1); }`
*   **Active Interaction Auto-Dim**:
    *   While a pointer drag is active in the workspace, apply `.is-active-gesture` to `.bar`.
    *   `.bar.is-active-gesture:not(:hover) { opacity: .38; }` (`transition: opacity .35s ease`).
*   **Responsive Wrapping (`@media (max-width: 700px)`)**:
    *   `max-width: calc(100vw - 16px); row-gap: 2px;`
    *   Toast bottom offset shifts from `74px` to `128px` to stay above the wrapped two-row dock.

---

## 5. Dock Micro-Components & Button Physics

### 5.1 Standard Icon Button (`.btn`)
*   **Geometry**: `width: 32px; height: 32px; flex: none; display: grid; place-items: center; border-radius: 999px; border: 0; padding: 0; background: transparent`.
*   **Transitions**:
    ```css
    transition:
      background-color .16s ease,
      color .2s ease,
      opacity .2s ease,
      transform .22s cubic-bezier(.3, 1.6, .5, 1);
    ```
*   **Micro-Interactions**:
    *   **Hover**: `background: color-mix(in oklab, var(--ink) 8%, transparent)` (inside `@media (hover:hover)`).
    *   **Active (Press)**: `transform: scale(.88); transition-duration: .08s;` (compresses in `80ms`, rebounds with a `.22s` spring overshoot).
    *   **Focus-Visible**: `box-shadow: 0 0 0 2px color-mix(in oklab, var(--accent) 80%, transparent)`.
    *   **Disabled**: `opacity: .3; cursor: default; background: transparent` (suppresses active scale).
    *   **Toggled On (`.is-on`)**: `color: var(--accent); background: color-mix(in oklab, var(--accent) 12%, transparent)`.
    *   **Guided Attention Pulse (`.is-cue`)**:
        ```css
        animation: cue 1.6s ease-in-out infinite;
        @keyframes cue {
          0%, 100% {
            box-shadow: inset 0 0 0 1.5px color-mix(in oklab, var(--accent) 85%, transparent),
                        0 0 0 0 color-mix(in oklab, var(--accent) 30%, transparent);
          }
          50% {
            box-shadow: inset 0 0 0 1.5px color-mix(in oklab, var(--accent) 85%, transparent),
                        0 0 0 5px color-mix(in oklab, var(--accent) 0%, transparent);
          }
        }
        ```

### 5.2 Sliding-Pill Segmented Control (`.seg` & `.seg-ind`)
*   **Container (`.seg`)**: `position: relative; display: flex; gap: 2px;` with `role="radiogroup"`.
*   **Floating Pill Indicator (`.seg-ind`)**:
    *   `position: absolute; left: 0; top: 0; width: 32px; height: 32px; border-radius: 999px; pointer-events: none; z-index: 0`.
    *   `transition: transform .42s cubic-bezier(.3, 1.3, .4, 1), opacity .2s ease;`
    *   When option `i` (`0`, `1`, `2`) is selected, set `transform: translateX(${i * 34}px)` (`32px` button + `2px` gap).
    *   Inner `<span>`: `position: absolute; inset: 0; border-radius: inherit; background: var(--ink); box-shadow: 0 1px 2px color-mix(in oklab, var(--ink) 35%, transparent), inset 0 1px 0 color-mix(in oklab, var(--paper) 18%, transparent)`.
*   **Segment Buttons**: `z-index: 1`. When `[aria-checked="true"]`, set `color: var(--paper); background: transparent`.

### 5.3 Progressive Disclosure Accordion Fold (`.fold` & `.fold2`)
Used to smoothly reveal contextual sub-buttons adjacent to a parent mode toggle.
*   **Collapsed State**:
    ```css
    display: flex; gap: 2px; width: 0; margin-left: -2px;
    opacity: 0; pointer-events: none; overflow: visible;
    transition:
      width .5s cubic-bezier(.32, .72, 0, 1),
      margin-left .5s cubic-bezier(.32, .72, 0, 1),
      opacity .16s ease;
    ```
*   **Expanded State (`.is-open`)**:
    ```css
    width: 32px; /* 66px for .fold2 holding 2 buttons + 2px gap */
    margin-left: 0; opacity: 1; pointer-events: auto;
    transition-delay: 0s, 0s, .14s;
    transition-duration: .5s, .5s, .28s;
    ```
    *Asymmetric Choreography*: When opening, width expands immediately over `500ms` while opacity waits `140ms` before fading in over `280ms`. When closing, opacity drops immediately in `160ms` while the width collapses over `500ms`.

### 5.4 Dynamic & Stateful Button Internals
*   **Accumulating Rotation Icon**: For directional step buttons, accumulate rotation on an integer counter (`rot += 90`) rather than wrapping back to `0deg`, and apply `transform: rotate(${-rot}deg)` with `transition: transform .5s cubic-bezier(.3, 1.2, .4, 1)`.
*   **State-Parameterized SVG Icon**: Bind internal SVG geometry attributes (such as a `<rect>`'s `height` and `y` position) directly to the underlying numeric parameter so the button icon itself serves as a live miniature gauge.
*   **Circular Perimeter Progress Ring (`.ring`)**:
    *   Overlay a `32×32px` SVG on any time-based action button (`position: absolute; inset: 0; pointer-events: none; transform: rotate(-90deg)`).
    *   Include `<circle cx="16" cy="16" r="15" stroke-dasharray="94.2" stroke-dashoffset="94.2" stroke-width="1.5" stroke-linecap="round"/>`.
    *   Update `stroke-dashoffset` each frame (`94.2 * (1 - progress)`) to turn the button's outer rim into a radial progress bar.
*   **Inline Scrubber Readout (`.speed`)**:
    *   `width: calc(5.5ch + 14px); height: 32px; cursor: ew-resize`, tabular monospace.
    *   Re-mount the inner `<span>` whenever the value changes to trigger `@keyframes fade` (`from { opacity: 0; transform: translateY(3px) }` over `.18s ease`).
*   **Two-Tone Theme Swatch (`.swatch`)**:
    *   A `16×16px` circle (`30×30px` inside the theme picker) filled with `var(--sw-p)` (background token) and an inner border `inset 0 0 0 1px color-mix(in oklab, var(--sw-i) 40%, transparent)`.
    *   Uses a `::after` pseudo-element (`position: absolute; inset: 27%; background: var(--sw-i); border-radius: 999px 999px 999px 35%`) to render a signature teardrop/petal foreground mark inside the circle.

---

## 6. "Warm-Bar" Tooltip System (`.tip`)

### 6.1 Visual & Structural Spec
*   **Placement**: `position: absolute; left: 50%; bottom: calc(100% + 11px); z-index: 2; pointer-events: none; white-space: nowrap`.
*   **Layout**: `display: flex; align-items: center; gap: 7px; padding: 5px 8px; border-radius: 7px`.
*   **Colors & Shadow**: `color: var(--paper); background: var(--ink); box-shadow: 0 6px 18px -6px rgba(0,0,0,.4)`.
*   **Internal Content Hierarchy**:
    *   Primary Action Name: `11.5px`, `font-weight: 500`.
    *   Optional Clarifier (`<em>`): `font-style: normal; opacity: .6; font-weight: 400`.
    *   Keyboard Shortcut (`<kbd>`): `font-size: 10.5px; opacity: .55`.

### 6.2 Motion & "Warm-Bar" Timing State Machine
*   **Resting Hidden State**: `opacity: 0; transform: translate(-50%, 4px) scale(.96); transition: opacity .12s ease, transform .18s cubic-bezier(.2, .9, .3, 1);`
*   **Cold Hover State**: `.btn:hover .tip, .btn:focus-visible .tip { opacity: 1; transform: translate(-50%, 0) scale(1); transition-delay: .5s; }`
*   **Warm Hover State**: On the first `pointerover` on `.bar`, start a `600ms` timer that sets `bar.dataset.warm = "1"`.
    ```css
    .bar[data-warm] .btn:hover .tip,
    .bar[data-warm] .btn:focus-visible .tip {
      transition-delay: 0s;
    }
    ```
*   **Automatic Suppression Rules**:
    ```css
    .bar.has-menu .tip,
    .bar.is-active-gesture .tip,
    .bar.has-toast .btn:hover .tip {
      display: none;
    }
    @media (hover:none) { .tip { display: none; } }
    ```

---

## 7. Popover Menus & Staggered Grids (`.pop`)

### 7.1 Positioning & Entrance Physics
*   Anchored inside `<span class="anchor">` (`position: relative; display: flex`).
*   **Base Centered Popover (`.pop`)**: `position: absolute; left: 50%; bottom: calc(100% + 14px); z-index: 3; padding: 6px; border-radius: 16px; transform: translateX(-50%); transform-origin: 50% 100%`.
*   **Edge-Aligned Modifiers**:
    *   Start-Aligned (`.pop-start`): `left: -6px; transform: none; transform-origin: 0 100%`.
    *   End-Aligned (`.pop-end`): `left: auto; right: -6px; transform: none; transform-origin: 100% 100%`.
*   **Spring Overshoot Entrance (`@keyframes pop`)**:
    *   `animation: pop .26s cubic-bezier(.2, 1, .3, 1.15) backwards;`
    *   `from { opacity: 0; transform: translate(-50%, 6px) scale(.94); }`
    *   `to { opacity: 1; transform: translate(-50%, 0) scale(1); }`

### 7.2 Popover Archetypes
1.  **Staggered Preset Grid with User Collection**:
    *   Grid: `display: grid; grid-template-columns: repeat(6, 44px); gap: 2px`.
    *   Cell Button (`.thumb`): `width: 44px; height: 44px; border-radius: 11px; display: grid; place-items: center`.
    *   Staggered Cascade: Each cell `i` receives `style="animation-delay: ${i * 14}ms"` using `@keyframes in` (`0.3s cubic-bezier(.2, .9, .3, 1) backwards` from `opacity: 0; scale(.8)`).
    *   User-Saved Tray (`.mine`): Separated by `margin-top: 6px; padding-top: 6px; border-top: 1px solid color-mix(in oklab, var(--ink) 9%, transparent)`.
    *   Deletable User Cell (`.mine-cell`): `position: relative`. Reveals a corner delete button (`.x-btn`: `18×18px` circle at `top: -4px; right: -4px`, `background: var(--ink); color: var(--paper)`) on `:hover` or `:focus-within`, scaling from `scale(.6)` to `scale(1)` with `cubic-bezier(.3, 1.6, .5, 1)` and turning `var(--accent)` on direct hover.
    *   Save-Current-State Cell (`.add-cell`): `color: color-mix(in oklab, var(--ink) 45%, transparent); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--ink) 11%, transparent)`.
2.  **Live-Preview Text Input Popover (`.typebox`)**:
    *   Dimensions: `width: 248px; padding: 8px`.
    *   Input Field: `width: 100%; height: 38px; padding: 0 12px; border-radius: 11px; background: color-mix(in oklab, var(--ink) 7%, transparent); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--ink) 8%, transparent); caret-color: var(--accent)`.
    *   Input Focus: `box-shadow: inset 0 0 0 1.5px color-mix(in oklab, var(--accent) 85%, transparent); background: color-mix(in oklab, var(--ink) 4%, transparent)`.
    *   Footer Helper (`.type-note`): `display: flex; justify-content: space-between; padding: 8px 4px 2px; font-size: 11px; opacity: .55` (left: valid syntax hint; right: `↵ to set`).
    *   **Non-Destructive Live Preview Pattern**: Opening the popover captures an undo snapshot. Every keystroke immediately updates the main workspace in real time. Pressing `Enter` commits the undo snapshot and closes the popover.
3.  **Theme Swatch Selector (`.looks`)**:
    *   Grid: `display: grid; grid-template-columns: repeat(4, 72px); gap: 2px`.
    *   Option Card (`.look`): `display: grid; justify-items: center; gap: 6px; padding: 9px 0 7px; border-radius: 12px`, staggered by `i * 18ms`.
    *   Hover scales the `30×30px` `.swatch` to `scale(1.08)` with `cubic-bezier(.3, 1.6, .5, 1)`.
    *   Selected (`[aria-checked="true"]`): Label opacity rises from `.62` to `1`; swatch gets `box-shadow: 0 0 0 2px var(--paper), 0 0 0 3.5px var(--accent)`.
4.  **Vertical Command Menu (`.menu`)**:
    *   `min-width: 176px; display: flex; flex-direction: column`.
    *   Item (`.item`): `display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 8px 10px; border-radius: 10px; font-size: 12.5px; font-weight: 500`.
    *   Separator (`.item-sep`): `height: .5px; margin: 4px 8px; background: color-mix(in oklab, var(--ink) 12%, transparent)`.
5.  **Keyboard Shortcut Inspector (`.keys`)**:
    *   `width: 304px; padding: 12px 14px 10px; max-height: min(560px, calc(100vh - 110px)); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin`.
    *   Row (`.key-row`): `display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 5px 0; font-size: 12.5px`, separated by `.5px solid color-mix(in oklab, var(--ink) 10%, transparent)`.
    *   Tactile Keycaps (`.kbds kbd`):
        ```css
        padding: 2px 6px; border-radius: 5px; line-height: 1.4; font-size: 11.5px;
        background: color-mix(in oklab, var(--ink) 7%, transparent);
        box-shadow: inset 0 -1px 0 color-mix(in oklab, var(--ink) 12%, transparent);
        ```

---

## 8. Toast Notification System (`.toast`)

*   **Geometry & Placement**:
    ```css
    position: absolute; left: 50%; bottom: 74px; z-index: 9; pointer-events: none;
    padding: 7px 13px; border-radius: 999px;
    max-width: calc(100% - 32px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    color: var(--paper); background: color-mix(in oklab, var(--ink) 92%, transparent);
    box-shadow: 0 10px 26px -10px color-mix(in oklab, var(--ink) 60%, transparent);
    ```
*   **Entrance & Exit Physics**:
    *   Resting hidden: `opacity: 0; transform: translate(-50%, 8px) scale(.96)`.
    *   Visible (`.show`): `opacity: 1; transform: translate(-50%, 0) scale(1)`.
    *   `transition: opacity .22s ease, transform .32s cubic-bezier(.2, .9, .3, 1.25)`.
*   **In-Place Retrigger Choreography**:
    *   When a new toast fires while `.toast.show` is already visible, replace the inner `<span>` DOM node with a new `<span>` (`animation: fade .22s ease both` from `opacity: 0; translateY(3px)`). The pill stays anchored and smoothly morphs its width while the new text slides upward into place.
    *   Simultaneously add `.has-toast` to `.bar` (to suppress tooltips) and update an off-screen `<div class="sr" aria-live="polite">` for screen readers. Auto-dismiss after `1900ms`.

---

## 9. Modal Sheet Dialog (`.scrim` & `.sheet`)

*   **Backdrop Scrim (`.scrim`)**:
    *   `position: absolute; inset: 0; z-index: 8; display: grid; place-items: center; padding: 24px`.
    *   `background: color-mix(in oklab, var(--ink) 22%, transparent); backdrop-filter: blur(6px); animation: fadein .25s ease backwards`.
    *   Clicking directly on `.scrim` closes the dialog.
*   **Sheet Card (`.sheet`)**:
    *   `width: min(460px, 100%); padding: 10px; border-radius: 20px`.
    *   `animation: sheetin .38s cubic-bezier(.2, 1, .3, 1.12) backwards` (`from { opacity: 0; transform: translateY(14px) scale(.95); }`).
*   **Internal Anatomy**:
    1.  **Primary Preview Container**: `display: block; width: 100%; max-height: 52vh; object-fit: contain; border-radius: 12px; background: var(--paper); box-shadow: 0 0 0 .5px color-mix(in oklab, var(--ink) 14%, transparent)`.
    2.  **Segmented Sub-Option Bar (`.sheet-modes`)**: `display: flex; gap: 2px; margin: 10px 2px 0; padding: 3px; border-radius: 999px; width: max-content; background: color-mix(in oklab, var(--ink) 7%, transparent)`.
        *   Each `.mode` pill (`height: 26px; padding: 0 12px; border-radius: 999px; font-size: 12px; opacity: .6`) transitions to `opacity: 1; background: color-mix(in oklab, var(--paper) 70%, var(--lift)); box-shadow: 0 1px 2px color-mix(in oklab, var(--ink) 18%, transparent)` when `[aria-checked="true"]`.
    3.  **Metadata & Action Footer (`.sheet-row`)**: `display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 2px 2px 6px; flex-wrap: wrap`.
        *   Left (`.sheet-name`): Monospace primary title (`12px`) stacked over a muted sans-serif subtitle (`11px`, `opacity: .55`, `max-width: 250px`).
        *   Right (`.sheet-actions`): Flex row (`gap: 6px`) of `.pill` buttons (`height: 32px; padding: 0 13px; border-radius: 999px`). Primary CTA (`.pill.is-primary`) uses `color: var(--paper); background: var(--ink)`.

---

## 10. Non-Modal Sandbox Onboarding Card (`.tour`)

### 10.1 "Safe Sandbox" Onboarding Flow
1.  **Workspace Snapshot**: Opening onboarding snapshots the user's current workspace state before starting Step 1.
2.  **Automatic Stage Preparation**: Entering each step automatically configures the workspace state so the user can immediately practice the highlighted interaction.
3.  **Live Action Detection**: Each step listens for real user actions on the workspace or dock (`want: [...]`) while simultaneously pulsing the relevant dock button via `.is-cue`.
4.  **Non-Blocking Completion Reward**: Completing the step's action flips the status indicator from a muted `"Try it"` to an `--accent` `"Done"` and illuminates the `"Next"` button in `--accent`, while still allowing users to freely click `"Next"` or `"Back"` at any time.
5.  **State Restoration**: Closing the onboarding card at any point restores the user's pre-onboarding snapshot and displays a confirmation toast.

### 10.2 Card Layout & Styling
*   **Position**: `position: absolute; right: 16px; top: 16px; z-index: 7; width: 280px; padding: 12px 14px 14px; border-radius: 18px`.
    *   On screens `<= 759px`: `left: 16px; right: 16px; width: auto`.
*   **Card Entrance (`@keyframes tourin`)**: `0.4s cubic-bezier(.2, .9, .25, 1) both` from `opacity: 0; transform: translateY(-8px) scale(.97)`.
*   **Step Content Transition (`@keyframes tourstep`)**: `0.3s cubic-bezier(.2, .9, .3, 1) both` from `opacity: 0; transform: translateY(4px)`.
*   **Footer Controls (`.tour-foot`)**:
    *   `display: flex; align-items: center; gap: 6px; margin-top: 13px`.
    *   **Interactive Status Badge (`.tour-try`)**: `margin-right: auto; display: flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 500; color: color-mix(in oklab, var(--ink) 48%, transparent)`. Transitions to `color: var(--accent)` when `.is-done`.
    *   **Navigation Pills (`.tour-btn`)**: `height: 28px; padding: 0 12px; border-radius: 999px; font-size: 12px; font-weight: 600`.
        *   Secondary (`Back`): `color: var(--ink); background: color-mix(in oklab, var(--ink) 7%, transparent)`.
        *   Primary (`Next` / `.is-main`): `color: var(--paper); background: var(--ink)`.
        *   Primary Completed (`.is-main.is-ready`): `background: var(--accent); color: var(--paper)`.

---

## 11. Viewport HUD Overlays & Direct-Manipulation Gizmos

Layer a full-viewport `<svg class="overlay">` (`position: absolute; inset: 0; pointer-events: none`) above the primary workspace to render crisp vector gizmos synced to `--accent`:

1.  **Reference Guides**: `1.5px` `--accent` lines with `stroke-dasharray="5 5"` and `opacity="0.85"`.
2.  **Marquee Selection Box**: `<rect>` with `fill="var(--accent)" fill-opacity="0.07" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="5 4"`.
3.  **Selection Bounding Cage**:
    *   Primary boundary: `stroke="var(--accent)" stroke-width="1.5" stroke-linejoin="round" fill="var(--accent)" fill-opacity="0.07"`.
    *   Secondary projected boundary (when applicable): `stroke-dasharray="3 4" stroke-opacity="0.5"`.
4.  **Pinned Corner Action Badge (`.exam`)**:
    *   A `26×26px` circular HTML button (`margin: -13px 0 0 -13px; border-radius: 50%; color: var(--accent); background: color-mix(in oklab, var(--paper) 86%, var(--lift)); box-shadow: 0 0 0 1.5px var(--accent), 0 4px 10px -4px color-mix(in oklab, var(--ink) 40%, transparent)`).
    *   Pinned dynamically via `transform: translate(${cornerX}px, ${cornerY}px)` to the top-left corner of the active selection cage.
5.  **Direct-Manipulation Parameter Handle**:
    *   Floats `16px` above the top-center of a selected element (`pointer-events: auto; cursor: ns-resize`).
    *   Consists of a `r="9"` circle (`fill="var(--accent)" stroke="#fff" stroke-width="2"`) containing up/down chevron paths and a floating numeric `<text>` readout (`y="-16"`, `font: 600 11px/1 ui-sans-serif`, `fill="var(--accent)"`, `stroke="var(--paper)"`, `stroke-width="3px"`, `paint-order="stroke"`).
6.  **Layered `Escape` Key Dismissal Hierarchy**:
    Pressing `Escape` peels back active UI states one layer at a time in strict priority order:
    `Exit Isolated Sub-View` -> `Close Modal Sheet` -> `Close Popover Menu` -> `Cancel Armed Tool` -> `Close Onboarding` -> `Clear Selection`.

---

## 12. Procedural WebAudio Sound Architecture

All UI and workspace feedback is synthesized in real time via the Web Audio API (`AudioContext({ latencyHint: 'interactive' })`) with zero external audio files.

### 12.1 Mastering & Spatial Signal Chain
*   **Stereo Panner**: Workspace interactions map their normalized horizontal coordinate `nx` (`0.0` to `1.0`) to stereo pan `(nx * 2 - 1) * 0.6`.
*   **Convolver Reverb Send**: Dry signals route in parallel through a `380Hz` highpass filter into a procedural stereo `ConvolverNode` (`1.7s` exponentially decaying low-passed noise impulse, wet gain `0.22`).
*   **Master Bus Compressor**: `DynamicsCompressorNode` (`threshold: -20dB`, `knee: 14dB`, `ratio: 3.5`, `attack: 0.003s`, `release: 0.18s`) into Master Gain (`0.6` default, smooth `40ms` exponential target ramp when muting/unmuting).
*   **Polyphony & Rate Limiting**: Cap simultaneous active voices at `32` and debounce rapid triggers per sound category using `performance.now()` timestamps.

### 12.2 Synthesized Voice Specifications
Musical pitches quantize to a 5-note **Pentatonic Scale** (`[0, 2, 4, 7, 9]` semitones above a `220Hz` root), indexed by normalized 2D viewport coordinates `step = Math.round(nx * 6 + ny * 4)`.

| Sound Event | Gate | Synthesis Recipe |
| :--- | :--- | :--- |
| **Primary Add / Commit (`pluck`)** | `16ms` | Layered `sine` at `f` (peak `0.2`, `3ms` attack, `550ms` decay) + `sine` overtone at `f * 4.07` (peak `0.045`, `75ms` decay) + `triangle` at `f * 2` (peak `0.028`, `180ms` decay) + `2900Hz` bandpass noise burst (`12ms`). |
| **Primary Remove / Clear (`thud`)** | `16ms` | Pitch-dropping `sine` starting at `(f/2) * 1.35` and gliding exponentially to `(f/2) * 0.85` over `90ms` (peak `0.17`, `120ms` decay) + `950Hz` lowpass noise (`40ms`). |
| **Spatial Pointer Hover** | `40ms` | Ultra-subtle `5200Hz` highpass noise tick (`peak: 0.012`, `1.5ms` attack, `6ms` decay), stereo-panned to `pan * 0.5`. |
| **UI Button Tap (`tap`)** | `30ms` | Crisp `1650Hz` sine ping (`peak: 0.035`, `30ms` decay) + `3200Hz` highpass click (`8ms`). |
| **Mode Toggle On / Off** | — | Two-note pentatonic interval spaced `55ms` apart (`sine`, `peak: 0.045`): Ascending `[hz(7)*2, hz(9)*2]` for On; Descending `[hz(9)*2, hz(7)*2]` for Off. |
| **Undo / Redo** | — | `sine` glide (`100ms`) + `2400Hz` bandpass breath (`50ms`): Undo glides down `hz(9)*2 -> hz(5)*2` (panned `-0.15` left); Redo glides up `hz(5)*2 -> hz(9)*2` (panned `+0.15` right). |
| **Continuous Scrubber / Stepper (`notch`)** | `22ms` | Normalized value `t` (`0..1`) maps to `f = 620 * 2^(t * 1.6)`. Plays a `35ms` `sine` micro-glide (`f -> f * 0.92`) + `f * 2.2` bandpass click (`10ms`). |
| **Boundary / Disabled Action (`nope`)** | `120ms` | Double low `triangle` pulse at `hz(0)` (`50ms`) followed `75ms` later by `hz(0) * 0.94` (`60ms`). |

---

## 13. Accessibility & Reduced Motion

*   **Screen Reader Live Region**: Maintain an off-screen `.sr` element (`position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap` with `aria-live="polite"`) synced with every toast notification.
*   **ARIA Semantics**: Use `role="toolbar"` on `.bar`, `role="radiogroup"` and `role="radio"` with `aria-checked` on segmented controls and theme pickers, `role="dialog"` on modal sheets, and descriptive `aria-label` attributes on all icon-only buttons.
*   **Reduced Motion (`@media (prefers-reduced-motion: reduce)`)**:
    *   Disable all entrance, pop, stagger, and step keyframe animations (`animation: none !important`) across `.bar`, `.pop`, `.thumb`, `.look`, `.toast span`, `.scrim`, `.sheet`, `.tour`, and `.tour-step`.
    *   Replace infinite pulsing status indicators with a static `opacity: .7`.

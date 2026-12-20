# Context UI — design specification

The UI/UX system shared by **Hermes Context** (`hermes-context/desktop/plugin.js`) and the
redesigned **Token Lens** (`token-lens/desktop/plugin.js`, v0.4.0), both in
`Theblackcat98/hermes-context` @ `dd6590c`. It is a dark, dense instrument interface for
reading data — one neutral ink ramp, colour only where it encodes a category or a state,
half-pixel hairlines, two-tier dimming and colour/opacity motion in tenths of a second.

This document is the manual. The machine-readable values live in `tokens.json`; the
copy-paste kit is `tokens.css` + `context-ui.css` + `context-ui.js`; `starter.html` is a
working shell; `index.html` is the living specimen (`python3 build.py` regenerates it).

Everything in §6.1–§6.11 is ported from the two plugins. §6.12 documents the **derived
components** the kit adds for new apps — buttons beyond ghost, fields, dropdown menus,
selection controls, tabs, tables, feedback — built from the same tokens and live in
specimen §05 (`index.html`). `screenshots/` holds reference captures of the specimen.

---

## 1. Provenance & surface

| | Context | Token Lens |
| --- | --- | --- |
| Source | `hermes-context/desktop/plugin.js` (1,751 lines) | `token-lens/desktop/plugin.js` (1,354 lines) |
| Surface | Hermes Desktop / Webapp page `/hermes-context` | Hermes Desktop / Webapp page `/token-lens` |
| Renderer | plain ESM React `createElement`, no build step | same |
| Class prefix | `hc-` | `tl-` |
| Kit prefix | `cx-` | `cx-` |
| Version | repo @ `dd6590c` | v0.4.0 @ `dd6590c` |
| Heritage | OpenCode Desktop **Context** tab (MIT) | same language, own layout |

Both are **desktop-plugin pages**: they read host CSS variables, never set a sans font,
and rely on the host's sidebar/nav for chrome — the page itself is one 940 px column.
`hermes-context.json` and `token-lens.json` in this folder are per-source inventories.

Token Lens is not a different design. It is the same system with two additions: a window
chip group in the topbar, and an 11fr/9fr work grid at the top of the page.

---

## 2. Principles

1. **Instrument, not brochure.** Every pixel reports state. No hero art, no accent fills,
   no ornament that isn't data. The page is a gauge with a ledger underneath.
2. **One ink ramp.** `#e8e8ea → #66666e` on `#17171a` surfaces. Never pure white, never
   pure black. Four levels; hierarchy comes from size and opacity, and weight tops out
   at 600.
3. **Colour is identity.** Saturation belongs to categories and status only. Tiles are
   17 % tints of a hue mixed into the card, never solid colour fields. Accent, warn and
   danger are reserved for state.
4. **Hairlines hold it together.** `0.5px` rules at `#2a2a2f`; `1px` `#3a3a42` only for
   the dialog edge. Depth is card-vs-ground contrast, not shadow. The source plugins use
   one shadow (the dialog's); the kit adds one smaller popover elevation
   (`--cx-pop-shadow`, §6.12) for menus, popovers and toasts.
5. **Dim, don't move.** Hover and selection recede everything else (two-tier dimming).
   Nothing resizes, slides, or reflows as a result of pointer movement.
6. **Motion you feel.** Only colour, opacity, `filter` and small transforms animate (the
   5 px dialog settle, a −3 px menu entrance, a 5 px toast, a 12 px switch thumb).
   `0.12–0.18 s ease`; a 115 ms hover leave-grace so sweeps never flicker; one 180 ms
   dialog pop.

---

## 3. Colour

### 3.1 Token architecture — host bridge first

Every role reads the host app's CSS variable and falls back to a literal. That is what
makes the pages follow the host's dark/light theme for free. In the source the aliases
are `--hc-*` (Context) and `--tl-*` (Token Lens); the kit calls them `--cx-*`.

| Kit token (`--cx-`) | Host variable | Fallback (dark) | Role |
| --- | --- | --- | --- |
| `text` | `--ui-text-primary` | `#e8e8ea` | primary copy, row labels, hero numbers |
| `text2` | `--ui-text-secondary` | `#b9b9c0` | section titles, secondary numbers, evidence |
| `text3` | `--ui-text-tertiary` | `#8a8a93` | muted meta, axis labels, hint text, tertiary copy |
| `text4` | `--ui-text-quaternary` | `#66666e` | overlines, chevrons, dim metadata |
| `card` | `--ui-bg-secondary` → `--ui-bg-tertiary` | `#17171a` | rows, cards, treemap tray |
| `card2` | `--ui-bg-tertiary` → `--ui-bg-quaternary` | `#1d1d21` | bar tracks, rail track, pressed wells |
| `dialog` | `--ui-bg-card` → `--ui-bg-elevated` | `#141416` | dialog sheet |
| `line` | `--ui-stroke-tertiary` | `#2a2a2f` | all `0.5px` hairlines |
| `line2` | `--ui-stroke-secondary` | `#3a3a42` | dialog edge (`1px`), ring track, strong borders |
| `hover` | `--ui-control-hover-background` | `rgba(255,255,255,.06)` | hover fill |
| `active` | `--ui-control-active-background` | `rgba(255,255,255,.08)` | selected / on |
| `press` | `--ui-control-press-background` | `rgba(255,255,255,.12)` | press feedback |
| `accent` | `--ui-accent` | `#7c9cff` | focus ring, progress arc, soft-focus outline |
| `warn` | `--ui-yellow` | `#e2b341` | low cache hit, medium risk, estimates |
| `danger` | `--ui-red` | `#e5534b` | gauge ≥90 %, high risk, errors |
| `mono` | `--font-mono` | `ui-monospace, SFMono-Regular, Menlo, monospace` | raw viewer only |

Two non-variable colours: dialog backdrop `rgba(0,0,0,.55)` and the dialog shadow
`0 24px 64px rgba(0,0,0,.5)`.

**Rule:** never write a literal colour in a component. Write
`var(--ui-…, fallback)` (or the kit alias). A host theme swap must need zero edits.

### 3.2 Signal rules

- **accent** — focus outline, ring arc, the soft-focus outline Token Lens draws around
  the top finding's category tiles. Not used for fills, not for primary buttons (there
  are none — every button is a ghost button).
- **warn** — cache-hit rate below 50 %, `medium risk` tag text + 35 % border, dashed
  `est` tag, warn banner border (45 %).
- **danger** — Context gauge at ≥ 90 % used (ring stroke + `Over limit` text), `high
  risk` tag, danger banners (45 %), the dialog's shadow is neutral black.
- In a dark host theme `--ui-accent` can resolve near-white. Because there are no
  accent-filled controls, nothing washes out; the ring and focus outline still read.

### 3.3 Category palettes

Hues are assigned and stable — the same bucket always gets the same hue across rail,
treemap, bars, ledger and tape. `.cx-hue-<id>` custom properties exist in `tokens.css`.

**Context — 17 buckets** (`hermes-context`, setup 01–08 then session 09–16 + residual):

| id | label | hue | icon | group |
| --- | --- | --- | --- | --- |
| `baseline` | System | `hsl(215 28% 62%)` | sliders | setup |
| `guidance` | Runtime guidance | `hsl(258 34% 66%)` | shield | setup |
| `rules` | Project rules | `hsl(45 42% 58%)` | book | setup |
| `skills` | Skills | `hsl(38 58% 58%)` | cap | setup |
| `memory` | Memory | `hsl(172 45% 50%)` | stack | setup |
| `catalog` | Tool catalog | `hsl(232 48% 66%)` | list | setup |
| `mcp` | MCP instructions | `hsl(300 40% 62%)` | plug | setup |
| `env` | Environment | `hsl(210 10% 56%)` | globe | setup |
| `chat` | Messages | `hsl(210 55% 60%)` | bubble | session |
| `reasoning` | Thinking | `hsl(270 45% 65%)` | bulb | session |
| `shell` | Shell | `hsl(165 40% 50%)` | terminal | session |
| `files` | Files | `hsl(28 45% 58%)` | file | session |
| `codemode` | Code Mode | `hsl(200 50% 58%)` | code | session |
| `subagents` | Subagents | `hsl(250 45% 64%)` | branch | session |
| `web` | Web | `hsl(190 50% 58%)` | globe | session |
| `tools` | Other tools | `hsl(345 45% 62%)` | dots | session |
| `unattributed` | Unattributed | `hsl(220 8% 55%)` | dots | residual |
| `__small` | Other / Setup | `hsl(220 10% 60%)` | dots | folded |

The folded tile is called **Setup** when every folded bucket is a setup bucket, else
**Other**.

**Token Lens — 12 categories** (v0.4):

| id | label | hue | icon |
| --- | --- | --- | --- |
| `history.user` | History (user) | `hsl(215 60% 58%)` | bubble |
| `history.assistant` | History (assistant) | `hsl(195 55% 55%)` | bubble |
| `tool_results` | Tool results | `hsl(130 45% 50%)` | terminal |
| `tool_schemas.mcp` | Tool schemas (MCP) | `hsl(270 50% 62%)` | plug |
| `tool_schemas.builtin` | Tool schemas (built-in) | `hsl(320 45% 60%)` | list |
| `system_prompt` | System prompt | `hsl(5 60% 58%)` | sliders |
| `skill_loading` | Skills | `hsl(45 70% 52%)` | cap |
| `memory` | Memory | `hsl(170 50% 45%)` | stack |
| `output` | Output | `hsl(95 40% 52%)` | code |
| `reasoning` | Reasoning | `hsl(240 35% 60%)` | bulb |
| `unattributed` | Unattributed | `hsl(220 8% 55%)` | dots |
| `other` | Other | `hsl(220 8% 45%)` | dots |

Note the two families disagree on purpose on `memory` and `reasoning` (172/45/50 and
270/45/65 in Context; 170/50/45 and 240/35/60 in Token Lens). Do not "fix" one from the
other; each plugin owns its assignment.

### 3.4 Surface recipes

| Recipe | Definition |
| --- | --- |
| Tile fill | `linear-gradient(rgba(255,255,255,.05), rgba(255,255,255,0) 60%), color-mix(in srgb, {hue} 17%, var(--cx-card))` |
| Tile fill, hover-dim | same sheen, `color-mix(in srgb, {hue} 10.5%, var(--cx-card))` |
| Tile fill, selection-dim | same sheen, `color-mix(in srgb, {hue} 7%, var(--cx-card))` |
| Tile border | `color-mix(in srgb, {hue} {24\|55\|80}%, transparent)` — rest / focused / selected |
| Unattributed tile | `repeating-linear-gradient(45deg, {hue} 0 1px, transparent 1px 5px)` layered over the tile fill |
| Ledger bar (unattributed) | same hatch, 4 px pitch: `repeating-linear-gradient(45deg, {hue} 0 1px, transparent 1px 4px)` |
| Estimate hatch (stacked bars) | `repeating-linear-gradient(45deg, rgba(128,128,128,.35) 0 1px, transparent 1px 5px)` |
| Dot grid | `radial-gradient(color-mix(in srgb, currentColor 11%, transparent) 1px, transparent 1px)` at `9px 9px`, centred |
| Tray | `background: var(--cx-card); border: .5px solid var(--cx-line); border-radius: 7px; padding: 3px` |
| Soft focus (Token Lens) | `inset 0 0 0 1.5px color-mix(in srgb, var(--cx-accent) 70%, transparent)` on the top finding's category tiles |

The hatch is the vocabulary for "estimated / residual / no verbatim source": a striped
tint reads as *less trustworthy* than a flat tint without introducing another hue.

### 3.5 Dimming matrix

Two tiers, and **hover-dim wins over selection-dim** when both exist. Values are the
opacity of the non-hit elements.

| Element | rest | hover-dim | selection-dim | hit |
| --- | --- | --- | --- | --- |
| Treemap tile (content) | 1 | `.62` | `.42` | 1 |
| Treemap tile (fill mix) | 17 % | 10.5 % | 7 % | 17 % |
| Ledger row | 1 | `.70` | `.54` | 1 |
| Ledger row bar | 1 | track `.5` / fill `.62` | track `.4` / fill `.42` | fill → `--cx-text` |
| Ledger row icon | `.9` | `.70` | `.54` | 1 |
| Rail segment | `.9` | `.36` | `.28` | `--cx-text`, 1 |
| Chart bar | `.80` (peak `.96`) | `.30` | `.30` | `.96` |
| Tape segment (rest `.46`) | `.46` | `.22` when another is hovered | — | hover `.96`, selected 1 + text fill |

Hit elements flip to **inverse ink** (`--cx-text`), not to a brighter hue — for rail
segments, chart bars, ledger bars, tape segments.

---

## 4. Typography & numbers

### 4.1 Faces

- **Sans:** inherited from the host. The plugins never set `font-family` on the sans.
  `context-ui.css` does the same; `starter.html` is the only place that chooses a system
  stack for standalone use.
- **Mono:** `var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)` — used
  only by the raw text viewer (`<pre>`), the `d100%` readouts and the numeric helpers
  where tiny mono is needed.

### 4.2 Scale (base `13px / 1.35`; `12.5px` under 640 px)

| Role | Size | Weight | Tracking | Colour | Where |
| --- | --- | --- | --- | --- | --- |
| savings | 22 px | 600 | `-.02em` | text | Token Lens top-finding headline (`−40%/week`) |
| cache-big | 20 px | 600 | `-.02em` | text | Cache card percentage |
| hero | 16 px (15 mobile) | 500 | `-.02em` | text | Context header ring readout (`~26%`) |
| title | 15 px | 600 | `-.01em` | text | page topbar title |
| suggestion title | 14 px | 500 | `-.01em` | text | Token Lens finding title |
| tall tile pct | 14 px | 500 | `-.02em` | text | percentage inside a tall tile |
| row | 13 px | 400 | `-.01em` | text | ledger row labels; base copy |
| sub row | 12 px | 400 | 0 | text2 | expanded ledger children |
| section | 12 px | 400 | `-.01em` | text2 | `Context used`, group headers, evidence |
| button | 11 px | 400 | 0 | text3 | ghost buttons, Raw, close |
| meta | 11 px | 400 | 0 | text4 | topbar meta, tags' siblings, foot rows |
| tag | 10.5 px / 16 px line | 400 | 0 | text3 | ledger-grammar tags |
| axis | 10 px | 400 | 0 | text3 (right label text2) | chart axis |
| foot | 10 px | 400 | 0 | text4 | page counter line |

Rules: single-line labels ellipsize (`white-space: nowrap; overflow: hidden;
text-overflow: ellipsis`); numeric columns are fixed-width and right-aligned; every
figure carries `font-variant-numeric: tabular-nums` (`.cx-num`); nothing exceeds weight
600; headings never exceed 16 px inside the page.

### 4.3 Number formatting (`context-ui.js`)

| Helper | Behaviour | Example |
| --- | --- | --- |
| `fmtTok(n)` | ≥1e6 → `(n/1e6).toFixed(1 or 0)` + `M` (0 decimals at ≥10M); ≥1e4 → round `n/1e3` + `k`; ≥1e3 → one decimal + `k`; else integer | `4.2M`, `12M`, `99k`, `1.2k`, `213` |
| `fmtNum(n)` | same thresholds, `fmtTok`-style, keeps `M`/`k` | `265k`, `1M` |
| `fmtPct(frac)` | `frac*100`; if `0 < p < 1` returns `'<1%'`; else `Math.round(p)+'%'`, no space | `37%`, `<1%` |
| `fmtInt(n)` | `toLocaleString()` — grouped integers for counts, chars and raw token numbers | `24,344,867` |

### 4.4 Icons

Inline SVG, `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`,
`stroke-width="1.6"`, `stroke-linecap="round"`, `stroke-linejoin="round"`, rendered at
10–15 px (10 chevron in sub-rows, 11 chevron in rows/tags, 12 tile name / copy / nav,
13 row icon, 14 mini-tile / close). No icon assets, no icon font. Path data for all 22
icons is in `tokens.json → icons.paths` and rendered by `CX.icon(name, {size, color,
opacity})`. Category icons map 1:1 to the tables in §3.3:

`terminal · file · branch · code · bulb · bubble · cap · list · plug · globe · sliders ·
shield · book · stack · dots` plus UI glyphs `download · x · chev · chevl · copy` and the
two kit additions `search · check` (for fields, menus and check marks).

---

## 5. Layout & geometry

### 5.1 Page shell

```
.cx-root  max-width 940px · margin 0 auto · padding 16px 22px 80px (64 bottom in TL)
          font-size 13px · line-height 1.35 · color --cx-text
```

Order of blocks, both plugins:

| # | Context | Token Lens |
| --- | --- | --- |
| 1 | topbar: title + session `<select>` + meta | topbar: title + window chips + meta |
| 2 | (loading / error / empty status card) | recorder banner (if any) |
| 3 | hero header (ring, %, tokens, cache button) + actions (Raw, export) | hero header (total tokens, ring + cache hit %, calls, sessions) |
| 4 | 4 px compaction rail with auto-compact notch | 4 px proportional rail |
| 5 | — | 11fr / 9fr work grid: top finding + sibling findings \| “Where tokens go” treemap + category ledger |
| 6 | “Context used” treemap (96 px) | time series (stacked bars) |
| 7 | “Added over time” strip (Added / Total / Cache) | “By model” ledger |
| 8 | ledger: Session rows, then Setup & rules rows | — |
| 9 | footer meta line (gauge, estimator, counts) | — |

The page column never exceeds 940 px; the treemap and chart stretch to the column width.

### 5.2 Spacing & heights

| Token | Value |
| --- | --- |
| topbar gap / margin-bottom | `10px` / `10px` |
| section top margin | `16px` |
| section header row | height `22px`, margin-bottom `4px` |
| ledger group gap | `14px` |
| treemap tray padding | `3px`; tiles inset `2px` (2 px moats), tile padding `1px`, inner padding `6px 7px` |
| treemap height | `96px` (≥500 px wide) / `88px` |
| rail | frame `8px`, track `4px` at top `2px`, 1 px gaps, notch `1.5×8px` |
| chart | Context `44px`; Token Lens `72px` (56 px under 760 px); bars gap `2px` |
| ledger row | `28px` (`30px` touch) · padding `0 12px` (`0 9px`) · gap `8px` (`6px`) |
| row bar | `96×3px` (`52px` ≤640 px, hidden ≤420 px) |
| sub row | min-height `25px`, padding `2px 12px 4px 34px` (22 px left on mobile) |
| foot row | min-height `24px`, 11 px text3 |
| ghost button | height `24px`, padding `0 8px`, radius 4 · icon button `24×24` |
| select | padding `4px 8px`, 12 px, max-width `260px`, radius 6 |
| dialog | `min(1000px, 100%)` wide × `min(86vh, 760px)` tall (TL: `min(860px, 100%)`, auto height, `max-height min(84vh, 720px)`) |
| raw list | `270px` wide, right hairline, own scroll |

### 5.3 Radii, borders, elevation

| Radius | Used on |
| --- | --- |
| `3px` | chips, mode buttons, focus ring |
| `4px` | buttons, tags, tile inner, sub rows, cache button, raw items |
| `5px` | tile outer, nav buttons in the dialog |
| `6px` | select, cards, rows containers, status cards |
| `7px` | treemap tray |
| `10px` | dialog |
| `999px` | filter pills in the raw dialog |
| `1–2px` | bars, rail segments, tape segments, cache fill, row bars (1.5) |

Borders: `0.5px` hairline on cards, rows, tiles, status, tags, skeleton wells; `1px` on
the dialog (`--cx-line2`), the session select (line → line2 on hover), and raw-list
dividers. Focus: `2px solid var(--cx-accent)` with `outline-offset: 1px; border-radius: 3px`
on every focusable element.

Shadows: in the source plugins only `0 24px 64px rgba(0,0,0,.5)` under the dialog, plus
the inset soft-focus outline. The kit adds one lower elevation for floating overlays
(`--cx-pop-shadow: 0 12px 32px rgba(0,0,0,.35)`) used by `.cx-menu`, `.cx-popover` and
`.cx-toast` (§6.12). No other shadow exists.

### 5.4 Data-driven layout thresholds (`CX.THRESHOLDS`)

| Constant | Value | Meaning |
| --- | --- | --- |
| `foldShare` | `0.018` | buckets under 1.8 % of the total fold into one tile |
| `foldMinShare` | `0.008` | …and that folded tile only exists if the folded sum is ≥ 0.8 % |
| `railShare` | `0.0025` | rail segments under 0.25 % share are dropped |
| `unattributedShare` | `0.005` | residual bucket shown when ≥ 0.5 % of the total |
| tile `tall` | w ≥ 90, h ≥ 56 | renders 14 px pct + token count |
| tile `showVal` | w ≥ 48, h ≥ 42 | renders pct (and tok when tall) |
| tile `showName` | w ≥ `ceil(label.length × 7.2) + 34`, h ≥ 24 | renders icon + label |
| tile `mini` | not named, w ≥ 22, h ≥ 22 | icon only; icon + pct when w ≥ 46, h ≥ 58 |
| chart columns | 48 / 36 / 26 | bin count cap at width ≥ 520 / ≥ 380 / below |
| `mapH` | 96 / 88 | treemap height at width ≥ 500 / below |

Tile geometry: squarified treemap (Bruls–Huizing–van Wijk) on `(innerW, mapH)` where
`innerW = max(180, mapW − 6 − 1)`; `x+2, y+2, w−2, h−2`. `CX.layoutTreemap` and
`CX.buildMap` are the reference implementation (ported from the source).

### 5.5 Breakpoints

| Plugin | Breakpoint | Change |
| --- | --- | --- |
| Context | `≤640px` | root padding `12px 12px 64px`, base 12.5 px, meta goes full-width on its own row, hero 15 px, rows 30 px / 9 px padding / 6 px gap, row bar 52 px, tok 40 px, pct 34 px, `row hint` hidden, dialog becomes column layout, raw list 100 % wide max-height 38 %, dialog 92vh, backdrop padding 8 px, sub rows indent 22 px |
| Context | `≤420px` | row bar hidden; tile inner padding 5 px |
| Token Lens | `≤760px` | work grid → 1 column, gap 14 px, root padding `12px 12px 48px`, rows 30 px, bar 52 px, tok 52 px, chart 56 px |
| Token Lens | `≤420px` | row bar hidden; tile inner padding 5 px |

The kit (`context-ui.css`) implements the grid collapse at 760, the shell collapse at
640 and the 420 rules; a Token-Lens-shaped app that wants the 760 shell should copy
those two numbers.

---

## 6. Components

Class names below are the kit's (`cx-`); the source equivalents are `hc-` in Context
and `tl-` in Token Lens (mapping in `hermes-context.json` / `token-lens.json`).

### 6.1 Topbar

`title` (15/600) · optional `<select class="cx-sel">` (Context session picker: max 260 px,
truncated option text `title · source`) or `chips` (Token Lens window tabs: `Last
session`, `24 hrs`, `7 days`, `30 days`, `All time`, default `7 days`; `role="tablist"`,
`aria-selected`) · right-aligned `meta` (11 px text4, `margin-left:auto`, max-width 46 %,
ellipsized; model · provider · source · profile).

- Chips: `2px 7px` padding, radius 3, 11 px, `text4` at **48 % opacity** at rest; hover
  gets `--cx-hover` fill + text2 at 80 %; `:active` press fill; the active chip is
  text2, weight 500, 92 % opacity — no fill. Selecting a window resets selection,
  hover state and any open drilldown (`state → default`); queries keyed by window
  refetch.
- Select: transparent, 1 px `--cx-line` border, radius 6, 12 px text2; hover border
  `--cx-line2`; 120 ms transitions on border and colour.

### 6.2 Hero header

Row, `min-height 26px`, space-between:

- Left: **ring** → `hero` number (`~26%` / `622M tokens`) → `dot` (3×3 px, text4) →
  secondary figures (13 px text2, tabular) → `dot` → cache-hit control → optional danger
  `Over limit`.
- Right (`gap 2px`): ghost buttons — **Raw** (text button) and a 24×24 icon button
  (download). Raw dims to 45 % while the dialog loads; while the dialog is open the Raw
  button carries the `on` fill.

**Ring** (`Ring({pct, size, stroke})`): SVG, `strokeDasharray = C × pct/100` with
`C = 2πr`, rotated −90°, round linecap, track `--ui-stroke-secondary` (fallback
`#3a3a42`).

| | Context | Token Lens |
| --- | --- | --- |
| size / stroke | 18 / 2 | 16 / 2 |
| stroke colour | accent; **danger when pct ≥ 90** | accent; **warn when pct < 50** |
| value | context-used % (clamped 0–100 for the arc; can show `>100` as text) | cache-hit % |

**Cache-hit button** (Context, `class="cx-cache"`): label `Cache hit 97.61%` (12 px
text3). Clicking toggles the temporal strip into **Cache** mode (click again → Added).
`title` carries read / fresh / write / requests. `:hover` hover fill + text2;
`:active` press fill; `is-on` → text ink + active fill; `is-warn` → warn ink when the
hit rate is < 50 %. Transitions 120 ms (background, colour), opacity 180 ms.

### 6.3 Compaction rail

`height 8px`, `margin 8px 0 2px`. Track: 4 px tall, radius 2, `--cx-card2`, top 2 px.
Segments: flex row, `gap 1px`, height 4, radius 1, `flex-grow = tokens`, ≥ 0.25 % share
only, `--cx-hue` fill at 90 % opacity. Notch: `1.5×8px` bar of text3 at 85 % at
`left: calc(pct% - .75px)` when the profile declares a compaction threshold
(`compression.threshold` in `config.yaml`). Title explains the notch
(`Tick marks auto-compact trigger (160k · 82% of window)`).

Hover and selection apply the same `hit / dim` classes as the treemap (§3.5): hit → fill
`--cx-text`, opacity 1; hover-dim `.36`; selection-dim `.28`; transitions `.18s ease` on
opacity and background-color.

`cx-rail-seg` in the kit uses `--cx-hue` so a hit can override it with a class; do not
set `background` inline on these segments.

### 6.4 Treemap

Tray (`cx-map-tray`, radius 7, pad 3, card fill, .5 px hairline) > inner
(`cx-map-inner`, height = mapH) > absolutely positioned `button.cx-tile` (`padding 1px`,
radius 5, transparent) > `span.cx-tile-in` (radius 4, flex column, space-between).

Tile states:

| State | Class | Effect |
| --- | --- | --- |
| rest | — | 17 % hue fill + sheen, 24 % hue border, content opacity 1 |
| hover-dim | `is-dim-hov` | fill 10.5 %, children `.62` |
| selection-dim | `is-dim-sel` | fill 7 %, children `.42` |
| focused (hit) | `is-hit` | border 55 % hue |
| selected | `is-sel` | border 80 % hue, `aria-pressed="true"` |
| soft focus (TL) | `is-soft` | inset 1.5 px accent outline (only when neither sel nor foc) |
| hatch | `is-hatch` | 45° hatch layer over the fill (unattributed) |

Interactions: `mouseenter`/`mouseleave` feed the 115 ms grace machine; click toggles
the category selection **and** toggles the matching ledger row's expansion (except the
folded tile). Hover applies `filter: brightness(1.12)`, `:active` `.88` (150 ms filter
transition). Title attribute: `{label} · {tokens} tokens ({pct}) — click to
{clear filter|filter}`.

Content per size is decided in §5.4: named tiles show icon + label and, when they fit,
percentage + token count; mini tiles show icon only, or icon + percentage in a narrow
column. Long labels ellipsize inside the tile.

### 6.5 Temporal strip (Context)

Section header row with modes on the right: `Added` (default) · `Total` · `Cache`.
Mode buttons: 11 px text4 at 48 % opacity, hover fill + 80 %, `:active` press, active =
text2 / 500 / 92 %. Title changes with the mode: “Added over time”, “Cumulative growth”,
“Cache hit rate”.

- **Added**: one bar per bin of consecutive assistant turns (bins = `ceil(steps / cols)`,
  cols ≤ 48/36/26 by width). Bar height = `max(2, round(binDelta / maxDelta × 40)) px`.
  Fill = hue of the bin's largest-delta category; opacity `.96` for the peak and for
  hover/selection hits, `.80` otherwise, `.30` when dimmed. Axis: `#first · firstPrompt`
  · `peak +{maxDelta}` · `#last · lastPrompt`.
- **Total**: cumulative prompt height (`40 px` max), fill `--cx-text3`, opacity `.62`
  (peak `.96`), middle axis label `compact {trigger}` when a compaction trigger exists.
- **Cache**: a `cx-cache-card` (min-height 56) with big percentage (20/600), a 4 px
  track + fill (width = pct %, fill text2 at 70 %, `.3s` width transition), and a meta
  line: `read`, `fresh`, `write` and clock read if present. No data → muted
  “No prompt-cache reads recorded for this session.”; no steps → muted
  “No assistant turns yet — send a message to see growth.”

Bar container: `cx-chart cx-dotgrid`, height 44, `align-items: flex-end`, gap 2;
bars 1 px minimum width, radius `1.5px 1.5px 1px 1px`. Transition `.15s ease` on
opacity and background.

### 6.6 Stacked time series (Token Lens)

Card with `cx-stackchart cx-dotgrid` (height 72 / 56), bars are flex columns reversed
(segments bottom-up), width flex 1, gap 2, radius top 1.5. Bar height
`max(2, round(total / maxTotal × 64)) px`; peak bar opacity 1, others `.82`. Segments
are drawn in the backend's `stack_categories` order, `height = seg/total × 100 %`, fill
`--cx-hue-category`. Estimated bars (`is-est`) get the gray 45° hatch overlay. When
the bin is `session` each bar is clickable → opens the session drilldown dialog; for
day/week/month bins bars are disabled (cursor default). Axis: first bin label · `peak
{maxTotal}` · last bin label (labels ellipsize; `label_short` preferred, else the label's
tail 8 characters).

### 6.7 Ledger rows

Structure:

```
.cx-group
  .cx-group-h   ← label (12 text2) + group total (12, tabular)
  .cx-rows      ← radius 6, .5 px hairline, card background, overflow hidden
    .cx-row (button, 28px)  ← icon · label · bar (96×3) · tok (44, right) · pct (38, right) · chevron
    .cx-sub (optional, expanded)  ← children rows + foot rows
```

- **Row**: `display:flex; gap:8px; height:28px; padding:0 12px; font-size:13px;
  letter-spacing:-.01em`. Hairline separators between rows via `::before` at `top:0`
  (`.5px`, line colour). Hover fill `--cx-hover`, `:active` `--cx-press`, selected
  `--cx-active`. Row states: hover-dim `.70`, selection-dim `.54` (§3.5).
- **Bar**: 96×3 px track (`--cx-card2`, radius 1.5), inner fill width =
  `max(2, min(100, share × 100))%` (Context: share of the session total; Token Lens:
  share of the largest category), fill = hue at 90 %, hit → `--cx-text`. Hover/selection
  dims the whole bar to `.5`/`.4` and the fill to `.62`/`.42`. Unattributed rows get
  the 4 px hatch on the fill.
- **Chevron**: 11 px `chev` icon, text4, `rotate(90deg)` when open, `.15s ease`.
- **Click**: toggles selection (`sel` = the category; clicking again clears it or
  switches) and expansion. Rows with no children do nothing (source: `canOpen` guard);
  the `unattributed` row toggles its selection and expands a static note instead of
  jumping to Raw.
- **Sub panel**: `padding 2px 12px 4px 34px` (Context) / `4px 12px 8px 33px` (TL), card
  background; children `cx-sub-row` buttons: 4 px hue dot, label, token count, and a
  chevron that is hidden (`opacity 0; translateX(-3px)`) and reveals on hover
  (`opacity 1; translateX(0)`, `.14s ease`). Child hover: text → text, hover fill;
  active press. Clicking a child deep-links into Raw with that bucket filter.
- **Show more**: when > 8 children, a `cx-sub-footrow` (“Show N more”, 24 px min height,
  11 px text3, block hover fill) expands all children.
- **Foot row**: `Largest {visible} of {total} · click to view all in Raw` — always
  present in an expanded row; opens Raw filtered to that bucket.
- **Token Lens category ledger** rows use the same row anatomy with an expandable
  child list (children listed with 12 px sub rows, no hover chevron).

### 6.8 Tags & status

- **Tag** (Token Lens): `10.5px/16px`, `padding 0 6px`, radius 4, `.5px` hairline,
  `inline-block`, text3, nowrap. Variants: `is-exact` → text2; `is-est` → warn text +
  dashed border; `is-risk-low` → text3; `is-risk-medium` → warn text, border
  `color-mix(warn 35%, line)`; `is-risk-high` → danger text, border
  `color-mix(danger 35%, line)`.
- **Status card** (`cx-status`): card fill, `.5px` hairline, radius 6, `padding 22px 16px`,
  centred column, gap 8; title 500 text, description 12 px text3 max-width 520. Variants
  `is-warn` / `is-danger` tint the border 45 % of warn/danger. Used for first-run,
  empty, error (with a Retry ghost button), and the recorder warning banner.
- **Skeleton**: `--cx-line` fill, opacity `.4`, radius 4, pulse
  `@keyframes cx-pulse {0%,100%{opacity:.32}50%{opacity:.14}} 1.2s infinite`. Page-load
  skeleton: title bar (60 % wide), 8 px rail line, 104 px map block, 70 px chart block,
  160 px ledger block, 10 px/14 px gaps.
- **Warn line**: 11 px warn text, margin-top 6.

### 6.9 Finding block (Token Lens, first viewport)

Left column of the work grid:

```
.cx-savings     −40%/week            22/600/-.02em
.cx-sugg-title  One session processed a very large prompt — late turns are the most expensive   [medium risk]
.cx-ev          evidence line(s)     12 text3, stacked with 2px gaps
.cx-rows        sibling findings: row with title, exact tag (−14%/wk), risk tag, chevron
```

- Clicking a sibling row expands its evidence lines in a `cx-sub` (30 px rows).
- Top finding's category feeds the treemap's **soft focus** outline.
- Below the findings: `cx-gate` note (12 px text3) — “Deterministic findings only — AI
  evaluation is not part of this backend.” (or the gated message with session counts).
- Tokens: `is-exact`/`is-est` tags in the sibling rows use the numeric tabular class;
  risk tags never gain a fill.

### 6.10 Dialog / Raw context

Shell: fixed backdrop `rgba(0,0,0,.55)` with 20 px padding (8 px on phones), fade
`.15s ease-out`; dialog `min(1000px,100%) × min(86vh,760px)`, `--cx-dialog` fill, 1 px
`--cx-line2` border, radius 10, shadow, pop animation `.18s cubic-bezier(.2,.8,.3,1)`
from `opacity 0; transform: scale(.985) translateY(5px)`. Header 10×14 px, bottom
hairline, title 13/600, muted count, 24 px close button on the right. Esc and
backdrop-click close; clicking the panel itself does not.

**Wire-order tape** (below the header): frame 12 px high, track 6 px (`--cx-card2`, top
3 px); one segment per part in wire order, `flex-grow = tokens`, min-width 1.5 px,
radius 1.5, fill = category hue, height **6 px at rest / 10 px hovered / 12 px
selected**, opacity `.46` at rest / `.96` hovered / `.22` for the rest while anything
is hovered / 1 + `--cx-text` fill when selected. 1 px `--cx-line2` dividers (70 %) mark
the setup/session boundary. Under it a 16 px readout line: hue dot + label + token
count on the left, and `offset %` (tokens before this part / total) on the right,
with the full token offset in the title. Hover uses a **60 ms** grace (the page uses
115 ms). Transitions `.15s ease` on height, opacity and background-color.

**Body** (`cx-dialog-b`): 270 px left rail (own scroll, right hairline) + flexible
viewer.

- Left: filter pills `All · Setup · Session` (11 px, radius 999, 1 px hairline; `is-on`
  = text3 border + text ink), a full-width filter `<input>` (11 px, radius 5, hairline),
  group headers `SETUP & RULES` / `SESSION` (10.5 px, letter-spacing .02em, text4, with
  `n · tokens` right-aligned), and part items: 6 px hue square (opacity .52, 1 when
  selected), label (ellipsized), token count (10 px text4). Item hover fill, selected =
  `--cx-active` + 500 label.
- Viewer: header line with `label · tok · chars [· truncated]` (11 px text3, ellipsized),
  `‹` / `›` 26×26 nav buttons (disabled at ends: opacity .25, no background), a Copy
  button that says “Copied” for 1.5 s; body is `<pre>` 11.5 px mono / 1.55,
  text2, `white-space: pre-wrap; word-break: break-word`, padding `12px 14px`, scrolls.
- **Stepping** (`‹`/`›`): moves through the full parts array, not the filtered list.
  Stepping onto a part hidden by the active filter resets the filter (group → all,
  bucket → null, query clears) instead of failing silently. The list scrolls the picked
  row into view (`block: 'nearest'`).
- On mobile (≤640): body stacks (list on top, 100 % wide, max-height 38 %, bottom
  hairline; viewer below), dialog height 92vh, backdrop 8 px.

The Token Lens **drilldown** dialog reuses the shell: `--fit` width `min(860px,100%)`,
auto height up to `min(84vh,720px)`, body padding `6px 14px 14px` and scrolling; header
shows `Session {id.slice(0,12)}` + `{tokens} · {calls} calls`, body is a treemap +
category ledger for that session.

### 6.11 Work grid (Token Lens)

`display:grid; grid-template-columns: 11fr 9fr; gap: 24px; margin-top: 12px; align-items:
start` — left: top finding + siblings; right: “Where tokens go” (treemap + category
ledger). Collapses to one column at ≤760 px (gap 14 px).

A partial window note (`newest {n} of {total} sessions`) sits in the section header as
11 px metadata when the backend only decomposed the newest sessions.

### 6.12 Derived components (kit extensions — for new apps)

Everything in §6.1–§6.11 comes from the two plugins; they are display surfaces. A new app
also needs controls, inputs, navigation and feedback. These are **derived** — not in the
source — using only the tokens above: no new colour, no new radius family, no new easing.
Two token additions belong to them: the `search` and `check` icons (22 total) and
`--cx-pop-shadow: 0 12px 32px rgba(0,0,0,.35)` (one elevation below the dialog's own
shadow). Values are mirrored under `tokens.json → extensions`. Classes live in
`context-ui.css` § “Derived components”; every specimen is live in `index.html` § 05.

#### 6.12.1 Buttons — four roles, one filled

| Role | Class | Size | Rest → hover → press |
| --- | --- | --- | --- |
| ghost (default) | `cx-btn` | 24 px h · 11 px · pad `0 8px` · r 4 | text3 → hover fill + text ink → press fill |
| on / toggled | `cx-btn.is-on` | same | text ink + `--cx-active` fill (no hover change) |
| icon | `cx-btn.cx-btn--icon` | 24×24 · pad 0 | same as ghost; icon 12–13 px text3 → ink |
| md (forms & dialogs) | `cx-btn.cx-btn--md` | 28 px h · 12 px · pad `0 10px` · r 5 | same as ghost |
| primary | `cx-btn.cx-btn--primary` | 24 or 28 (`--md`) | **inverse ink**: bg `--cx-text`, text `--cx-dialog`, weight 500; hover opacity `.88`; press `.78` |
| danger | `cx-btn.cx-btn--danger` | 24 or 28 | label `--cx-danger`; hover fill `color-mix(danger 12%, transparent)`; press 18 % |
| disabled | `cx-btn:disabled` | — | opacity `.32`, cursor default, no hover fill |
| menu trigger | `cx-btn[aria-expanded="true"]` | — | active fill + ink while its menu is open |
| link | `cx-link` | inline | ink, `.5px` `--cx-line2` underline → border `--cx-text3` on hover |

- **Primary is the only filled button** and is inverse ink, never accent-filled (§3.2).
  Use it once per view, right-most in the action row; secondary actions stay ghost.
- **Loading**: put `<span class="cx-spinner"></span>` (12 px, 1.5 px border — 25 %
  currentColor track, currentColor arc — `cx-spin .8s linear infinite`) before the label
  and keep the label; do not swap in an ellipsis.
- Radius 4 matches the source ghost button; `--md` climbs to 5 with the input next to it.
- Transitions: background/colour `.12s ease` (primary: opacity `.12s ease`).

#### 6.12.2 Fields & inputs

Anatomy: `.cx-field` (flex column, gap 5) → `.cx-label` (11 px text3, space-between;
`.cx-opt` right-aligned text4 for “optional”/counts) → control → `.cx-hint` (11 px
text4) **or** `.cx-error` (11 px danger). Never show a hint and an error together.

| Control | Class | Spec |
| --- | --- | --- |
| text input (fields) | `cx-input cx-input--md` | 28 px h · 12 px · pad `4px 9px` · r 5 · transparent bg · 1 px `--cx-line`; hover border `--cx-line2`; focus border `--cx-accent` (plus the shared focus-visible ring); placeholder text4; disabled 45 % |
| small filter input | `cx-input` | 11 px · pad `4px 7px` · r 5 — the raw-dialog filter |
| invalid | `.is-invalid` / `aria-invalid="true"` | border `color-mix(danger 60%, line)`; focus border danger; pair with `.cx-error` |
| search | `.cx-search` wrapper + `.cx-ic` icon | icon 12 px text4 at left 9 px, vertically centred, pointer-events none; input `padding-left: 27px` |
| textarea | `cx-input cx-input--md cx-textarea` | min-height 64 · resize vertical · line-height 1.5 · pad `7px 9px` · font-family inherit |
| select | native `<select class="cx-sel">` | the topbar select (1 px line, r 6, 12 px, 4px 8px pad); in forms stretch to 100 % or set 28 px height |
| bare input | `cx-input cx-input--bare` | borderless, transparent, 13 px, flex-1 — dialog header / command-palette search rows |
| range | `cx-range` | 3 px track `--cx-card2` · 10 px ink thumb · Firefox progress in text3 |

Search icon sits 9 px from the left; icons inside fields are always text4, never accent.
Field rows use a `repeat(auto-fit, minmax(215px, 1fr))` grid with `16px 20px` gaps in the
specimen; labels wrap above controls, textarea spans `1 / -1`.

#### 6.12.3 Dropdown menu

Markup: `<div class="cx-dropdown">` (relative, inline-block) → trigger `<button
class="cx-btn" data-menu-trigger aria-haspopup="menu" aria-expanded="false">` (label +
10 px chevron) → `.cx-menu` (`role="menu"`, `hidden`).

- **Panel**: `--cx-dialog` fill · 1 px `--cx-line2` · radius 6 · padding 4 · min-width
  184 · max-width 280 · `--cx-pop-shadow`; anchored 4 px below the trigger, left-aligned
  (`.cx-menu--right` flips to right edge). Entry: opacity 0→1 + `translateY(-3px→0)`
  `.12s ease-out`.
- **Items** `.cx-menu-item` (`menuitem` / `menuitemradio`): 26 px h · 12 px · pad `0 8px`
  · radius 4 · text2; optional 12 px icon slot; hover `--cx-hover` + ink; press
  `--cx-press`; chosen (`is-on`) = `--cx-active` fill + ink + right-aligned check icon
  (`check` 12 px); danger `.is-danger` = label danger, hover `color-mix(danger 12%)`.
  Shortcut hints use `.cx-kbd` (10 px mono) with `margin-left: auto`; on single-choice
  items the check takes that slot.
- **Section label** `.cx-menu-label`: 10.5 px, uppercase, `.06em`,
  text4, padding `6px 8px 4px`. **Separator** `.cx-menu-sep`: `.5px` hairline, margin
  `4px 6px`.
- **Behaviour**: click toggles; trigger takes the `aria-expanded="true"` active fill while
  open; outside click, Esc, or choosing an item closes every menu. Radio items move the
  check, set `aria-checked`, and the trigger label reflects the choice
  (`Sort: Added`). Contiguous 26 px rows need no hover grace.
- Use a menu for ≤ 8 options with shortcuts or grouping; use `cx-sel` (native) for plain
  picks; use chips for view filters; never a menu for navigation.

#### 6.12.4 Tooltip & popover

- **Tooltip** `.cx-tooltip`: inverse-ink bubble — bg `--cx-text`, text `--cx-dialog`,
  11 px / 1.35, padding `3px 6px`, radius 4, max-width 240 px. No arrow, no entry
  animation; 11 px only, one line of thought (wraps at 240 px).
- **Popover** `.cx-popover`: the dialog surface in miniature — `--cx-dialog` fill, 1 px
  `--cx-line2`, radius 6, padding `12px 13px`, `--cx-pop-shadow`, max-width 320 px.
  `.cx-pop-title` 12/500 ink; `.cx-pop-body` 12 px text3/1.55; `.cx-pop-foot` right-
  aligned ghost + primary-`--md` buttons, gap 6, margin-top 10.

#### 6.12.5 Selection controls

| Control | Markup | Spec |
| --- | --- | --- |
| checkbox | `label.cx-check` > hidden `input[type=checkbox]` + `span.cx-box` + text | 14×14 box · radius 3 · 1 px `--cx-line2`; hover border `--cx-text4`; checked: box fills `--cx-text`, 1.5 px check glyph in `--cx-dialog` (rotated 42°) |
| radio | `label.cx-radio` > hidden input + `span.cx-box` + text | same box at radius 999 (circle); checked: ink ring, 7 px ink dot (`inset: 3.5px`), no fill |
| switch | `label.cx-switch` > hidden checkbox + `span.cx-switch-track` > `span.cx-switch-thumb` + text | track 26×14 · radius 999 · `--cx-card2` + 1 px hairline; thumb 9 px `--cx-text3` at 1.5 px; checked: track `--cx-text`, thumb `--cx-dialog`, translates 12 px; `.14s ease` on transform + background |
| range | `input.cx-range[type=range]` | 3 px track `--cx-card2`, 10 px ink thumb, Firefox filled track text3 |

Labels are 13 px text2 → ink on hover, gap 8; disabled rows 45 % (`.cx-check:has(input:
disabled)` etc. — keep the native `disabled` attribute). Because the native input is
visually hidden, the focus-visible ring is drawn on `.cx-box` / `.cx-switch-track`. Use
checkbox for independent flags, radio for 2–5 exclusive options, switch for instant
on/off that applies immediately, segmented for view granularity, tabs for views — not
two of these in one row for the same choice.

#### 6.12.6 Tabs, segmented control, breadcrumbs, pager

- **Tabs** `.cx-tabs[role=tablist]` > `button.cx-tab[role=tab][aria-selected]`: 12 px
  labels, 18 px gaps, `.5px` bottom hairline, horizontal scroll without a scrollbar on
  overflow. Rest text3 (padding-bottom 9), hover ink, active `is-on` ink + a **1.5 px
  ink indicator** at the bottom (`-.5px`), radius 1. Transitions `.12s ease` colour.
  Tabs switch views of the same object; the topbar window selector stays chips.
- **Segmented** `.cx-segmented` > `button.cx-segmented-item`: inline-flex, gap 2,
  padding 2, 1 px hairline frame, radius 6, card fill; items 11 px, padding `3px 9px`,
  radius 4, text3 at 70 %, hover fill + 100 %, active `is-on` = `--cx-active` fill + ink
  + 500. For 2–4 mutually exclusive modes; never a form control.
- **Breadcrumbs** `ol.cx-crumbs` > `li a` / `li[aria-current="page"]`: 11 px; “/”
  separators in text4 (via `li + li::before`); links text3 → ink; current page text2,
  no underline.
- **Pager**: plain 24 px ghost buttons — icon buttons `chevl` / `chev` with
  `aria-label` (disabled at ends, 32 % opacity), page numbers as ghost buttons, the
  current page `is-on`, 2 px gap.

#### 6.12.7 Data table

`.cx-tablewrap` (horizontal scroll, `.5px` hairline frame, radius 6, card fill) wrapping
`table.cx-table` (12 px, border-collapse, min-width 420): header `th` 10.5 px uppercase
`.05em` text4, padding `8px 12px`, `.5px` bottom hairline, nowrap, sortable headers
`.cx-sort` (pointer, text3 → ink, 10 px chevron `.cx-sort-ind`); body `td` height
28 px, padding `0 12px`, text2, `.5px` hairline between rows, nowrap; numeric cells
`.cx-r` right-aligned tabular; primary cell `.cx-strong` ink. Rows transition background
`.18s ease` to `--cx-hover`; selected row `.is-sel` = `--cx-active` + ink cells. No
zebra striping, no vertical rules, no sticky header chrome — the ledger turned sideways.

#### 6.12.8 Feedback: kbd, count, avatar, progress, spinner, toast

| Element | Class | Spec |
| --- | --- | --- |
| key hint | `cx-kbd` | 10 px mono · padding `1px 4px` · min-width 16 · line-height 14 · card2 fill · 1 px hairline · radius 3 · text3 · nowrap (⌘ / K as separate keys, or `G then C`) |
| count | `cx-count` | 16 px tall pill · min-width 16 · pad `0 5px` · radius 999 · card2 + `.5px` hairline · 10 px tabular text3 |
| avatar | `cx-avatar` | 22 px circle · card2 + `.5px` hairline · initials 9.5 px / 500 / `.02em` text2; category-tinted variant mixes 22 % hue into card with 45 % hue border |
| progress | `cx-progress` > `<i style="width:x%">` | 4 px track `--cx-card2` · radius 2 · fill `--cx-text2` at 70 % (warn fill for over-threshold) · width `.3s ease`; label row 11 px text3 above with tabular % |
| spinner | `cx-spinner` | 12 px ring · 1.5 px border (25 % currentColor track, currentColor arc) · rotates `.8s linear infinite` |
| toast | `.cx-toasts` > `.cx-toast` | dialog fill · 1 px `--cx-line2` · radius 6 · pad `8px 11px` · 12 px text2 · `--cx-pop-shadow`; fixed bottom-right 16 px, column gap 8, max-width 340 (full-width with 12 px margins ≤640 px); entry opacity + `translateY(5px)` `.15s ease-out`; `is-warn` / `is-danger` tint the border 40 %; message ink span + muted detail + ghost action right; auto-dismiss 2600 ms; `role="status"` |

Toast rules: one at a time, never for things the user can already see, never focus-
stealing, no timer on a message that needs action.

#### 6.12.9 Command palette — a composition, not a new component

No new CSS: `.cx-dialog.cx-dialog--fit` as the shell → header `.cx-dialog-h` with a
13 px `search` icon, `.cx-input.cx-input--bare` (13 px) and a `cx-kbd` `Esc` → list built
from the raw-dialog grammar (`cx-raw-head` group label + count, `cx-raw-item` rows:
label left, `cx-kbd` shortcut or relative time right at `.t`, selected `.is-on`).
Behaviour to wire: filter as you type, ↑/↓ moves `.is-on`, Enter runs, Esc closes. It
demonstrates the kit composing from existing pieces rather than growing.

---

## 7. Interaction model

### 7.1 Hover state machine

Source: `useGraceHover(delay)` (`tab_shared.js` port). States: `idle → active(id) →
leaving(id)`. `enter(id)` clears any pending timer and sets `hov = id` if changed;
`leave(id)` schedules a timer for `delay` ms that clears only if `hov === id` still;
`reset()` clears immediately; the timer is cleaned up on unmount. Re-entering the
leaving id cancels the expire; duplicate enter/leave pairs do not churn state.

| Place | Grace |
| --- | --- |
| Context page (tiles, rows, rail) | **115 ms** |
| Token Lens page | 115 ms |
| Raw context modal (tape, list) | **60 ms** |

Why: sweeping the pointer across the 2 px moats between treemap tiles, the 1 px gaps of
the rail, or across ledger rows would otherwise flicker the dim state every time.
`CX.graceHover(delay, onChange)` in `context-ui.js` is the vanilla equivalent.

### 7.2 Focus & hit

`focus = hover || selection` (hover wins). `hit(id)` = category-id match, with the fold
tile aliasing every folded bucket:

```js
hit(focus, id):
  if focus === '__small' → id === '__small' || smalls.includes(id)
  else                   → focus === id || (id === '__small' && smalls.includes(focus))
```

`dim(id)` = `hit ? 0 : (hover ? hover-dim : selection-dim)`. Tiles fill/content, rail
segments, ledger rows/bars/icons and chart bars all derive their state from this single
function — that is why hovering a treemap tile also highlights its rail segment and its
ledger row, and selecting a category filters the whole page.

### 7.3 Selection & filtering

- **Treemap tile click**: toggles `sel` (same category → clear; another → switch). It
  also toggles that category's ledger row expansion (`expanded[id] = !expanded[id]`).
  The folded tile only toggles selection (no row to expand).
- **Ledger row click**: toggles selection and expansion together. `unattributed` toggles
  selection only and shows its explanatory note when open. Rows without children ignore
  the click (no selection).
- **Sub row click**: opens the Raw dialog filtered to that bucket (Context) — Token
  Lens by-model sub rows open the session drilldown.
- **Foot rows**: `Show N more` reveals all children; `Largest X of Y` opens Raw for the
  bucket.
- **Window chip click (Token Lens)**: switches window and resets drilldown, category
  selection and hover state; all queries are keyed by `window`.
- **Session select (Context)**: changing session clears the selection and hover state;
  the snapshot refetches; a live focused session polls every 3.5 s while the agent is
  busy and refetches once when `busy` goes false.
- Choosing a tile also sets `aria-pressed`; expanded rows `aria-expanded`; chart bars
  and tiles have descriptive `title`s and `aria-label`s.

### 7.4 Dialog lifecycle

- Opening (`Raw`) sets a busy flag that dims the Raw button to 45 %; the dialog mounts
  with `data = null`, shows 3 skeleton rows, then fills.
- `Esc` closes (document keydown listener removed on unmount); backdrop `mousedown`
  closes only when the target is the backdrop.
- The dialog starts with the first part picked; the tape readout falls back from hover
  → picked → first part. `‹`/`›` step the full array; filters reset when a step would
  land on a hidden part. The list scrolls the picked row into view after commit.
- Token Lens drilldown: opens from a session bar (bin === session) or from a by-model
  sub row; header shows truncated session id + totals; Esc/backdrop close; contains the
  same treemap + ledger pair (its own hover/selection state).

### 7.5 Keyboard & accessibility

- Visible focus: `2px solid accent` outline, `1px` offset, radius 3, on *everything*
  focusable (`.cx-root *:focus-visible`).
- ARIA: `role="tablist"` / `role="tab"` + `aria-selected` on window chips;
  `aria-pressed` on treemap tiles; `aria-expanded` on expandable rows and sibling rows;
  `role="dialog" aria-modal="true"` + `aria-label` on the dialog; `aria-label` on the
  icon-only buttons (close, export, prev/next); chart containers `role="img"` with a
  text summary (`aria-label`).
- Host touch-target reset: `.cx-root button, .cx-dialog button { min-height: 0 !important;
  min-width: 0 !important; font-family: inherit; line-height: inherit; }` — the Hermes
  Webapp sets a 44 px `min-height` on coarse pointers, which would blow up the 24 px
  buttons and the absolutely-positioned treemap tiles. Keep this reset.

---

## 8. Motion specification

| Interaction | Duration | Easing | Property |
| --- | --- | --- | --- |
| Buttons, chips, modes, select, cache control | `.12s` | ease | background-color, color (select: border-color, color) |
| Sub rows; sub-row chevron reveal | `.14s` | ease | background-color, color; opacity, transform |
| Row chevron rotate; chart bars; tape segments; dialog fade | `.15s` | ease | transform; opacity, background-color; opacity, height, background; opacity |
| Rows; tiles (bg/border/shadow); rail segments | `.18s` | ease | background-color, opacity, border-color, box-shadow |
| Tile hover/press | `.15s` (filter) / instant state | ease | `filter: brightness(1.12)` / `.88` |
| Dialog entrance | `.18s` | `cubic-bezier(.2,.8,.3,1)` | opacity, transform: `scale(.985) translateY(5px)` → none |
| Cache fill width | `.3s` | ease | width |
| Skeleton pulse | `1.2s infinite` | — | opacity `.32 ↔ .14` |
| Hover leave-grace | `115ms` (page) / `60ms` (raw) | — | timer, not CSS |
| Menu entry (opacity + Y −3px) · toast entry (opacity + Y 5px) | `.12s` · `.15s` | ease-out | opacity, transform |
| Checkbox / radio / switch thumb / tabs · menu items | `.12–.14s` | ease | background-color, color, border-color, transform (thumb 12px) |
| Spinner rotate | `.8s infinite` | linear | transform |

Keyframes (kit names): `cx-fade`, `cx-pop`, `cx-pulse`; kit additions `cx-menu-in`,
`cx-toast-in`, `cx-spin`. Source: `hcFade/hcPop/hcp`, `tlFade/tlPop/tlp`.

What never animates: layout (width/height/position/top/left) of rows, tiles, rail
segments, charts; scroll position; page transitions; shadows other than the tile's
border/shadow transition already listed; no bouncing or spring easing anywhere except
the single dialog pop cubic-bezier. The only transforms are the dialog settle, the −3 px
menu entrance, the +5 px toast entrance and the 12 px switch thumb.

**Reduced motion:**

```css
@media (prefers-reduced-motion: reduce) {
  .cx-root *, .cx-dialog, .cx-backdrop, .cx-menu, .cx-toasts, .cx-toast {
    transition: none !important; animation: none !important;
  }
}
```

States still change — instantly. The skeleton stops pulsing, dialogs appear without
fade/pop, tiles change fill without tweening.

---

## 9. Responsive summary

| | Desktop (>640 / >760) | ≤640 (Context) | ≤760 (Token Lens) | ≤420 |
| --- | --- | --- | --- | --- |
| column | 940, padding 16 22 80/64 | padding 12 12 64, 12.5 px base | padding 12 12 48, 12.5 px | — |
| meta | right, max 46 % | full row | full row | — |
| hero | 16 px | 15 px | 16 px | — |
| rows | 28 px, 12 px pad, 8 gap | 30 px, 9 pad, 6 gap | 30 px, 9 pad, 6 gap | bar hidden |
| row bar / tok / pct | 96 / 44 / 38 (TL tok 64) | 52 / 40 / 34 | 52 / 52 / — | bar hidden |
| charts | 44 (Context) / 72 (TL) | 44 | 56 | — |
| grid | 11fr 9fr | — | 1 col, gap 14 | — |
| dialog | 1000×86vh | 92vh, column, list ≤38 % h | fit | — |
| tile padding | 6 7 | 5 7 | 5 7 | 5 |

---

## 10. Host integration & gotchas

1. **Never hard-code colour** — bridge through `var(--ui-…, fallback)` and the page
   follows any host theme. The fallback palette in `tokens.css` (`.cx-theme`) is the
   standalone dark theme.
2. **The 44 px host button rule.** Hermes Webapp sets `min-height: 44px` on buttons for
   coarse pointers. Without the `min-height:0; min-width:0` reset the treemap's
   absolutely-positioned tiles break (they must be 20 px tall sometimes). Keep the reset
   scoped to the plugin root and dialog.
3. **`--ui-accent` can be near-white in a dark theme.** The system never fills a button
   with accent, so nothing washes out; focus outline and ring arcs still read. Do not add
   accent-filled CTAs to this language.
4. **The host theme is the only source of light mode.** Components don't have their own
   light palette; the 0.06/0.08/0.12 white overlays are tuned for dark surfaces — if you
   need light mode, replace the control-state overlays with dark overlays in the bridge
   block instead of editing components.
5. **Webapp hash routing**: a plain reload lands on `#/`; deep links to plugin pages go
   through the sidebar. Not a design concern, but a reason the pages never assume
   they're the first paint.
6. **Inline background beats class state.** When a state must flip a colour to inverse
   ink (rail hit, row bar hit, tape selection), pass the hue as a custom property
   (`--cx-hue`) rather than an inline `background`, or the class rule loses the cascade.
7. **The two plugins' palettes are not interchangeable** (§3.3) — each owns its
   assignment. Reuse the language, not the hues, for a new app: pick your own semantic
   palette with the same structure (muted mid-lightness hues, one gray family for
   residual/other).
8. **Source quirk worth knowing:** Context computes dimming tiers as `hover ? 2 :
   1` (hover wins). Token Lens' treemap computes `sel && hov ? 1 : 2` — its
   "selection-dim" values only appear when both are active, otherwise a lone selection
   uses the hover-dim values. The kit and this spec use the Context rule; copy the
   values, not that quirk.

---

## 11. Building a new app with this style

**Fast path:** start from `starter.html` (it links `tokens.css`, `context-ui.css`,
`context-ui.js` and renders a working treemap + ledger), replace the sample data and
copy the patterns you need.

1. Include `tokens.css`, then `context-ui.css`; drop `<html class="cx-theme">` or any
   wrapper with `class="cx-theme"` if you are not inside a Hermes host.
2. Put page content in `<div class="cx-root">` (max 940 column). Keep the button
   min-height reset (it is inside `context-ui.css`).
3. Use the tokens, not literals: `--cx-text/2/3/4`, `--cx-card`, `--cx-card2`,
   `--cx-line`, `--cx-line2`, `--cx-hover/active/press`, `--cx-accent/warn/danger`.
4. Pick a small semantic category palette (6–12 hues, muted, mid-lightness) and assign
   one hue per category; use `--cx-hue` custom properties. Reserve gray for
   unknown/estimated and hatch it.
5. Compose the page in the order: topbar (title + one control + meta) → hero header
   (ring + one big figure + secondary figures + primary action button) → 4 px rail →
   the one main visual (treemap) → one temporal chart → ledger rows. One main visual
   and one chart is the whole vocabulary.
6. Wire hover through `CX.graceHover(115, repaint)`; set state classes from the
   `hit/dim` rule in §7.2; let CSS transitions handle the rest.
7. Treemap: `CX.buildMap(entries, width, {smallLabel})` → absolutely positioned tiles;
   measure the container with `ResizeObserver` and re-render on width change only.
8. Dialog: reuse the `.cx-backdrop` / `.cx-dialog` pair; add Esc + backdrop close; put
   focus on the close button. Use `cx-dialog--fit` for the 860 px variant.
9. For controls the plugins never needed, take them from §6.12 (buttons, fields, menus,
   selection controls, tabs, table, feedback) instead of inventing new values: ghost
   buttons by default, one inverse-ink primary per view, 28 px `--md` controls in forms,
   dropdowns as `cx-dropdown` + `cx-menu`, toasts one at a time.
10. Add `@media (prefers-reduced-motion: reduce)` (already in `context-ui.css`) and check
    the 420 px layout (row bars hidden, tile padding 5).
11. Verify: no horizontal overflow at 320/390/768/1440, no text clipped inside tiles,
    both themes (drop `.cx-theme` to test the host bridge), keyboard focus visible, Esc
    closes dialogs and menus, menu/tabs/toast behave.

**Do**

- use hairlines, radius 4–10, the dialog shadow (and `--cx-pop-shadow` only for floating overlays)
- let colour = category or state, nothing else
- use `tabular-nums` on every number
- use ghost buttons (transparent, hover fill, no border); one inverse-ink primary per view
- use a hatch for estimates/residuals
- pick fields/menus/selection controls from §6.12 rather than inventing values

**Don't**

- saturate the neutrals or use pure white/black
- use a hue for decoration or a gradient background
- add drop shadows to tiles/cards
- animate width/height/position of rows or tiles, or add scroll-triggered motion
- exceed weight 600, or use type over 22 px inside the page
- hard-code colours, copy the palettes verbatim between plugins, or reuse the source
  plugin's names/copy — the system is yours, the words were theirs.
- accent-fill a button, put two primaries in one view, zebra-stripe a table, give tiles or
  toasts a second shadow, or use a menu where a native select or a chip row will do.

---

## 12. Context vs Token Lens — differences at a glance

| | Context | Token Lens v0.4 |
| --- | --- | --- |
| Topbar control | session `<select>` (max 260) | window chips (`Last session · 24 hrs · 7 days · 30 days · All time`, default 7d) |
| Hero | ring 18 (danger ≥90) · `~26%` · `~265k / 1M` · Cache hit button (toggles cache mode) · Raw + export | `622M tokens` · ring 16 (warn <50) · Cache hit 97.58% · calls · sessions |
| First viewport | rail → treemap → strip → ledger | work grid 11fr/9fr: finding + siblings \| treemap + category ledger |
| Charts | Added / Total / Cache strip (44 px), bars = turns | stacked daily/weekly/monthly/session bars (72 px), click session → drilldown |
| Ledger | two groups: Session, Setup & rules; children + Show more + Raw links | category ledger with expandable children; “By model” ledger with session sub rows; no group totals on by-model |
| Tags | none | exact/est + risk-low/medium/high ledger-grammar tags |
| Dialog | Raw context: wire-order tape + filterable list + mono viewer + prev/next + copy | session drilldown: `--fit` 860 px, treemap + ledger |
| Motion | 115 ms page grace, 60 ms raw grace | 115 ms |
| Footer | gauge · estimator · counts · scale | none (or single meta line) |
| Base | 13 px / 1.35; ≤640 → 12.5 | 13 px / 1.35; ≤760 → 12.5 shell |

Shared verbatim: colour bridge & fallbacks (all 15 roles), typography scale, radii,
hairlines, row anatomy, dimming matrix, motion durations, focus ring, reduced motion,
420 px rules, icon set.

---

## 13. File map

| File | What it is |
| --- | --- |
| `design-spec.md` | this document |
| `tokens.json` | machine-readable values: bridge, palette, category tables, dimming, type, layout, thresholds, motion, icon paths, kits/source class prefixes; `extensions` carries the derived-component values (§6.12) |
| `tokens.css` | `:root` custom properties (bridge + fallbacks + category hues + motion + dimming) and `.cx-theme` fallback theme |
| `context-ui.css` | reusable `cx-` component stylesheet — source components (shell, topbar, chips, hero, rail, treemap, charts, ledger, tags, status, dialog, tape, raw viewer) then **Derived components** (buttons, fields, menu, overlays, selection, tabs, table, feedback), responsive, reduced motion |
| `context-ui.js` | vanilla runtime: formatters, icon renderer, `graceHover`, `layoutTreemap`, `buildMap` |
| `shell.html` | gallery template consumed by `build.py` (contains the specimen markup/CSS/JS) |
| `build.py` | inlines tokens.css, context-ui.css, context-ui.js, tokens.json into `index.html`; `--check` diffs |
| `index.html` | self-contained living specimen (no fetch, no CDN) — generated |
| `starter.html` | minimal working app shell using the kit |
| `hermes-context.json` | per-source inventory: categories, components, interactions, class map |
| `token-lens.json` | per-source inventory for Token Lens v0.4 |
| `cover.png` | 1440×900 screenshot of the specimen hero (Studio cover) |
| `screenshots/` | reference captures of the specimen: desktop sections (`01-hero` … `13-starter`), the extended components, and phone views (`mobile-01` … `mobile-04`) |

Rebuild: `python3 build.py` (then `python3 build.py --check` to verify).

### Source → kit class map

| Source (`hc-` / `tl-`) | Kit (`cx-`) |
| --- | --- |
| `hc-root` / `tl-root` | `cx-root` (plus `cx-scroll` wrapper) |
| `hc-title` / `tl-title` | `cx-title` |
| `hc-sel` | `cx-sel` |
| `hc-chips`/`tl-chips`, `hc-mode`/`tl-chip` | `cx-chips`, `cx-chip` |
| `hc-hero`/`tl-hero`, `hc-dot`/`tl-dot` | `cx-hero`, `cx-dot` |
| `hc-cache` | `cx-cache` |
| `hc-btn`/`tl-btn` (+ `icon`) | `cx-btn` / `cx-btn cx-btn--icon` |
| `hc-rail`/`tl-rail` (+ `-track`, `-segs`, `-seg`, `-notch`) | `cx-rail` … |
| `hc-map-tray`/`tl-map-tray`, `-map-inner`, `-tile`, `-tile-in`, `-tile-name/val/pct/tok/ico` | `cx-map-tray`, `cx-map-inner`, `cx-tile`, `cx-tile-in`, … |
| `hc-card`, `hc-dotgrid`, `hc-chart`, `hc-bar`, `hc-axis`, `hc-cache-card` … | `cx-card`, `cx-dotgrid`, `cx-chart`, `cx-bar`, `cx-axis`, `cx-cache-card` … |
| `tl-stackchart` / `tl-bar` / `tl-seg` | `cx-stackchart` / `cx-stackbar` / `cx-seg` |
| `hc-group`, `-group-h`, `-rows`, `-row`, `-row-lbl/hint/bar/tok/pct/chev` | `cx-group`, `cx-group-h`, `cx-rows`, `cx-row`, `cx-row-*` |
| `hc-sub`, `-sub-row`, `-sub-dot/lbl/tok/chev/footrow/note` | `cx-sub`, `cx-sub-*` |
| `hc-tag` / `tl-tag` (+ `exact`, `est`, `risk-*`) | `cx-tag` (+ `is-exact`, `is-est`, `is-risk-*`) |
| `hc-status`, `hc-warn`, `hc-skel` | `cx-status`, `cx-warn`, `cx-skel` |
| `hc-backdrop`, `hc-dialog`, `-dialog-h/b`, `-dialog-t` | `cx-backdrop`, `cx-dialog`, `cx-dialog-h/b`, `cx-dialog-t` |
| `hc-tape`, `-tape-frame/track/segs/seg/div/read` | `cx-tape`, `cx-tape-*` |
| `hc-raw-list`, `-raw-filter`, `hc-chip` (pill), `-raw-head`, `-raw-item`, `-raw-view`, `-raw-view-h`, `-nav-btn`, `-raw-pre` | `cx-raw-list`, `cx-raw-filter`, `cx-pill`, `cx-raw-head`, `cx-raw-item`, `cx-raw-view`, `cx-raw-view-h`, `cx-nav-btn`, `cx-raw-pre` |
| `tl-work`, `tl-savings`, `tl-sugg-title`, `tl-ev`, `tl-gate` | `cx-work`, `cx-savings`, `cx-sugg-title`, `cx-ev`, `cx-gate` |
| state classes `.on .sel .hov .dim1 .dim2 .open .tall .mini .soft .est` | `is-on .is-sel .is-hit .is-hov .is-dim-sel .is-dim-hov .is-open .is-tall .is-mini .is-soft .is-est` |

`is-dim-hov` = source `dim2` (hover-dim); `is-dim-sel` = source `dim1` (selection-dim).

Derived classes (§6.12) have no source counterpart: `cx-btn--primary/md/danger`,
`cx-field`, `cx-label`, `cx-hint`, `cx-error`, `cx-input--md/--bare`, `cx-textarea`,
`cx-search`, `cx-dropdown`, `cx-menu`, `cx-menu-item/label/sep/kbd/check`, `cx-tooltip`,
`cx-popover`, `cx-pop-title/body/foot`, `cx-check`, `cx-radio`, `cx-box`, `cx-switch`,
`cx-switch-track/thumb`, `cx-range`, `cx-tabs`, `cx-tab`, `cx-segmented`,
`cx-segmented-item`, `cx-crumbs`, `cx-tablewrap`, `cx-table`, `cx-progress`,
`cx-spinner`, `cx-kbd`, `cx-count`, `cx-avatar`, `cx-toast`, `cx-toasts`, `cx-link`.

## 14. Screenshots

`screenshots/` is the visual index to this document; every image is a real capture of
`index.html` or `starter.html` at 1440×1000 (desktop) or 390×844 @2× (phone).

| File | Shows |
| --- | --- |
| `01-hero.png` | title, lede, metadata, section nav (7 sections), foundations stats |
| `02-colour-tokens.png` | 16 role swatches with host-variable bridges |
| `03-category-hues.png` | Context 17 + Token Lens 12 hue grids and the three recipes |
| `04-type-scale.png` | type specimen rows and number-format notes |
| `05-components-header.png` | topbar & chips, hero header, rings, compaction rail |
| `06-treemap-ledger.png` | interactive treemap + ledger, Files selected and expanded |
| `07-charts.png` | Added / Total / Cache strip and the stacked time series |
| `08-finding-tags-status.png` | finding block, ledger-grammar tags, status cards, skeleton |
| `09-raw-dialog.png` | Raw context dialog: wire-order tape, filterable list, mono viewer (Files picked) |
| `10-extended-buttons-fields.png` | §6.12.1–6.12.2 buttons and fields |
| `11-extended-menu.png` | §6.12.3 dropdown menu open — check, kbd hints, danger item |
| `12-extended-selection-tabs.png` | §6.12.5–6.12.6 checkbox/radio/switch/range, tabs, segmented, crumbs, pager |
| `13-extended-feedback-table.png` | §6.12.4–6.12.8 tooltip, popover, progress, spinner, kbd, data table |
| `14-command-palette.png` | §6.12.9 command palette composition and the motion section |
| `15-starter-shell.png` | `starter.html` — the minimal app shell on the kit |
| `mobile-01-hero.png` | phone hero (390 px): title, nav strip, start of foundations |
| `mobile-02-colour.png` | phone colour section: role swatch cards |
| `mobile-03-treemap.png` | phone treemap + ledger (labels dropped on small tiles by design) |
| `mobile-04-dialog.png` | phone Raw context dialog: stacked list over viewer |
| `mobile-05-extended.png` | phone extended components: buttons, fields |

# HeroUI coverage atlas — Tactile UI (Doop canvas `c4ZFEpJzAN`)

Date: 2026-12-16

Source list: <https://heroui.com/en/docs/react/components> (148 components, 73 Free / 75 Pro).
Canvas: `c4ZFEpJzAN` — "new-design-system". Inventory: 131 Tactile components + 10 legacy v0.1 components = 141 Doop components; 3 pages (Foundations, Reference, Components); 7 group frames on Components.

Method: mapped from Doop `get_canvas` component signatures; ambiguous partials audited with `get_component`. Status is about **design coverage on the canvas**, not production React code.

## Status legend

- **have** — a Tactile component directly covers the HeroUI component.
- **partial** — an existing Tactile component is a close analog or covers part of it. Do not duplicate it; extend it or alias it in this atlas.
- **missing** — no Tactile equivalent on the canvas yet.

## Summary

**59 have · 30 partial · 59 missing** across 148 HeroUI components.
**Free tier: 64 of 73 covered** (have or partial); **9 Free-tier gaps** remain.

| Category | Total | Have | Partial | Missing |
|---|---:|---:|---:|---:|
| Buttons | 6 | 3 | 1 | 2 |
| Forms | 27 | 10 | 6 | 11 |
| Date and Time | 6 | 3 | 1 | 2 |
| Navigation | 14 | 9 | 4 | 1 |
| Overlays | 8 | 7 | 0 | 1 |
| Collections | 3 | 0 | 3 | 0 |
| Controls | 2 | 2 | 0 | 0 |
| Feedback | 10 | 6 | 4 | 0 |
| Layout | 5 | 4 | 1 | 0 |
| Media | 2 | 2 | 0 | 0 |
| Pickers | 3 | 3 | 0 | 0 |
| Typography | 2 | 2 | 0 | 0 |
| Data Display | 21 | 7 | 6 | 8 |
| Charts | 8 | 0 | 0 | 8 |
| AI | 19 | 0 | 0 | 19 |
| Colors | 6 | 1 | 3 | 2 |
| Utilities | 1 | 0 | 1 | 0 |
| Voice | 5 | 0 | 0 | 5 |
| **Total** | **148** | **59** | **30** | **59** |

### Free-tier gaps (9)

- CloseButton (Buttons)
- CheckboxGroup (Forms)
- Fieldset (Forms)
- InputGroup (Forms)
- DateRangePicker (Date and Time)
- RangeCalendar (Date and Time)
- DisclosureGroup (Navigation)
- ColorArea (Colors)
- ColorSlider (Colors)

### Missing concentrated in specialist sets

- Charts: 8
- AI: 19
- Voice: 5
- Everything else missing: 27 (18 Pro, 9 Free)

## Full mapping

### Buttons — 6 (3 have / 1 partial / 2 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| Button | free | have | Tactile Button / Icon Button / Pill | Primary, icon and pill button variants |
| ButtonGroup | free | have | Tactile Button Group |  |
| CloseButton | free | missing | — | Small close/dismiss button primitive |
| EmojiReactionButton | pro | missing | — | Defer: emoji reaction + count |
| ToggleButton | free | have | Tactile Toggle Button |  |
| ToggleButtonGroup | free | partial | Tactile Segmented Control / Mode Tabs | Single-select segmented exists; multi-select + arbitrary items needed |

### Forms — 27 (10 have / 6 partial / 11 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| CellColorPicker | pro | missing | — | Defer: settings-cell color picker |
| CellSelect | pro | missing | — | Defer: settings-cell select |
| CellSlider | pro | missing | — | Defer: settings-cell slider |
| CellSwitch | pro | missing | — | Defer: settings-cell switch |
| Checkbox | free | have | Tactile Checkbox |  |
| CheckboxButtonGroup | pro | missing | — | Pro button-card checkbox group |
| CheckboxGroup | free | missing | — | Phase 1: group + Select-all/indeterminate |
| Description | free | partial | Tactile Form Input hint | Hint line exists; no standalone Description primitive |
| DropZone | pro | have | Tactile File Upload | Drag/drop wired in code |
| ErrorMessage | free | partial | Tactile Form Input state=error | Error styling exists; no standalone ErrorMessage primitive |
| FieldError | free | partial | Tactile Form Input state=error | No standalone FieldError primitive |
| Fieldset | free | missing | — | Phase 1: legend/description/actions grouping |
| Form | free | have | Tactile Form |  |
| InlineSelect | pro | missing | — | Defer: inline text select |
| Input | free | have | Tactile Form Input / Typebox Input |  |
| InputGroup | free | missing | — | Phase 1: prefix/suffix grouping |
| InputOTP | free | have | Tactile Pin Input |  |
| Label | free | partial | Tactile Form Input label | Label baked into field; no standalone Label primitive |
| NativeSelect | pro | partial | Tactile Select | Menu-button select is not a native-select wrapper |
| NumberField | free | have | Tactile Number Input | Includes stepper buttons |
| NumberStepper | pro | partial | Tactile Number Input | Stepper is embedded in the number field |
| RadioButtonGroup | pro | missing | — | Defer: card-style radio button group |
| RadioGroup | free | have | Tactile Radio Group |  |
| RichTextEditor | pro | missing | — | Defer: Tiptap-based editor, heavy dependency |
| SearchField | free | have | Tactile Search Input |  |
| TextArea | free | have | Tactile Textarea |  |
| TextField | free | have | Tactile Form Input |  |

### Date and Time — 6 (3 have / 1 partial / 2 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| Calendar | free | have | Tactile Calendar |  |
| DateField | free | partial | Tactile Date Picker field | Field exists inside Date Picker only |
| DatePicker | free | have | Tactile Date Picker |  |
| DateRangePicker | free | missing | — | Phase 1: range input + two-month calendar |
| RangeCalendar | free | missing | — | Phase 1: range selection grid |
| TimeField | free | have | Tactile Time Picker |  |

### Navigation — 14 (9 have / 4 partial / 1 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| Accordion | free | partial | Tactile Fold | Fold is sub-action fold; no content panel accordion |
| AppLayout | pro | partial | Tactile Navbar / Sidebar / Navigation Rail / Bottom Nav | Pieces exist; no scaffold layout composition |
| Breadcrumbs | free | have | Tactile Breadcrumbs |  |
| Command | pro | partial | Tactile Palette / Palette Groups | Palette covers command search; no generic Command API |
| ContextMenu | pro | have | Tactile Context Menu |  |
| Disclosure | free | partial | Tactile Fold | No collapsible content section primitive |
| DisclosureGroup | free | missing | — | Phase 1: coordinated expanded states |
| Link | free | have | Tactile Link |  |
| Navbar | pro | have | Tactile Navbar |  |
| Pagination | free | have | Tactile Pagination |  |
| Segment | pro | have | Tactile Segmented Control |  |
| Sidebar | pro | have | Tactile Sidebar |  |
| Stepper | pro | have | Tactile Stepper |  |
| Tabs | free | have | Tactile Tabs / Mode Tabs |  |

### Overlays — 8 (7 have / 0 partial / 1 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| AlertDialog | free | have | Tactile Alert Dialog |  |
| Drawer | free | have | Tactile Drawer |  |
| EmojiPicker | pro | missing | — | Phase 1/2: searchable emoji grid |
| Modal | free | have | Tactile Dialog |  |
| Popover | free | have | Tactile Popover |  |
| Sheet | free | have | Tactile Sheet / Bottom Sheet |  |
| Toast | free | have | Tactile Toast |  |
| Tooltip | free | have | Tactile Tooltip |  |

### Collections — 3 (0 have / 3 partial / 0 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| Dropdown | free | partial | Tactile Menu / Menu Item | Menu pieces exist; no trigger + dropdown root |
| ListBox | free | partial | Tactile Select / Combobox options | No standalone selectable ListBox primitive |
| TagGroup | free | partial | Tactile Tag / MultiSelect tags | Single Tag exists; no focusable removable group |

### Controls — 2 (2 have / 0 partial / 0 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| Slider | free | have | Tactile Slider |  |
| Switch | free | have | Tactile Switch |  |

### Feedback — 10 (6 have / 4 partial / 0 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| Alert | free | have | Tactile Alert |  |
| Meter | free | have | Tactile Meter |  |
| NumberValue | pro | partial | Tactile Stat | No locale-aware number formatter component |
| PressableFeedback | pro | partial | Tactile Button press physics | Press physics baked into buttons; no generic wrapper |
| ProgressBar | free | have | Tactile Progress Bar |  |
| ProgressCircle | free | partial | Tactile Ring Button | Ring is button-rim progress; no standalone circle |
| Rating | pro | have | Tactile Rating |  |
| Skeleton | free | have | Tactile Skeleton |  |
| Spinner | free | have | Tactile Spinner |  |
| TrendChip | pro | partial | Tactile Stat delta / Tag | No standalone trend chip |

### Layout — 5 (4 have / 1 partial / 0 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| Card | free | have | Tactile Card |  |
| Resizable | pro | have | Tactile Resizable |  |
| Separator | free | have | Tactile Divider |  |
| Surface | free | have | Tactile Box / Card |  |
| Toolbar | free | partial | Tactile Menubar / Contents Nav / Dock | No generic arrow-key toolbar container |

### Media — 2 (2 have / 0 partial / 0 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| Avatar | free | have | Tactile Avatar |  |
| AvatarGroup | free | have | Tactile Avatar Group |  |

### Pickers — 3 (3 have / 0 partial / 0 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| Autocomplete | free | have | Tactile Combobox | Combobox covers filtered autocomplete too |
| ComboBox | free | have | Tactile Combobox |  |
| Select | free | have | Tactile Select |  |

### Typography — 2 (2 have / 0 partial / 0 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| Kbd | free | have | Tactile Keycap |  |
| Typography | free | have | Tactile Heading / Text / Blockquote |  |

### Data Display — 21 (7 have / 6 partial / 8 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| ActionBar | pro | missing | — | Defer: contextual floating toolbar |
| Agenda | pro | missing | — | Defer: drag calendar agenda; heavy |
| Badge | free | have | Tactile Badge |  |
| Carousel | pro | have | Tactile Carousel |  |
| Chip | free | have | Tactile Tag |  |
| DataGrid | pro | missing | — | Defer: sorting/pinning/virtualisation; extends Table |
| EmptyState | pro | have | Tactile Empty State |  |
| FileTree | pro | partial | Tactile TreeView | Tree exists; no file icons/drag/multi-select |
| FloatingTOC | pro | partial | Tactile Contents Nav | Static links; no scroll tracking/floating rail |
| HoloCard | pro | missing | — | Defer: pointer-tracked 3D glare card |
| HoverCard | pro | have | Tactile Hover Card |  |
| ItemCard | pro | partial | Tactile Card / List Row | No icon+trailing-action list card |
| ItemCardGroup | pro | missing | — | Defer: list/grid grouping with section headers |
| Kanban | pro | missing | — | Defer: drag-and-drop board |
| KPI | pro | partial | Tactile Stat | Stat covers metric+delta; no sparkline/trend chip |
| KPIGroup | pro | missing | — | Defer: layout grouping for KPIs |
| ListView | pro | partial | Tactile List Row / TreeView | No single-column keyboard-selectable list |
| Map | pro | missing | — | Defer/skip: needs MapLibre; out of zero-dependency scope |
| Table | free | have | Tactile Table |  |
| Timeline | pro | have | Tactile Timeline |  |
| Widget | pro | partial | Tactile Card | No shell + elevated content area container |

### Charts — 8 (0 have / 0 partial / 8 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| AreaChart | pro | missing | — | Phase 3: token-driven SVG chart set |
| BarChart | pro | missing | — | Phase 3 |
| ChartTooltip | pro | missing | — | Phase 3 |
| ComposedChart | pro | missing | — | Phase 3 |
| LineChart | pro | missing | — | Phase 3 |
| PieChart | pro | missing | — | Phase 3 |
| RadarChart | pro | missing | — | Phase 3 |
| RadialChart | pro | missing | — | Phase 3 |

### AI — 19 (0 have / 0 partial / 19 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| AgentProgress | pro | missing | — | Phase 3: AI set |
| ApprovalCard | pro | missing | — | Phase 3: AI set |
| ChainOfThought | pro | missing | — | Phase 3: AI set |
| ChatAttachment | pro | missing | — | Phase 3: AI set |
| ChatConversation | pro | missing | — | Phase 3: AI set |
| ChatListView | pro | missing | — | Phase 3: AI set |
| ChatLoader | pro | missing | — | Phase 3: AI set |
| ChatMessage | pro | missing | — | Phase 3: AI set |
| ChatMessageActions | pro | missing | — | Phase 3: AI set |
| ChatSource | pro | missing | — | Phase 3: AI set |
| ChatTool | pro | missing | — | Phase 3: AI set |
| CodeBlock | pro | missing | — | Phase 3: AI set |
| Loader | pro | missing | — | Phase 3: AI set |
| Markdown | pro | missing | — | Phase 3: AI set |
| ModelSelector | pro | missing | — | Phase 3: AI set |
| PromptInput | pro | missing | — | Phase 3: AI set (extends Typebox/Keycap) |
| PromptSuggestion | pro | missing | — | Phase 3: AI set |
| Reasoning | pro | missing | — | Phase 3: AI set |
| TextShimmer | pro | missing | — | Phase 3: AI set |

### Colors — 6 (1 have / 3 partial / 2 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| ColorArea | free | missing | — | Phase 1: 2D saturation/value area |
| ColorField | free | partial | Tactile Color Picker field | Field + hex exist inside Color Picker popover |
| ColorPicker | free | partial | Tactile Color Picker | Preset swatch popover; no area/slider composition |
| ColorSlider | free | missing | — | Phase 1: channel slider |
| ColorSwatch | free | have | Tactile Swatch |  |
| ColorSwatchPicker | free | partial | Tactile Preset Grid / Theme Picker Popover | Theme presets only; no generic swatch picker API |

### Utilities — 1 (0 have / 1 partial / 0 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| ScrollShadow | free | partial | Tactile ScrollArea | Scrollable region exists; no edge shadow indicator |

### Voice — 5 (0 have / 0 partial / 5 missing)

| HeroUI component | Tier | Status | Tactile / canvas equivalent | Notes |
|---|---|---|---|---|
| AudioPlayer | pro | missing | — | Phase 3: Voice set; natural fit with Tactile audio |
| MicSelector | pro | missing | — | Phase 3: Voice set |
| SpeechInput | pro | missing | — | Phase 3: Voice set |
| VoiceVisualizer | pro | missing | — | Phase 3: Voice set |
| Waveform | pro | missing | — | Phase 3: Voice set (WebAudio analyser) |

## Canvas inventory audit

### Pages
- **Foundations** — `01 · Foundations — Six tokens, four materials`, `02 · Components — Tactile kit in use`, `Patterns — Recipes in use`
- **Reference** — four gallery frames (Linen, Paper, Blueprint, Graphite)
- **Components** — 7 group frames (all live `<doop-use>` instances) + single-component main frames

### 7 showcase groups
1. `01 · Primitives — buttons, pills, controls` — 40 cells
2. `02 · Surfaces & Overlays — cards, dialogs, popovers` — 23 cells
3. `03 · Navigation & Menus` — 14 cells
4. `04 · Data Display` — 15 cells
5. `05 · Feedback & Status` — 11 cells
6. `06 · Tactile-Specific — voice, HUD, canvas` — 18 cells
7. `07 · Foundations & Product Shell` — 20 cells

### Legacy v0.1 components (10, unused)

All 10 non-Tactile components have **0 instances** and **no main frame** on the canvas — orphaned from the retired v0.1 system. Recommendation: retire after owner confirmation.

| Component | Instances | Main frame | Recommendation |
|---|---:|---|---|
| Badge | 0 | — | retire candidate (unused, no main frame) |
| Button | 0 | — | retire candidate (unused, no main frame) |
| Callout | 0 | — | retire candidate (unused, no main frame) |
| Card | 0 | — | retire candidate (unused, no main frame) |
| filter-chip | 0 | — | retire candidate (unused, no main frame) |
| Input | 0 | — | retire candidate (unused, no main frame) |
| list-row | 0 | — | retire candidate (unused, no main frame) |
| NavItem | 0 | — | retire candidate (unused, no main frame) |
| tag | 0 | — | retire candidate (unused, no main frame) |
| thematic-chip | 0 | — | retire candidate (unused, no main frame) |

Note: legacy `Button` / `Badge` / `Card` names overlap with `Tactile Button` / `Tactile Badge` / `Tactile Card`; keep the `Tactile ` prefix on the live set.

### Overlap / alias decisions

- Keep single components and map HeroUI names to them: Fold (Accordion/Disclosure), Palette (Command), Tag (Chip), Keycap (Kbd), File Upload (DropZone), Pin Input (InputOTP), ScrollArea (ScrollShadow), Combobox (ComboBox/Autocomplete), Segmented Control (Segment/ToggleButtonGroup single-select), Box/Card (Surface), Stat (KPI/NumberValue/TrendChip), Contents Nav (FloatingTOC), TreeView (FileTree).
- Existing group frames and component names stay unchanged. HeroUI PascalCase names live only as reference keys in this atlas.

### PARKED (5, preserved)

- Tactile Marquee Overlay
- Tactile Param Handle
- Tactile Swatch Button
- Tactile Sound Toggle
- Tactile Gesture Dim

## Next phases

- **Phase 1** — close the 9 Free-tier gaps (`CloseButton`, `CheckboxGroup`, `Fieldset`, `InputGroup`, `DateRangePicker`, `RangeCalendar`, `DisclosureGroup`, `ColorArea`, `ColorSlider`) and promote cheap partials (Label, Description, ErrorMessage/FieldError, CheckboxButtonGroup, RadioButtonGroup, ColorField, ProgressCircle, TrendChip/NumberValue, PressableFeedback, Toolbar, ScrollShadow, Disclosure/Accordion content panel, Command, Dropdown/ListBox/TagGroup).
- **Phase 2** — missing Pro application blocks (DataGrid, ItemCard/Group, KPI/Group, ActionBar, EmojiPicker, FileTree/FloatingTOC promotion, AppLayout composition). Defer or skip heavy dependencies: Map, RichTextEditor, Agenda, Kanban, HoloCard.
- **Phase 3** — specialist sets in their own groups/pages: Voice (5), Charts (8), AI (19).

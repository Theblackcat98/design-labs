# Spindle — marketing site

One-page, scroll-driven marketing site for **Spindle**, an AI agent orchestration
app. Tagline: *Talk to one. Work with all.*

Built with Next.js 15 (App Router) + TypeScript strict, Tailwind (mapped to CSS
tokens), GSAP + ScrollTrigger, Lenis, and framer-motion for small
micro-interactions only. All visuals are inline SVG/canvas — no image assets
except the generated OG image and apple icon.

## Install / run / build

```bash
npm install        # install dependencies
npm run dev        # dev server on http://localhost:3000
npm run build      # production build
npm start          # serve the production build
npm run start:lan  # serve on 0.0.0.0:3000 (LAN access)
npm run lint       # eslint (next/core-web-vitals + typescript)
npm run format     # prettier
npm run icons      # regenerate app/apple-icon.png (no image deps)
```

Node 20+ required (tested on Node 22).

## Where to edit things

| What | File |
| --- | --- |
| **All copy** (headlines, body, FAQ, pricing, voices, footer, meta) | `lib/copy.ts` |
| **Design tokens** (colors, type scale, spacing, radii, shadows, motion, z-ladder, agent hues, mood stops reference) | `styles/tokens.css` |
| **Agents** (names, hues, roles, tags, which projects they work in) | `lib/agents.ts` |
| **Projects** (glyph, codename, descriptor, crew, lane geometry) | `lib/projects.ts` |
| **Master thread anchors** (where the gold thread runs through each section) | `lib/thread-anchors.ts` |
| **Mood gradient stops** (per-section background wash) | `components/background/MoodGradient.tsx` (`STOPS`) |
| **Tailwind token mapping** | `tailwind.config.ts` |
| **Global component classes** (buttons, cards, windows, chips, hairlines) | `app/globals.css` |
| **Layout/animation utilities + keyframes** | `styles/utilities.css` |
| **Pricing light interlude overrides** | `styles/light-theme.css` |
| **Fonts** (Instrument Serif / Geist / Geist Mono via `next/font`) | `app/layout.tsx` + `styles/fonts.css` |

## Structure

```
app/            layout, page, 404, OG image, favicon, apple icon
components/
  ui/           Button, Chip, Card, Window, Tabs, Accordion, Toggle, Input,
                Toast, Modal, VideoModal, AgentIcon, Glyph, SectionHeader,
                SpindleMark
  layout/       Nav, Footer, ProgressRail, Cursor, Grain (bg), Preloader,
                BackToTop, CookieNotice, MobileCta, DebugOverlay,
                ProjectHighlight, ClientProviders
  thread/       MasterThread, BranchThread, NeedleHead
  background/   MoodGradient, ParticleField, AmbientOrb, Grain
sections/       Hero, Problem, Architecture (How It Works), InAction, Crew,
                Capabilities, UnderTheHood, UseCases, Compare, Pricing,
                Voices, Faq, FinalCta (Access)
hooks/          useLenis, useScrollState (store), useMasterThread, useMagnetic,
                useInView, useReducedMotion, useMedia
lib/            copy.ts, agents.ts, projects.ts, analytics.ts, thread-anchors.ts
lib/motion/     gsap-setup, easings, thread-math (Catmull-Rom/path sampling),
                springs, split-text (custom SplitText replacement),
                flip-lanes (scrub-safe FLIP replacement)
styles/         tokens.css, base.css, utilities.css, light-theme.css, fonts.css
scripts/        make-icons.mjs (hand-rolled PNG encoder for apple-icon.png)
```

## Architecture notes (the non-obvious parts)

- **One scroll source of truth.** `hooks/useScrollState.ts` exports a module
  singleton. `useLenis` runs the single GSAP ticker that feeds it; it writes the
  runtime CSS vars (`--scroll-progress`, `--scroll-velocity`, `--scroll-dir`,
  `--head-x/--head-y`) every frame. React components subscribe to a *discrete*
  snapshot (active section, direction) via `useSyncExternalStore`; 60fps
  consumers (thread, particles, orb, grain, cursor) subscribe imperatively with
  `useScrollFrame` so scrolling never re-renders React.
- **Master thread.** `lib/thread-anchors.ts` places one anchor per section
  (x as % of viewport, y as a fraction of section height). The engine
  (`hooks/useMasterThread.ts`) rebuilds a Catmull-Rom → Bézier path on
  resize, scrubs `stroke-dashoffset` so the drawn end sits at the viewport's
  40% line, and rides a needle head via `getPointAtLength`. Velocity sway uses
  a damped spring (stiffness 120 / damping 14); scrolling up dims the thread to
  70%. Below 768px the thread moves to the left gutter (1.5px stroke).
- **No GSAP club plugins.** SplitText is replaced by `lib/motion/split-text.ts`
  (custom masked-line splitter); MotionPath is replaced by path sampling in
  `lib/motion/thread-math.ts`; Flip is replaced by scrub-safe transform
  slot-swaps in `lib/motion/flip-lanes.ts` (Flip is event-based and cannot
  scrub, and every reorder on this site lives inside a scrubbed timeline).
- **Mood + paper interlude.** `MoodGradient` tweens two radial washes between
  per-section keyframes and drives `--paper-mix` (0→1 over the first 30% of
  Pricing, back over the last 20%). Every semantic color in `tokens.css` mixes
  through `--paper-mix`, so the whole page — including the master thread via
  `--thread-stroke` — crosses into the light interlude and back. The
  `<meta theme-color>` tweens at the same boundary.
- **Reduced motion.** Every pinned/scrubbed section has a static end-state
  branch (`gsap.matchMedia`-style two-branch pattern via `useReducedMotion`);
  reveals become fade-only; particles, cursor, orb motion and loops are
  disabled.
- **Analytics.** `lib/analytics.ts` is a vendor-free stub
  (`cta_click`, `video_open`, `pricing_toggle`, `faq_open`, `section_view`,
  `signup_submit`). Implement `track`'s forwarding to wire a real provider;
  call sites never change.
- **Placeholders.** Hood stats (`6× / 0 / <200ms / 99.9%`) and the Voices
  quotes are marked `// PLACEHOLDER` in `lib/copy.ts` — swap before launch.
  The video modal shows a labeled poster frame (no real asset yet).

## Debugging

Append `?debug=1` to the URL for a glass overlay showing scroll progress,
velocity, direction, active section and FPS.

## Accessibility

- ARIA patterns: accordion (FAQ), tabs (Use Cases), slider (Compare),
  dialog (video modal), toggle (pricing), skip link, focus-visible rings.
- WCAG AA contrast on all text tokens; `prefers-reduced-motion` fully honored.
- JSON-LD: SoftwareApplication + FAQPage (see `app/page.tsx`).
- No-JS: the page renders statically; a `<noscript>` banner links to the
  signup form.
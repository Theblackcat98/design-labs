'use client';

/* ==========================================================================
   MoodGradient + mood engine (§4.1, §6.3).
   A fixed layer whose two radial washes tween continuously between per-section
   moods. Keyframes sit at each section's vertical center; the writer lerps
   color + position between neighbors every frame — no hard cuts, fully
   reversible. Also drives:
     - --paper-mix (Pricing light interlude: up over the first 30%, back over
       the last 20%) and the <meta theme-color> tween at that boundary
     - --access-glow (the Final CTA swell)
     - Crew hue override (active agent hue at 16% / 6%)
   ========================================================================== */

import { useEffect, useRef } from 'react';
import { scrollStore } from '@/hooks/useScrollState';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { type SectionId } from '@/lib/copy';

type RGBA = [number, number, number, number];

interface MoodStop {
  a: RGBA;
  b: RGBA;
  x: number; // %
  y: number; // %
}

const STOPS: Record<SectionId, MoodStop> = {
  hero: { a: [255, 138, 61, 0.16], b: [255, 180, 84, 0.05], x: 50, y: 110 },
  problem: { a: [255, 93, 93, 0.1], b: [110, 106, 124, 0.18], x: 50, y: 40 },
  how: { a: [99, 82, 255, 0.22], b: [183, 156, 255, 0.08], x: 50, y: 55 },
  action: { a: [124, 196, 255, 0.1], b: [255, 180, 84, 0.06], x: 70, y: 50 },
  crew: { a: [255, 180, 84, 0.1], b: [255, 180, 84, 0.04], x: 50, y: 50 }, // overridden by active hue
  capabilities: { a: [255, 180, 84, 0.07], b: [183, 156, 255, 0.06], x: 20, y: 30 },
  hood: { a: [244, 241, 234, 0.025], b: [0, 0, 0, 0], x: 50, y: 50 },
  usecases: { a: [255, 196, 140, 0.08], b: [255, 180, 84, 0.04], x: 62, y: 40 },
  compare: { a: [244, 241, 234, 0.04], b: [0, 0, 0, 0], x: 50, y: 50 },
  pricing: { a: [255, 180, 84, 0.05], b: [255, 180, 84, 0.02], x: 50, y: 50 },
  voices: { a: [255, 180, 84, 0.05], b: [0, 0, 0, 0], x: 10, y: 30 },
  faq: { a: [255, 180, 84, 0.05], b: [0, 0, 0, 0], x: 10, y: 30 },
  access: { a: [255, 180, 84, 0.3], b: [255, 138, 61, 0.12], x: 50, y: 50 },
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpRGBA = (a: RGBA, b: RGBA, t: number): RGBA => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
  lerp(a[3], b[3], t),
];
const rgba = (c: RGBA) => `rgba(${c[0].toFixed(0)},${c[1].toFixed(0)},${c[2].toFixed(0)},${c[3].toFixed(3)})`;
const smoothstep = (t: number) => t * t * (3 - 2 * t);

export function MoodGradient() {
  const reduced = useReducedMotion();
  const metaRef = useRef<HTMLMetaElement | null>(null);
  const lastPaper = useRef(-1);
  const lastTheme = useRef('');

  useEffect(() => {
    metaRef.current = document.querySelector('meta[name="theme-color"]');

    const write = (s: typeof scrollStore) => {
      const f = s.frame;
      const root = document.documentElement.style;
      const mid = f.y + f.vh * 0.5;

      // --- paper mix (Pricing) -----------------------------------------
      let paperMix = 0;
      const pricing = s.sections.find((m) => m.id === 'pricing');
      if (pricing && pricing.height > 0) {
        const t = (mid - pricing.top) / pricing.height;
        const rise = smoothstep(Math.min(1, Math.max(0, t / 0.3)));
        const fall = smoothstep(Math.min(1, Math.max(0, (1 - t) / 0.2)));
        paperMix = Math.min(rise, fall);
      }
      s.extras.paperMix = paperMix;
      root.setProperty('--paper-mix', paperMix.toFixed(4));

      // theme-color tween at the Pricing boundary (§4.1)
      if (metaRef.current && Math.abs(paperMix - lastPaper.current) > 0.01) {
        const c: RGBA = [
          lerp(11, 243, paperMix),
          lerp(10, 239, paperMix),
          lerp(15, 230, paperMix),
          1,
        ];
        const hex = `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
        if (hex !== lastTheme.current) {
          metaRef.current.content = hex;
          lastTheme.current = hex;
        }
        lastPaper.current = paperMix;
      }

      // --- access glow swell -------------------------------------------
      const access = s.sections.find((m) => m.id === 'access');
      let accessGlow = 0;
      if (access && access.height > 0) {
        const t = (mid - access.top) / access.height;
        accessGlow = smoothstep(Math.min(1, Math.max(0, (t - 0.15) / 0.6)));
      }
      s.extras.accessGlow = accessGlow;
      root.setProperty('--access-glow', accessGlow.toFixed(3));

      if (reduced) {
        // Static: hero mood only, no tweening.
        const hero = STOPS.hero;
        root.setProperty('--mood-a', rgba(hero.a));
        root.setProperty('--mood-b', rgba(hero.b));
        root.setProperty('--mood-x', `${hero.x}%`);
        root.setProperty('--mood-y', `${hero.y}%`);
        return;
      }

      // --- mood keyframes at section centers ---------------------------
      const keys = s.sections
        .map((m) => ({ y: m.top + m.height * 0.5, stop: STOPS[m.id] }))
        .filter((k) => k.stop)
        .sort((p, q) => p.y - q.y);
      if (keys.length === 0) return;

      // Find surrounding keyframes for the viewport mid-line.
      let i = 0;
      while (i < keys.length - 1 && keys[i + 1]!.y < mid) i++;
      const k0 = keys[i]!;
      const k1 = keys[Math.min(i + 1, keys.length - 1)]!;
      const span = k1.y - k0.y;
      const t = span > 0 ? smoothstep(Math.min(1, Math.max(0, (mid - k0.y) / span))) : 0;

      let a = lerpRGBA(k0.stop.a, k1.stop.a, t);
      let b = lerpRGBA(k0.stop.b, k1.stop.b, t);
      const x = lerp(k0.stop.x, k1.stop.x, t);
      const y = lerp(k0.stop.y, k1.stop.y, t);

      // Crew override: active agent hue at 16% / 6% (§4.1).
      const activeId = s.sections[f.activeIndex]?.id;
      if (activeId === 'crew') {
        const hue = s.extras.crewHue as number[] | undefined;
        if (hue && hue.length >= 3) {
          a = [hue[0], hue[1], hue[2], 0.16];
          b = [hue[0], hue[1], hue[2], 0.06];
        }
      }

      root.setProperty('--mood-a', rgba(a));
      root.setProperty('--mood-b', rgba(b));
      root.setProperty('--mood-x', `${x.toFixed(2)}%`);
      root.setProperty('--mood-y', `${y.toFixed(2)}%`);
    };

    const unsub = scrollStore.onFrame(write);
    write(scrollStore);
    return unsub;
  }, [reduced]);

  return <div className="mood-gradient" aria-hidden="true" />;
}
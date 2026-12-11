'use client';

import { useEffect, useRef } from 'react';
import { gsap, configureGSAP } from '@/lib/motion/gsap-setup';
import { smoothPath, type Pt } from '@/lib/motion/thread-math';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useMedia } from '@/hooks/useMedia';
import { PROBLEM } from '@/lib/copy';

const CX = 720;
const CY = 450;

/** Deterministic PRNG so the knot is identical on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseRgb(css: string): [number, number, number] {
  const m = css.trim().match(/^#([0-9a-f]{6})$/i);
  if (m) {
    const n = parseInt(m[1]!, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return [244, 241, 234];
}

interface ThreadDef {
  tangled: Pt[];
  straight: Pt[];
  hue: [number, number, number];
  speed: number;
  phase: number;
}

interface TabDef {
  x: number;
  y: number;
  rot: number;
  speed: number;
  phase: number;
  text: string;
}

/**
 * The Problem (§7.3) — "The tab problem". Pinned +220vh.
 * Scrub phases:
 *   0–0.35   tabs drift/jitter at three speeds, knot tightens, counter counts up
 *   0.35–0.45 peak chaos — a sudden stillness ("held breath")
 *   0.45–0.85 the knot unravels: tangled Béziers lerp to straight verticals,
 *             all threads merge into one gold line at x=50%; tabs collapse in
 *   0.85–1    the H2 swaps (masked line transition) to "Now there's one."
 */
export function Problem() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRefs = useRef<Array<SVGPathElement | null>>([]);
  const tabRefs = useRef<Array<HTMLDivElement | null>>([]);
  const counterRef = useRef<HTMLSpanElement>(null);
  const h2aRef = useRef<HTMLDivElement>(null);
  const h2bRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const isMobile = useMedia('(max-width: 767px)');
  const count = isMobile ? 6 : 12;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const rnd = mulberry32(1337);

    // Resolve agent hues + gold once, from the tokens.
    const rootStyle = getComputedStyle(document.documentElement);
    const hues = ['--coral', '--mint', '--sky', '--violet', '--lemon', '--rose'].map((v) =>
      parseRgb(rootStyle.getPropertyValue(v)),
    );
    const gold = parseRgb(rootStyle.getPropertyValue('--filament-500'));

    // Build thread definitions: tangled control points vs. straight verticals.
    const threads: ThreadDef[] = Array.from({ length: count }, (_, i) => {
      const a = rnd() * Math.PI * 2;
      const r0 = 130 + rnd() * 250;
      const polar = (ang: number, r: number): Pt => ({
        x: CX + Math.cos(ang) * r,
        y: CY + Math.sin(ang) * r * 0.72,
      });
      const tangled: Pt[] = [
        polar(a, r0 * 0.35),
        polar(a + 2.1, r0),
        polar(a + 4.2, r0 * 0.8),
        polar(a + 1.3, r0 * 0.3),
      ];
      const straight: Pt[] = [
        { x: CX + (rnd() - 0.5) * 8, y: 140 },
        { x: CX, y: 340 },
        { x: CX, y: 560 },
        { x: CX + (rnd() - 0.5) * 8, y: 760 },
      ];
      return { tangled, straight, hue: hues[i % hues.length]!, speed: 0.6 + rnd() * 1.2, phase: rnd() * 6.28 };
    });

    // Tab fragments on a ring around the knot.
    const tabs: TabDef[] = Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + rnd() * 0.6;
      const r = 240 + rnd() * 200;
      return {
        x: CX + Math.cos(a) * r * 1.5,
        y: CY + Math.sin(a) * r,
        rot: (rnd() - 0.5) * 24,
        speed: 0.5 + rnd() * 1.4,
        phase: rnd() * 6.28,
        text: PROBLEM.tabFragments[i % PROBLEM.tabFragments.length]!,
      };
    });
    tabRefs.current.forEach((el, i) => {
      if (!el) return;
      const tab = tabs[i]!;
      el.style.left = `${(tab.x / 1440) * 100}%`;
      el.style.top = `${(tab.y / 900) * 100}%`;
      el.dataset.speed = String(tab.speed);
      el.dataset.phase = String(tab.phase);
      el.dataset.rot = String(tab.rot);
    });

    if (reduced) {
      // Static end state: one gold thread, no tabs.
      pathRefs.current.forEach((p, i) => {
        if (!p) return;
        p.setAttribute('d', smoothPath(threads[i]!.straight));
        p.style.stroke = `rgb(${gold.join(',')})`;
        p.style.opacity = i === 0 ? '1' : '0';
      });
      tabRefs.current.forEach((el) => el && (el.style.opacity = '0'));
      if (counterRef.current) counterRef.current.textContent = PROBLEM.counterEnd;
      if (h2aRef.current) h2aRef.current.style.opacity = '0';
      if (h2bRef.current) h2bRef.current.style.opacity = '1';
      return;
    }

    const { ScrollTrigger } = configureGSAP();
    const ctx = gsap.context(() => {
      const proxy = { t: 0 };
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=220%',
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      tl.to(proxy, {
        t: 1,
        ease: 'none',
        duration: 1,
        onUpdate: () => {
          const t = proxy.t;
          const now = performance.now() / 1000;

          // --- phase progress ------------------------------------------------
          // 0–0.35 tighten, 0.35–0.45 held breath, 0.45–0.85 unravel, 0.85+ swap
          const tighten = Math.min(1, t / 0.35);
          const hold = t > 0.35 && t < 0.45;
          const unravel = Math.min(1, Math.max(0, (t - 0.45) / 0.4));
          const easedUnravel = 1 - Math.pow(1 - unravel, 2.2);

          // --- threads -------------------------------------------------------
          pathRefs.current.forEach((p, i) => {
            if (!p) return;
            const th = threads[i]!;
            const jitterAmp = hold ? 0 : (1 - tighten) * 6 + (t < 0.35 ? 2 : 0);
            const pts: Pt[] = th.tangled.map((tp, k) => {
              const sp = th.straight[k]!;
              const x = tp.x + (sp.x - tp.x) * easedUnravel + Math.sin(now * 2.2 + th.phase + k) * jitterAmp * th.speed;
              const y = tp.y + (sp.y - tp.y) * easedUnravel + Math.cos(now * 1.7 + th.phase + k) * jitterAmp * 0.6;
              return { x, y };
            });
            p.setAttribute('d', smoothPath(pts));

            // Color: hue -> gold as the merge completes; last strand wins.
            const merge = Math.min(1, Math.max(0, (easedUnravel - 0.72) / 0.28));
            const r = th.hue[0] + (gold[0] - th.hue[0]) * merge;
            const g = th.hue[1] + (gold[1] - th.hue[1]) * merge;
            const b = th.hue[2] + (gold[2] - th.hue[2]) * merge;
            p.style.stroke = `rgb(${r | 0},${g | 0},${b | 0})`;
            p.style.opacity = String(i === 0 ? 1 : Math.max(0, 1 - merge * 1.4));
          });

          // --- tabs ----------------------------------------------------------
          tabRefs.current.forEach((el, i) => {
            if (!el) return;
            const tab = tabs[i]!;
            const driftX = hold ? 0 : Math.sin(now * 1.4 + tab.phase) * 14 * tab.speed * (1 - tighten * 0.5);
            const driftY = hold ? 0 : Math.cos(now * 1.1 + tab.phase) * 10 * tab.speed;
            // Unravel: each tab collapses toward the merged gold line at CX.
            const localU = Math.min(1, Math.max(0, (easedUnravel - i * 0.02) / 0.8));
            const targetY = CY + (tab.y - CY) * 0.12;
            const pullX = (CX - tab.x) * localU;
            const pullY = (targetY - tab.y) * localU;
            const rot = tab.rot * (1 - localU);
            const scale = 1 - localU * 0.9;
            el.style.transform = `translate(-50%, -50%) translate(${(driftX + pullX).toFixed(1)}px, ${(driftY + pullY).toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
            el.style.opacity = String(Math.max(0, 1 - localU * 1.3));
          });

          // --- counter -------------------------------------------------------
          if (counterRef.current) {
            if (t < 0.45) {
              const n = Math.round(3 + 9 * Math.min(1, t / 0.35));
              counterRef.current.textContent = `${n} TABS · 3 PROJECTS · 1 YOU`;
              counterRef.current.style.color = hold ? 'var(--danger)' : '';
            } else if (t < 0.6) {
              counterRef.current.textContent = PROBLEM.counterStart;
              counterRef.current.style.color = 'var(--danger)';
            } else {
              counterRef.current.textContent = PROBLEM.counterEnd;
              counterRef.current.style.color = '';
            }
          }
        },
      });

      // --- H2 masked swap at 0.85 -------------------------------------------
      tl.fromTo(h2aRef.current, { yPercent: 0, opacity: 1 }, { yPercent: -110, opacity: 0, duration: 0.15, ease: 'power3.in' }, 0.85)
        .fromTo(h2bRef.current, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.15, ease: 'expo.out' }, 0.88);
    }, section);

    return () => ctx.revert();
  }, [reduced, count]);

  return (
    <section
      id="problem"
      ref={sectionRef}
      aria-labelledby="problem-title"
      className="relative"
      style={{ minHeight: '100svh' }}
    >
      {/* Stage: the knot + tabs, full-bleed behind the header */}
      <div
        ref={stageRef}
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ zIndex: 1 }}
        aria-hidden="true"
      >
        <svg ref={svgRef} className="h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: count }, (_, i) => (
            <path
              key={i}
              ref={(el) => {
                pathRefs.current[i] = el;
              }}
              fill="none"
              stroke="var(--coral)"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.85"
            />
          ))}
        </svg>

        {/* Tab fragments */}
        {tabs_render(count).map((text, i) => (
          <div
            key={i}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            className="glass absolute flex items-center justify-center rounded-[10px] px-3 text-center"
            style={{
              width: 160,
              height: 96,
              transform: 'translate(-50%, -50%)',
              opacity: 0.9,
            }}
          >
            <span className="font-mono text-[10px] leading-snug" style={{ color: 'var(--text-3)', letterSpacing: '0.04em' }}>
              {text}
            </span>
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="container relative" style={{ zIndex: 2 }}>
        <div className="grid-12 pt-[clamp(96px,14vh,160px)]">
          <div className="col-span-4 md:col-span-6 lg:col-span-7">
            <div className="hairline-row mb-8">
              <span className="mono-label">
                {PROBLEM.index} / {PROBLEM.label}
              </span>
              <span className="hairline-rule is-drawn" aria-hidden="true" />
            </div>
            <div className="relative overflow-hidden" style={{ minHeight: 'calc(var(--fs-display-lg) * 2.1)' }}>
              <div ref={h2aRef} className="line-mask">
                <h2 id="problem-title" className="h-display-lg text-[var(--text-1)]">
                  {PROBLEM.h2a}
                  <br />
                  <em className="gold-text">{PROBLEM.h2b}</em>
                </h2>
              </div>
              <div
                ref={h2bRef}
                className="line-mask absolute inset-0"
                style={{ opacity: 0 }}
              >
                <h2 className="h-display-lg text-[var(--text-1)]" aria-hidden="true">
                  Now there&rsquo;s <em className="gold-text">one.</em>
                </h2>
              </div>
            </div>
            <p className="body-copy mt-[var(--stack-heading)]">{PROBLEM.body}</p>
          </div>
        </div>
      </div>

      {/* Counter pill */}
      <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center" style={{ zIndex: 2 }}>
        <span ref={counterRef} className="chip glass" style={{ color: 'var(--text-2)' }}>
          {PROBLEM.counterStart}
        </span>
      </div>
    </section>
  );
}

/** Tab fragment copy, repeated to `count` (mobile shows 6). */
function tabs_render(count: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) out.push(PROBLEM.tabFragments[i % PROBLEM.tabFragments.length]!);
  return out;
}
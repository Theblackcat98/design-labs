'use client';

/* ==========================================================================
   useMasterThread — the engine behind §6.2.
   - Builds one smooth cubic-Bézier path through every section anchor
     (Catmull-Rom, recomputed on resize).
   - Scrub: stroke-dashoffset keeps the drawn end at the viewport's 40% line.
   - Needle head: getPointAtLength -> writes --head-x/--head-y + positions the
     needle/halo DOM.
   - Velocity sway: spring (120/14) follows velocity×40; anchors are offset by
     sway·sin(i·1.7+t)·falloff; `d` re-renders only while |sway| > 0.1.
   - Direction: scrolling up dims the thread to 70% and reverses the halo pulse.
   ========================================================================== */

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { gsap } from '@/lib/motion/gsap-setup';
import {
  smoothPath,
  samplePath,
  findLengthAtY,
  pointAtY,
  swayAnchors,
  type Pt,
  type PathSample,
} from '@/lib/motion/thread-math';
import { Spring } from '@/lib/motion/springs';
import { scrollStore } from '@/hooks/useScrollState';
import { THREAD_ANCHORS, MOBILE_GUTTER_PX, MOBILE_BREAKPOINT } from '@/lib/thread-anchors';

export interface MasterThreadRefs {
  wrap: RefObject<HTMLDivElement | null>;
  svg: RefObject<SVGSVGElement | null>;
  ghost: RefObject<SVGPathElement | null>;
  glow: RefObject<SVGPathElement | null>;
  main: RefObject<SVGPathElement | null>;
  needle: RefObject<HTMLDivElement | null>;
  halo: RefObject<HTMLDivElement | null>;
}

export function useMasterThread(reduced: boolean): MasterThreadRefs {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const ghost = useRef<SVGPathElement>(null);
  const glow = useRef<SVGPathElement>(null);
  const main = useRef<SVGPathElement>(null);
  const needle = useRef<HTMLDivElement>(null);
  const halo = useRef<HTMLDivElement>(null);

  const anchorsRef = useRef<Pt[]>([]);
  const samplesRef = useRef<PathSample[]>([]);
  const totalLenRef = useRef(0);
  const swaySpring = useRef(new Spring(120, 14));
  const glowOpacity = useRef(1);

  /** Measure sections -> anchor px -> path d -> samples. */
  const rebuild = useCallback(
    (sway = 0) => {
      const { vw, vh, docH } = scrollStore.frame;
      const width = vw || window.innerWidth;
      const height = docH || document.documentElement.scrollHeight;
      const mobile = width < MOBILE_BREAKPOINT;

      // Resolve anchors against live section geometry.
      const pts: Pt[] = [];
      for (const def of THREAD_ANCHORS) {
        const el = document.getElementById(def.id === 'footer' ? 'footer' : def.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        const x = mobile ? MOBILE_GUTTER_PX : (def.x / 100) * width;
        pts.push({ x, y: top + el.offsetHeight * def.at });
      }
      if (pts.length < 2) return;
      pts.sort((a, b) => a.y - b.y);
      anchorsRef.current = pts;

      const swayed = swayAnchors(pts, scrollStore.frame.y + vh * 0.4, sway, performance.now() / 1000);
      const d = smoothPath(swayed);

      if (svg.current) {
        svg.current.setAttribute('width', String(width));
        svg.current.setAttribute('height', String(height));
        svg.current.setAttribute('viewBox', `0 0 ${width} ${height}`);
      }
      if (wrap.current) {
        wrap.current.style.height = `${height}px`;
        wrap.current.style.width = `${width}px`;
      }
      const strokeW = mobile ? 1.5 : 2;
      for (const p of [ghost.current, glow.current, main.current]) {
        p?.setAttribute('d', d);
        if (p === main.current || p === glow.current) p?.setAttribute('stroke-width', String(strokeW));
      }
      ghost.current?.setAttribute('stroke-width', '1');

      const total = main.current?.getTotalLength() ?? 0;
      totalLenRef.current = total;
      main.current?.setAttribute('stroke-dasharray', String(total));
      glow.current?.setAttribute('stroke-dasharray', String(total));
      samplesRef.current = samplePath(main.current!, mobile ? 200 : 320);
    },
    [],
  );

  useEffect(() => {
    if (reduced) {
      // Static end state: full route visible, no draw scrub.
      rebuild(0);
      const onReady = () => rebuild(0);
      window.addEventListener('spindle:ready', onReady);
      window.addEventListener('resize', onReady);
      return () => {
        window.removeEventListener('spindle:ready', onReady);
        window.removeEventListener('resize', onReady);
      };
    }

    let rafPending = false;
    const frame = (s: typeof scrollStore) => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        const f = s.frame;
        const headDocY = f.y + f.vh * 0.4;

        // Velocity -> sway spring.
        const target = f.velocity * 40;
        const sway = swaySpring.current.step(target, 1 / 60);
        const swaying = Math.abs(sway) > 0.1;

        if (swaying || samplesRef.current.length === 0) {
          rebuild(sway);
        } else if (samplesRef.current.length === 0) {
          rebuild(0);
        }

        const samples = samplesRef.current;
        if (samples.length === 0) return;

        // Draw: keep the drawn end at the 40% viewport line.
        const drawn = findLengthAtY(samples, headDocY);
        const total = totalLenRef.current || 1;
        if (main.current) main.current.style.strokeDashoffset = String(total - drawn);
        if (glow.current) glow.current.style.strokeDashoffset = String(total - drawn);

        // Needle head + halo.
        const pt = pointAtY(samples, headDocY);
        if (needle.current) {
          needle.current.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0)`;
        }
        if (halo.current) {
          const pulse = 1 + Math.sin(performance.now() / 320) * 0.18;
          const dirMul = f.direction < 0 ? -1 : 1; // reverse pulse when scrolling up
          const scale = 1 + (pulse - 1) * dirMul;
          halo.current.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0) scale(${scale})`;
        }
        s.frame.headX = pt.x;
        s.frame.headY = pt.y - f.y;

        // Direction: dim to 70% scrolling up.
        const targetOpacity = f.direction < 0 ? 0.7 : 1;
        glowOpacity.current += (targetOpacity - glowOpacity.current) * 0.1;
        if (glow.current) glow.current.style.opacity = String(0.6 * glowOpacity.current);
        if (main.current) main.current.style.opacity = String(glowOpacity.current);
      });
    };

    // Initial build (after layout/fonts settle).
    const init = () => {
      scrollStore.measure();
      rebuild(0);
    };
    const t = window.setTimeout(init, 60);
    const onReady = () => rebuild(0);
    const onResize = () => {
      window.clearTimeout((init as unknown as { t?: number }).t);
      window.setTimeout(() => rebuild(0), 200);
    };
    window.addEventListener('spindle:ready', onReady);
    window.addEventListener('resize', onResize);
    const unsub = scrollStore.onFrame(frame);

    return () => {
      window.clearTimeout(t);
      window.removeEventListener('spindle:ready', onReady);
      window.removeEventListener('resize', onResize);
      unsub();
      gsap.killTweensOf([main.current, glow.current]);
    };
  }, [reduced, rebuild]);

  return { wrap, svg, ghost, glow, main, needle, halo };
}
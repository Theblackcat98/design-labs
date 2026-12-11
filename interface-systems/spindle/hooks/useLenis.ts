'use client';

/* Lenis <-> GSAP bridge (§6.1) + the single ticker that feeds scrollStore.
   Touch devices and reduced-motion users get native scroll; the same
   ScrollTrigger logic and store updates apply either way. */

import { useEffect } from 'react';
import Lenis from 'lenis';
import { configureGSAP } from '@/lib/motion/gsap-setup';
import { scrollStore, clamp } from '@/hooks/useScrollState';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface LenisApi {
  current: Lenis | null;
  scrollTo: (target: string | HTMLElement | number, opts?: { offset?: number; duration?: number }) => void;
  stop: () => void;
  start: () => void;
  isSmooth: () => boolean;
}

export const lenisApi: LenisApi = {
  current: null,
  scrollTo(target, opts = {}) {
    const { offset = -56, duration = 1.4 } = opts;
    if (this.current) {
      this.current.scrollTo(target, { offset, duration });
      return;
    }
    // Native fallback (touch / reduced motion / pre-init).
    if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'smooth' });
      return;
    }
    const el =
      typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  },
  stop() {
    this.current?.stop();
    document.documentElement.style.overflow = 'hidden';
  },
  start() {
    this.current?.start();
    document.documentElement.style.overflow = '';
  },
  isSmooth() {
    return this.current !== null;
  },
};

const NAV_OFFSET = 56;

export function useLenis(): void {
  const reduced = useReducedMotion();

  useEffect(() => {
    const { gsap, ScrollTrigger } = configureGSAP();
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const useSmooth = !reduced && !touch;

    let lenis: Lenis | null = null;
    if (useSmooth) {
      lenis = new Lenis({
        lerp: 0.085,
        wheelMultiplier: 1,
        touchMultiplier: 1.4,
        anchors: false, // we intercept anchors ourselves for the nav offset
      });
      lenis.on('scroll', ScrollTrigger.update);
    }
    lenisApi.current = lenis;

    scrollStore.measure();

    // ---- The one ticker: Lenis raf + scrollStore feed -------------------
    let lastY = window.scrollY;
    let velSmooth = 0;
    let lastTime = performance.now();
    let direction = 0;

    const ticker = (time: number) => {
      if (lenis) lenis.raf(time * 1000);
      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      lastTime = now;

      const y = lenis ? lenis.scroll : window.scrollY;
      const dy = y - lastY;
      lastY = y;

      // px/ms, smoothed with lerp 0.1, normalized to -1…1 by /3
      const pxMs = dy / dt;
      velSmooth += (pxMs - velSmooth) * 0.1;
      const velocity = clamp(velSmooth / 3, -1, 1);
      if (Math.abs(dy) > 0.5) direction = dy > 0 ? 1 : -1;

      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const docH = document.documentElement.scrollHeight;
      const progress = clamp(y / Math.max(1, docH - vh), 0, 1);

      // Active section: last section whose top is above the 40% line.
      const probe = y + vh * 0.4;
      let activeIndex = 0;
      let sectionProgress = 0;
      scrollStore.sections.forEach((s, i) => {
        if (s.top <= probe && s.height > 0) {
          activeIndex = i;
          sectionProgress = clamp((probe - s.top) / s.height, 0, 1);
        }
      });

      scrollStore.update({
        y,
        progress,
        velocity,
        direction,
        activeIndex,
        sectionProgress,
        vh,
        vw,
        docH,
      });
    };

    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    // ---- Resize / refresh handling (§10: debounced 200ms) ---------------
    let resizeTimer: number | undefined;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        scrollStore.measure();
        ScrollTrigger.refresh();
      }, 200);
    };
    window.addEventListener('resize', onResize);

    const onLoad = () => {
      scrollStore.measure();
      ScrollTrigger.refresh();
    };
    window.addEventListener('load', onLoad);
    window.addEventListener('spindle:ready', onLoad as EventListener);

    // ---- Anchor interception: smooth scroll with nav offset -------------
    const onClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement).closest?.('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const el = document.querySelector(href);
      if (!el) return;
      e.preventDefault();
      lenisApi.scrollTo(el as HTMLElement, { offset: -NAV_OFFSET, duration: 1.4 });
      history.replaceState(null, '', href);
    };
    document.addEventListener('click', onClick);

    return () => {
      gsap.ticker.remove(ticker);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', onLoad);
      window.removeEventListener('spindle:ready', onLoad as EventListener);
      document.removeEventListener('click', onClick);
      lenis?.destroy();
      lenisApi.current = null;
    };
  }, [reduced]);
}
'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/motion/gsap-setup';
import { SpindleMark } from '@/components/ui/SpindleMark';
import { lenisApi } from '@/hooks/useLenis';

/**
 * Preloader (§7.0): black curtain. A 1px gold line draws from center outward
 * to 240px (0.5s), the wordmark fades in beneath, the line lifts, and the
 * curtain wipes up (clip-path, 0.7s, expo.out). ~1.6s total.
 * Skipped for returning visitors (sessionStorage) and reduced motion — in that
 * case `spindle:ready` is dispatched immediately so the Hero reveals at once.
 * Fails open: never blocks content longer than 2s.
 *
 * Hydration-safe: nothing renders on the server or the first client pass; the
 * curtain only appears after mount if it is actually needed.
 */
export function Preloader() {
  const overlayRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);

  // Decide after hydration (SSR markup must always match the client's first pass).
  useEffect(() => {
    setMounted(true);
    let seen = false;
    try {
      seen = sessionStorage.getItem('spindle-seen') === '1';
    } catch {
      /* private mode */
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (seen || reduced) {
      window.dispatchEvent(new Event('spindle:ready'));
      return;
    }
    setActive(true);
  }, []);

  // Run the curtain timeline once active.
  useEffect(() => {
    if (!active) return;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      try {
        sessionStorage.setItem('spindle-seen', '1');
      } catch {
        /* ignore */
      }
      document.documentElement.style.overflow = '';
      lenisApi.start();
      window.dispatchEvent(new Event('spindle:ready'));
    };

    document.documentElement.style.overflow = 'hidden';
    lenisApi.stop();

    const overlay = overlayRef.current;
    const line = lineRef.current;
    const word = wordRef.current;
    if (!overlay || !line || !word) {
      finish();
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finish });
      tl.fromTo(line, { width: 0 }, { width: 240, duration: 0.5, ease: 'expo.out' })
        .fromTo(word, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out' }, '-=0.2')
        .to(line, { y: -28, opacity: 0, duration: 0.3, ease: 'power2.in' }, '+=0.15')
        .to(word, { opacity: 0, duration: 0.2 }, '<')
        .to(overlay, { clipPath: 'inset(0 0 100% 0)', duration: 0.7, ease: 'expo.out' }, '-=0.15');
    });

    // Fail open: hard stop at 2s no matter what.
    const failsafe = window.setTimeout(finish, 2000);

    return () => {
      window.clearTimeout(failsafe);
      ctx.revert();
      finish();
    };
  }, [active]);

  if (!mounted || !active) return null;

  return (
    <div ref={overlayRef} className="preloader" aria-hidden="true">
      <div className="flex flex-col items-center gap-5">
        <div ref={lineRef} className="preloader-line" style={{ width: 0 }} />
        <div ref={wordRef} className="flex items-center gap-2.5" style={{ opacity: 0 }}>
          <SpindleMark size={22} />
          <span className="font-display text-[28px] leading-none text-[var(--bone-50)]">Spindle</span>
        </div>
      </div>
    </div>
  );
}
'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/motion/gsap-setup';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Magnetic pull (§8): the element drifts up to `strength` px toward the
 * cursor while hovered, and eases back on leave. Desktop fine pointers only;
 * disabled under reduced motion.
 */
export function useMagnetic<T extends HTMLElement = HTMLAnchorElement>(strength = 12) {
  const ref = useRef<T>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / (rect.width / 2 + 40);
      const dy = (e.clientY - cy) / (rect.height / 2 + 40);
      xTo(gsap.utils.clamp(-strength, strength, dx * strength));
      yTo(gsap.utils.clamp(-strength, strength, dy * strength));
    };
    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      gsap.set(el, { x: 0, y: 0 });
    };
  }, [strength, reduced]);

  return ref;
}
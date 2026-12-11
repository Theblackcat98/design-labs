'use client';

/* Grain overlay (§6.3.4): feTurbulence noise tile, overlay blend.
   Opacity rides scroll velocity: 0.04 at rest -> 0.07 at speed. */

import { useEffect } from 'react';
import { scrollStore } from '@/hooks/useScrollState';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export function Grain() {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const root = document.documentElement;
    const frame = (s: typeof scrollStore) => {
      const v = Math.abs(s.frame.velocity);
      root.style.setProperty('--grain-opacity', (0.04 + 0.03 * Math.min(1, v * 2)).toFixed(4));
    };
    return scrollStore.onFrame(frame);
  }, [reduced]);

  return <div className="grain" aria-hidden="true" />;
}
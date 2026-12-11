'use client';

/* ==========================================================================
   AmbientOrb (§6.3.3) — a 640px blurred radial wash tinted by --mood-a that
   follows the needle head (lerp 0.15). Opacity 0.9 in dark sections, 0.35
   during Pricing; scale swells 1 -> 2.2 during the Access finale.
   ========================================================================== */

import { useEffect, useRef } from 'react';
import { scrollStore } from '@/hooks/useScrollState';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { follow } from '@/lib/motion/springs';

export function AmbientOrb() {
  const orbRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const orb = orbRef.current;
    if (!orb) return;

    if (reduced) {
      orb.style.transform = 'translate3d(50vw, 40vh, 0)';
      orb.style.opacity = '0.5';
      return;
    }

    let x = window.innerWidth / 2;
    let y = window.innerHeight * 0.4;
    let last = performance.now();

    const frame = (s: typeof scrollStore) => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const f = s.frame;
      x = follow(x, f.headX || window.innerWidth / 2, 0.15, dt);
      y = follow(y, f.headY || window.innerHeight * 0.4, 0.15, dt);

      const paperMix = (s.extras.paperMix as number) ?? 0;
      const accessGlow = (s.extras.accessGlow as number) ?? 0;
      const opacity = 0.9 - 0.55 * paperMix;
      const scale = 1 + 1.2 * accessGlow;
      orb.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      orb.style.opacity = opacity.toFixed(3);
    };

    const unsub = scrollStore.onFrame(frame);
    return unsub;
  }, [reduced]);

  return <div ref={orbRef} className="ambient-orb" aria-hidden="true" />;
}
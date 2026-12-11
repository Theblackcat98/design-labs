'use client';

import { useMasterThread } from '@/hooks/useMasterThread';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { NeedleHead } from '@/components/thread/NeedleHead';

/**
 * The master thread: one gold line weaving through every section (§6.2).
 * An absolutely positioned SVG covering the full document height, with a
 * blurred glow duplicate underneath and an undrawn ghost route showing the
 * full path. The draw is scrubbed so the end sits at the viewport's 40% line.
 */
export function MasterThread() {
  const reduced = useReducedMotion();
  const { wrap, svg, ghost, glow, main, needle, halo } = useMasterThread(reduced);

  return (
    <div ref={wrap} className="thread-layer" aria-hidden="true">
      <svg ref={svg} style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible' }}>
        <defs>
          <filter id="thread-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        {/* ghost: the full route, undrawn */}
        <path
          ref={ghost}
          fill="none"
          stroke="rgba(244,241,234,0.05)"
          strokeWidth="1"
          strokeLinecap="round"
        />
        {/* glow duplicate */}
        <path
          ref={glow}
          fill="none"
          stroke="var(--thread-glow)"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.6"
          filter="url(#thread-glow)"
        />
        {/* the thread itself */}
        <path
          ref={main}
          fill="none"
          stroke="var(--thread-stroke)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <NeedleHead needleRef={needle} haloRef={halo} />
    </div>
  );
}
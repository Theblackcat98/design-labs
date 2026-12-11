'use client';

import { forwardRef } from 'react';

/**
 * A branch of the master thread: sprouts from a named point, runs in an agent
 * hue, and (optionally) merges back. Shares the master's dash-draw technique —
 * parents tween `strokeDashoffset` on the forwarded path ref, which keeps the
 * draw fully scrub-reversible.
 */
export interface BranchThreadProps {
  d: string;
  /** Agent hue (CSS color / var). Branches are the only place hue appears. */
  color: string;
  width?: number;
  glow?: boolean;
  opacity?: number;
  className?: string;
}

export const BranchThread = forwardRef<SVGPathElement, BranchThreadProps>(
  function BranchThread({ d, color, width = 1.5, glow = true, opacity = 1, className }, ref) {
    return (
      <g className={className} style={{ opacity }}>
        {glow && (
          <path
            d={d}
            fill="none"
            stroke={color}
            strokeWidth={width + 3}
            strokeLinecap="round"
            opacity={0.25}
            style={{ filter: 'blur(4px)' }}
          />
        )}
        <path ref={ref} d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
      </g>
    );
  },
);

/** Compute dash attributes for a branch path of known length. */
export function branchDash(length: number, progress: number): { dasharray: number; dashoffset: number } {
  return { dasharray: length, dashoffset: length * (1 - progress) };
}
'use client';

import { useRef } from 'react';
import { RAIL_INDEX, SECTION_IDS } from '@/lib/copy';
import { useScrollState, useScrollFrame } from '@/hooks/useScrollState';
import { lenisApi } from '@/hooks/useLenis';

/**
 * ProgressRail (§6.4): a 2px gold line at left 24px whose height equals page
 * progress, with a mono vertical index 00–12. Clicking an index smooth-scrolls
 * to that section. Hidden below 1024px.
 */
export function ProgressRail() {
  const { activeSection } = useScrollState();
  const fillRef = useRef<HTMLSpanElement>(null);

  useScrollFrame((s) => {
    if (fillRef.current) {
      fillRef.current.style.height = `${(s.frame.progress * 100).toFixed(2)}%`;
    }
  });

  return (
    <div
      className="fixed z-rail hidden lg:block"
      style={{ left: 'var(--rail-left)', top: '50%', transform: 'translateY(-50%)', height: '60vh' }}
      aria-label="Section progress"
    >
      <div className="flex h-full items-stretch gap-4">
        <span className="relative block w-[2px] overflow-hidden rounded-full" style={{ background: 'var(--line)' }}>
          <span
            ref={fillRef}
            className="absolute left-0 top-0 w-full rounded-full"
            style={{ height: '0%', background: 'var(--filament-500)', boxShadow: '0 0 8px rgba(255,180,84,0.6)' }}
          />
        </span>
        <div className="flex flex-col justify-between py-0.5">
          {SECTION_IDS.map((id) => (
            <button
              key={id}
              className={`rail-index ${activeSection === id ? 'is-active' : ''}`}
              onClick={() => lenisApi.scrollTo(`#${id}`, { duration: 1.4 })}
              aria-label={`Go to section ${RAIL_INDEX[id]}`}
              aria-current={activeSection === id ? 'true' : undefined}
            >
              {RAIL_INDEX[id]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
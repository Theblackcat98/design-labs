'use client';

import { useScrollState } from '@/hooks/useScrollState';
import { lenisApi } from '@/hooks/useLenis';

/** Back to top (§7.15): 44px glass circle, bottom-right, after the Hero. */
export function BackToTop() {
  const { pastHero } = useScrollState();

  return (
    <button
      className="glass fixed bottom-6 right-6 z-sticky grid h-11 w-11 place-items-center rounded-pill text-[var(--text-2)] transition-all duration-[var(--dur-base)] hover:text-[var(--text-1)]"
      style={{
        opacity: pastHero ? 1 : 0,
        pointerEvents: pastHero ? 'auto' : 'none',
        transform: pastHero ? 'translateY(0)' : 'translateY(12px)',
      }}
      aria-label="Back to top"
      onClick={() => lenisApi.scrollTo(0, { duration: 2 })}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
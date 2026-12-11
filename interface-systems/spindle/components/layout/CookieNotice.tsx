'use client';

import { useEffect, useState } from 'react';
import { COOKIE } from '@/lib/copy';

const KEY = 'spindle-cookie-consent';

/**
 * Cookie notice (§7.17): minimal one-line glass banner, bottom-left, Accept /
 * Decline. Never blocks scrolling. On mobile it sits above the sticky CTA bar.
 */
export function CookieNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {
      /* ignore */
    }
    if (stored) return;
    const t = window.setTimeout(() => setVisible(true), 1500);
    return () => window.clearTimeout(t);
  }, []);

  const decide = (value: 'accepted' | 'declined') => {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      className="glass fixed left-4 z-sticky flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-md px-4 py-3 md:left-6 md:bottom-6"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 76px)' }}
      role="region"
      aria-label="Cookie notice"
    >
      <span className="hidden text-[12px] text-[var(--text-2)] sm:block" style={{ maxWidth: '34ch' }}>
        {COOKIE.text}
      </span>
      <span className="text-[12px] text-[var(--text-2)] sm:hidden">Analytics cookie</span>
      <div className="flex flex-none items-center gap-2">
        <button className="btn btn-primary btn-sm" onClick={() => decide('accepted')}>
          {COOKIE.accept}
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => decide('declined')}>
          {COOKIE.decline}
        </button>
      </div>
    </div>
  );
}
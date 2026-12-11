'use client';

import { useEffect, useRef, useState } from 'react';
import { scrollStore } from '@/hooks/useScrollState';

/** Debug overlay (?debug=1): progress, velocity, dir, activeSection, FPS. */
export function DebugOverlay() {
  // Hydration-safe: enabled only after mount (SSR markup always matches).
  const [enabled, setEnabled] = useState(false);
  const refs = {
    progress: useRef<HTMLSpanElement>(null),
    velocity: useRef<HTMLSpanElement>(null),
    dir: useRef<HTMLSpanElement>(null),
    section: useRef<HTMLSpanElement>(null),
    fps: useRef<HTMLSpanElement>(null),
  };

  useEffect(() => {
    setEnabled(new URLSearchParams(window.location.search).has('debug'));
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let frames = 0;
    let lastFps = performance.now();

    const unsub = scrollStore.onFrame((s) => {
      frames++;
      const now = performance.now();
      if (refs.progress.current) refs.progress.current.textContent = s.frame.progress.toFixed(3);
      if (refs.velocity.current) refs.velocity.current.textContent = s.frame.velocity.toFixed(3);
      if (refs.dir.current) refs.dir.current.textContent = String(s.frame.direction);
      if (refs.section.current) refs.section.current.textContent = s.activeSection;
      if (now - lastFps > 500) {
        const fps = Math.round((frames * 1000) / (now - lastFps));
        if (refs.fps.current) refs.fps.current.textContent = String(fps);
        frames = 0;
        lastFps = now;
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      className="glass fixed right-4 top-20 z-modal rounded-md px-3 py-2 font-mono text-[10px] leading-relaxed text-[var(--text-2)]"
      aria-hidden="true"
    >
      <div>progress <span ref={refs.progress} className="text-[var(--filament-500)]">0</span></div>
      <div>velocity <span ref={refs.velocity} className="text-[var(--filament-500)]">0</span></div>
      <div>dir <span ref={refs.dir} className="text-[var(--filament-500)]">0</span></div>
      <div>section <span ref={refs.section} className="text-[var(--filament-500)]">hero</span></div>
      <div>fps <span ref={refs.fps} className="text-[var(--filament-500)]">60</span></div>
    </div>
  );
}
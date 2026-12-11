'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/motion/gsap-setup';
import { COMPARE } from '@/lib/copy';
import { useInView } from '@/hooks/useInView';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/** Nine chaotic windows for the "before" side. */
const WINDOWS = COMPARE.beforeWindows.map((title, i) => ({
  title,
  x: 6 + ((i * 37) % 70),
  y: 8 + ((i * 53) % 62),
  rot: ((i * 29) % 13) - 6,
  w: 26 + ((i * 17) % 14),
}));

/**
 * The Difference (§7.10): a before/after slider. Before = a chaotic
 * multi-window desktop ("You, as the router"); after = one clean conversation
 * ("Spindle"). The handle is a vertical gold thread with a knot, draggable with
 * mouse/touch/keyboard. On entry it teaches itself 50% -> 78% -> 50%.
 */
export function Compare() {
  const [pos, setPos] = useState(50);
  const posRef = useRef(50);
  const beforeRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [viewRef, inView] = useInView<HTMLDivElement>({ once: true, threshold: 0.4 });
  const reduced = useReducedMotion();

  const applyPos = (p: number) => {
    posRef.current = p;
    if (beforeRef.current) beforeRef.current.style.clipPath = `inset(0 ${100 - p}% 0 0)`;
    if (handleRef.current) handleRef.current.style.left = `${p}%`;
  };

  // Teach the interaction on entry: 50 -> 78 -> 50.
  useEffect(() => {
    if (!inView || reduced) return;
    const proxy = { p: 50 };
    const tl = gsap.timeline({
      onUpdate: () => {
        applyPos(proxy.p);
        setPos(Math.round(proxy.p));
      },
    });
    tl.to(proxy, { p: 78, duration: 0.5, ease: 'power2.inOut' })
      .to(proxy, { p: 50, duration: 0.6, ease: 'power2.inOut' }, '+=0.15');
    return () => {
      tl.kill();
    };
  }, [inView, reduced]);

  const setFromPointer = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const p = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    applyPos(p);
    setPos(Math.round(p));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    let next = posRef.current;
    if (e.key === 'ArrowLeft') next -= 5;
    else if (e.key === 'ArrowRight') next += 5;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = 100;
    else return;
    e.preventDefault();
    next = Math.min(100, Math.max(0, next));
    applyPos(next);
    setPos(next);
  };

  return (
    <section id="compare" aria-labelledby="compare-title" className="section">
      <div className="container">
        <div className="grid-12 mb-[var(--stack-block)]">
          <div className="col-span-4 md:col-span-8 lg:col-span-8">
            <div className="hairline-row mb-8">
              <span className="mono-label">
                {COMPARE.index} / {COMPARE.label}
              </span>
              <span className="hairline-rule is-drawn" aria-hidden="true" />
            </div>
            <h2 id="compare-title" className="h-display-lg text-[var(--text-1)]">
              {COMPARE.h2a} <em className="gold-text">{COMPARE.h2b}</em>
            </h2>
          </div>
        </div>

        <div ref={viewRef}>
          <div
            ref={containerRef}
            className="relative mx-auto w-full select-none overflow-hidden"
            style={{ aspectRatio: '16 / 9', maxHeight: 640, borderRadius: 'var(--r-xl)', border: '1px solid var(--line)', background: 'var(--ink-900)', touchAction: 'pan-y' }}
            onPointerDown={(e) => {
              draggingRef.current = true;
              (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              setFromPointer(e.clientX);
            }}
            onPointerMove={(e) => {
              if (draggingRef.current) setFromPointer(e.clientX);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerLeave={() => {
              draggingRef.current = false;
            }}
          >
            {/* AFTER: one clean conversation (base layer) */}
            <div className="absolute inset-0" style={{ background: 'var(--ink-950)' }}>
              <div className="flex h-full">
                {/* slim project rail */}
                <div className="flex w-14 flex-none flex-col items-center gap-4 border-r py-5" style={{ borderColor: 'var(--line)' }}>
                  {['▲', '●', '■'].map((g) => (
                    <span key={g} className="grid h-8 w-8 place-items-center rounded-[8px] text-[13px]" style={{ background: 'var(--lane-bg)', border: '1px solid var(--lane-border)', color: 'var(--text-2)' }}>
                      {g}
                    </span>
                  ))}
                </div>
                <div className="flex flex-1 flex-col gap-3 p-6">
                  <div className="ml-auto max-w-[70%] rounded-[12px] rounded-br-[4px] px-4 py-2.5 text-[12px]" style={{ background: 'var(--ink-800)', color: 'var(--text-1)' }}>
                    Run the launch and the teardown. Tell me only what needs me.
                  </div>
                  <div className="mr-auto max-w-[70%] rounded-[12px] rounded-bl-[4px] px-4 py-2.5 text-[12px]" style={{ background: 'color-mix(in srgb, var(--filament-500) 10%, var(--ink-850))', border: '1px solid color-mix(in srgb, var(--filament-500) 28%, transparent)', color: 'var(--text-1)' }}>
                    Done. Both are running. One digest when they land.
                  </div>
                  <div className="mt-auto flex items-center gap-3 rounded-pill px-4 py-2.5" style={{ background: 'var(--ink-850)', border: '1px solid var(--line)' }}>
                    <span className="text-[11px] text-[var(--text-3)]">One thread. Everything else happens behind it.</span>
                  </div>
                </div>
              </div>
              <span className="absolute right-4 top-4 chip" style={{ color: 'var(--filament-300)', borderColor: 'color-mix(in srgb, var(--filament-500) 40%, transparent)' }}>
                {COMPARE.afterLabel}
              </span>
            </div>

            {/* BEFORE: chaotic windows (clipped layer) */}
            <div ref={beforeRef} className="absolute inset-0" style={{ clipPath: 'inset(0 50% 0 0)', background: 'var(--ink-900)' }}>
              {WINDOWS.map((w, i) => (
                <div
                  key={w.title}
                  className="absolute overflow-hidden rounded-[8px]"
                  style={{
                    left: `${w.x}%`,
                    top: `${w.y}%`,
                    width: `${w.w}%`,
                    height: '34%',
                    transform: `rotate(${w.rot}deg)`,
                    background: 'var(--ink-850)',
                    border: '1px solid var(--line-strong)',
                    boxShadow: 'var(--shadow-2)',
                    zIndex: i,
                  }}
                >
                  <div className="flex h-6 items-center gap-1.5 border-b px-2" style={{ borderColor: 'var(--line)' }}>
                    <span className="window-dot" style={{ width: 5, height: 5 }} />
                    <span className="font-mono text-[8px]" style={{ color: 'var(--text-3)' }}>
                      {w.title}
                    </span>
                    {i === 2 && (
                      <span className="ml-auto grid h-3.5 w-3.5 place-items-center rounded-full text-[7px] font-bold" style={{ background: 'var(--danger)', color: 'var(--ink-950)' }}>
                        9
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5 p-2">
                    <span className="block h-1.5 w-4/5 rounded-full" style={{ background: 'var(--line)' }} />
                    <span className="block h-1.5 w-3/5 rounded-full" style={{ background: 'var(--line)' }} />
                    <span className="block h-1.5 w-2/3 rounded-full" style={{ background: 'var(--line)' }} />
                  </div>
                </div>
              ))}
              <span className="absolute left-4 top-4 chip" style={{ color: 'var(--danger)', borderColor: 'color-mix(in srgb, var(--danger) 40%, transparent)' }}>
                {COMPARE.beforeLabel}
              </span>
            </div>

            {/* Handle: the gold thread + knot */}
            <div
              ref={handleRef}
              role="slider"
              aria-label="Compare before and after"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pos}
              aria-valuetext={`${pos}%`}
              tabIndex={0}
              data-cursor-label="Drag"
              onKeyDown={onKeyDown}
              className="absolute bottom-0 top-0 z-10 -ml-px w-[2px] cursor-ew-resize"
              style={{ left: '50%', background: 'var(--filament-500)', boxShadow: '0 0 12px rgba(255,180,84,0.7)' }}
            >
              <span className="absolute left-1/2 top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full" style={{ background: 'var(--ink-950)', border: '1.5px solid var(--filament-500)', boxShadow: 'var(--glow-accent)' }}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M5 3L2 7l3 4M9 3l3 4-3 4" stroke="var(--filament-500)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
          </div>
          <p className="mono-label mt-4 text-center">{COMPARE.caption}</p>
        </div>
      </div>
    </section>
  );
}
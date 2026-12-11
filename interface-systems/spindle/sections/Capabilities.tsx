'use client';

import { useEffect, useRef } from 'react';
import { gsap, configureGSAP } from '@/lib/motion/gsap-setup';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { CAPABILITIES } from '@/lib/copy';

/** Placement per §7.7 (desktop 12-col; tablet pairs 4+4; mobile single). */
const PLACEMENT = [
  'lg:col-span-7 lg:row-span-2 md:col-span-8', // 1 One main thread
  'lg:col-span-5 md:col-span-4', // 2 Many projects
  'lg:col-span-5 md:col-span-4', // 3 Priority & budget
  'lg:col-span-4 md:col-span-4', // 4 Smart routing
  'lg:col-span-4 md:col-span-4', // 5 Peek mode
  'lg:col-span-4 md:col-span-4', // 6 Steer anytime
  'lg:col-span-6 md:col-span-4', // 7 Scoped memory
  'lg:col-span-3 md:col-span-4', // 8 Guardrails
  'lg:col-span-3 md:col-span-4', // 9 Full timeline
];

/** Mini looping visuals anchored in each tile's lower half. */
function TileVisual({ kind }: { kind: string }) {
  switch (kind) {
    case 'thread':
      return (
        <svg viewBox="0 0 280 90" className="h-full w-full" aria-hidden="true">
          <path d="M10 45 H270" stroke="var(--filament-500)" strokeWidth="1.5" fill="none" />
          <path d="M80 45 C 100 45, 100 15, 130 15 C 160 15, 160 45, 180 45" stroke="var(--coral)" strokeWidth="1" fill="none" className="cap-dash" />
          <path d="M110 45 C 130 45, 130 75, 160 75 C 190 75, 190 45, 210 45" stroke="var(--mint)" strokeWidth="1" fill="none" className="cap-dash cap-dash-2" />
          <circle cx="130" cy="15" r="2.5" fill="var(--coral)" />
          <circle cx="160" cy="75" r="2.5" fill="var(--mint)" />
        </svg>
      );
    case 'lanes':
      return (
        <div className="flex h-full items-end gap-3" aria-hidden="true">
          {['▲', '●', '■'].map((g, i) => (
            <div key={g} className="flex-1 rounded-[8px] p-2" style={{ background: 'var(--lane-bg)', border: '1px solid var(--lane-border)' }}>
              <span className="text-[11px] text-[var(--text-2)]">{g}</span>
              <span className="mt-2 block h-[3px] overflow-hidden rounded-full" style={{ background: 'var(--line)' }}>
                <span className="cap-breathe block h-full rounded-full" style={{ width: '70%', background: 'var(--filament-500)', animationDelay: `${i * 0.4}s` }} />
              </span>
            </div>
          ))}
        </div>
      );
    case 'meter':
      return (
        <div className="flex h-full flex-col justify-end gap-3" aria-hidden="true">
          <span className="block h-[6px] overflow-hidden rounded-full" style={{ background: 'var(--line)' }}>
            <span className="cap-meter block h-full rounded-full" style={{ background: 'var(--filament-500)' }} />
          </span>
          <div className="flex gap-2">
            <span className="chip cap-swap" style={{ height: 22, fontSize: 10 }}>#1</span>
            <span className="chip cap-swap cap-swap-2" style={{ height: 22, fontSize: 10 }}>#2</span>
          </div>
        </div>
      );
    case 'routing':
      return (
        <svg viewBox="0 0 200 90" className="h-full w-full" aria-hidden="true">
          <path d="M20 20 H180 M20 45 H180 M20 70 H180" stroke="var(--line-strong)" strokeWidth="1" fill="none" />
          <path id="cap-route" d="M20 45 C 60 45, 80 45, 180 45" stroke="var(--filament-500)" strokeWidth="1.5" fill="none" />
          <circle r="3" fill="var(--filament-500)">
            <animateMotion dur="2.4s" repeatCount="indefinite" path="M20 45 C 60 45, 90 20, 180 20" />
          </circle>
        </svg>
      );
    case 'peek':
      return (
        <div className="flex h-full flex-col justify-end gap-1.5" aria-hidden="true">
          <span className="cap-expand block rounded-[6px] px-2 py-1 font-mono text-[9px]" style={{ background: 'var(--lane-bg)', border: '1px solid var(--lane-border)', color: 'var(--text-3)' }}>
            › reasoning…
          </span>
          <span className="cap-expand cap-expand-2 block rounded-[6px] px-2 py-1 font-mono text-[9px]" style={{ background: 'var(--lane-bg)', border: '1px solid var(--lane-border)', color: 'var(--text-3)' }}>
            › tool: web.search
          </span>
        </div>
      );
    case 'steer':
      return (
        <svg viewBox="0 0 200 90" className="h-full w-full" aria-hidden="true">
          <path d="M160 20 C 80 20, 60 70, 140 70" stroke="var(--filament-300)" strokeWidth="1.25" strokeDasharray="4 5" fill="none" className="cap-dash" />
          <path d="M136 64l8 6-10 4" stroke="var(--filament-300)" strokeWidth="1.25" fill="none" strokeLinecap="round" />
          <circle cx="160" cy="20" r="3" fill="var(--filament-500)" />
        </svg>
      );
    case 'memory':
      return (
        <div className="flex h-full items-end gap-4" aria-hidden="true">
          <div className="cap-membrane flex-1 rounded-[10px] p-3" style={{ border: '1px dashed var(--line-strong)' }}>
            <span className="mono-label" style={{ fontSize: 9 }}>atlas</span>
            <span className="cap-dot mt-2 block h-1.5 w-1.5 rounded-full" style={{ background: 'var(--coral)' }} />
          </div>
          <div className="cap-membrane flex-1 rounded-[10px] p-3" style={{ border: '1px dashed var(--line-strong)' }}>
            <span className="mono-label" style={{ fontSize: 9 }}>beacon</span>
            <span className="cap-dot cap-dot-2 mt-2 block h-1.5 w-1.5 rounded-full" style={{ background: 'var(--rose)' }} />
          </div>
        </div>
      );
    case 'gate':
      return (
        <div className="flex h-full items-end justify-center gap-1" aria-hidden="true">
          <span className="cap-gate block h-14 w-6 rounded-[4px]" style={{ background: 'color-mix(in srgb, var(--filament-500) 25%, transparent)' }} />
          <span className="cap-gate cap-gate-2 block h-14 w-6 rounded-[4px]" style={{ background: 'color-mix(in srgb, var(--filament-500) 25%, transparent)' }} />
        </div>
      );
    default:
      return (
        <svg viewBox="0 0 200 60" className="h-full w-full" aria-hidden="true">
          <path d="M10 30 H190" stroke="var(--line-strong)" strokeWidth="1" />
          <circle r="4" fill="var(--filament-500)">
            <animateMotion dur="3s" repeatCount="indefinite" path="M10 30 H190" />
          </circle>
          <circle cx="60" cy="30" r="2.5" fill="var(--coral)" />
          <circle cx="120" cy="30" r="2.5" fill="var(--mint)" />
        </svg>
      );
  }
}

/**
 * Capabilities (§7.7): bento grid of nine tiles. Tiles tilt toward the cursor
 * (max 6°, perspective 900) with a spotlight border, and rise on entry with a
 * 70ms stagger in reading order.
 */
export function Capabilities() {
  const sectionRef = useRef<HTMLElement>(null);
  const tileRefs = useRef<Array<HTMLDivElement | null>>([]);
  const reduced = useReducedMotion();

  // Entry stagger.
  useEffect(() => {
    if (reduced) return;
    const section = sectionRef.current;
    if (!section) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        tileRefs.current.filter(Boolean),
        { y: 40, opacity: 0, scale: 0.96 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.07,
          scrollTrigger: { trigger: section, start: 'top 75%', once: true },
        },
      );
    }, section);
    return () => ctx.revert();
  }, [reduced]);

  // Tilt + spotlight (fine pointers only).
  useEffect(() => {
    if (reduced) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const tiles = tileRefs.current.filter(Boolean) as HTMLDivElement[];
    const cleans: Array<() => void> = [];

    tiles.forEach((tile) => {
      const rotX = gsap.quickTo(tile, 'rotationX', { duration: 0.4, ease: 'power3.out' });
      const rotY = gsap.quickTo(tile, 'rotationY', { duration: 0.4, ease: 'power3.out' });
      const onMove = (e: PointerEvent) => {
        const rect = tile.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        tile.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
        tile.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
        rotY(gsap.utils.clamp(-6, 6, px * 12));
        rotX(gsap.utils.clamp(-6, 6, -py * 12));
      };
      const onLeave = () => {
        rotX(0);
        rotY(0);
      };
      tile.addEventListener('pointermove', onMove);
      tile.addEventListener('pointerleave', onLeave);
      cleans.push(() => {
        tile.removeEventListener('pointermove', onMove);
        tile.removeEventListener('pointerleave', onLeave);
      });
    });
    return () => cleans.forEach((fn) => fn());
  }, [reduced]);

  return (
    <section id="capabilities" ref={sectionRef} aria-labelledby="capabilities-title" className="section">
      <div className="container">
        <div className="grid-12 mb-[var(--stack-block)]">
          <div className="col-span-4 md:col-span-7 lg:col-span-8">
            <div className="hairline-row mb-8">
              <span className="mono-label">
                {CAPABILITIES.index} / {CAPABILITIES.label}
              </span>
              <span className="hairline-rule is-drawn" aria-hidden="true" />
            </div>
            <h2 id="capabilities-title" className="h-display-lg text-[var(--text-1)]">
              {CAPABILITIES.h2a} <em className="gold-text">{CAPABILITIES.h2b}</em>
            </h2>
          </div>
        </div>

        <div
          className="grid grid-cols-1 gap-[var(--bento-gap)] md:grid-cols-8 lg:grid-cols-12"
          style={{ gridAutoRows: 'var(--bento-row)' }}
        >
          {CAPABILITIES.tiles.map((tile, i) => (
            <div
              key={tile.title}
              ref={(el) => {
                tileRefs.current[i] = el;
              }}
              className={`card relative flex flex-col justify-between overflow-hidden ${PLACEMENT[i]}`}
              style={{ perspective: 900, transformStyle: 'preserve-3d', minHeight: 200 }}
            >
              <div>
                <h3 className="h4 text-[var(--text-1)]">{tile.title}</h3>
                <p className="mt-2 max-w-[46ch] text-[14px] leading-relaxed text-[var(--text-2)]">{tile.body}</p>
              </div>
              <div className="mt-4 h-[90px] flex-none" style={{ transform: 'translateZ(24px)' }}>
                <TileVisual kind={tile.visual} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
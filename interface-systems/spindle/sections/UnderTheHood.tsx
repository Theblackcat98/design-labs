'use client';

import { useEffect, useRef } from 'react';
import { gsap, configureGSAP } from '@/lib/motion/gsap-setup';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useScrollFrame } from '@/hooks/useScrollState';
import { HOOD } from '@/lib/copy';

/* Syntax palette (§7.8): keys sky, strings mint, numbers lemon, booleans rose. */
type CodeSeg = { text: string; kind: 'key' | 'string' | 'number' | 'bool' | 'plain' | 'comment' };
const CODE_LINES: CodeSeg[][] = [
  [{ text: 'orchestrator:', kind: 'key' }],
  [{ text: '  model: ', kind: 'plain' }, { text: 'auto', kind: 'string' }],
  [{ text: '  max_parallel: ', kind: 'plain' }, { text: '10', kind: 'number' }],
  [{ text: '  priority: ', kind: 'plain' }, { text: 'dynamic', kind: 'string' }],
  [],
  [{ text: 'projects:', kind: 'key' }],
  [{ text: '  atlas:', kind: 'key' }],
  [{ text: '    agents: ', kind: 'plain' }, { text: '[coder, reviewer, browser]', kind: 'string' }],
  [{ text: '    budget: ', kind: 'plain' }, { text: '{ ', kind: 'plain' }, { text: 'concurrency: ', kind: 'plain' }, { text: '4', kind: 'number' }, { text: ', usd: ', kind: 'plain' }, { text: '40', kind: 'number' }, { text: ' }', kind: 'plain' }],
  [{ text: '    approval: ', kind: 'plain' }, { text: 'on_destructive', kind: 'bool' }],
  [{ text: '  beacon:', kind: 'key' }],
  [{ text: '    agents: ', kind: 'plain' }, { text: '[scribe, researcher, analyst]', kind: 'string' }],
  [{ text: '    budget: ', kind: 'plain' }, { text: '{ ', kind: 'plain' }, { text: 'concurrency: ', kind: 'plain' }, { text: '3', kind: 'number' }, { text: ' }', kind: 'plain' }],
  [{ text: '  cinder:', kind: 'key' }],
  [{ text: '    agents: ', kind: 'plain' }, { text: '[researcher, analyst, scribe]', kind: 'string' }],
  [{ text: '    memory: ', kind: 'plain' }, { text: 'scoped', kind: 'bool' }],
];

const KIND_COLOR: Record<string, string> = {
  key: 'var(--sky)',
  string: 'var(--mint)',
  number: 'var(--lemon)',
  bool: 'var(--rose)',
  plain: 'var(--text-2)',
  comment: 'var(--text-3)',
};

const ROW_ICONS = ['M4 10h12', 'M10 4v12M4 10h12', 'M4 6h12M4 10h12M4 14h8', 'M6 6l4 4-4 4M12 6l4 4-4 4', 'M4 10h4l2-3 2 6 2-3h4'];

/**
 * Under the Hood (§7.8): code card that types itself on entry, a quiet
 * architecture diagram whose rows highlight in sync, count-up stats, a
 * security band and a velocity-scaled logo marquee.
 */
export function UnderTheHood() {
  const sectionRef = useRef<HTMLElement>(null);
  const lineRefs = useRef<Array<HTMLDivElement | null>>([]);
  const rowRefs = useRef<Array<SVGGElement | null>>([]);
  const statRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  // Type the code on entry; sync block highlights with the diagram.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const { ScrollTrigger } = configureGSAP();

    const ctx = gsap.context(() => {
      if (reduced) {
        lineRefs.current.forEach((l) => l && gsap.set(l, { clipPath: 'inset(0 0 0 0)' }));
        return;
      }
      const tl = gsap.timeline({
        scrollTrigger: { trigger: section, start: 'top 70%', once: true },
      });
      lineRefs.current.forEach((line, i) => {
        if (!line) return;
        tl.to(line, { clipPath: 'inset(0 0 0 0)', duration: 0.12, ease: 'none' }, i * 0.06);
      });
      // Highlight diagram rows as related blocks finish typing.
      const highlight = (rows: number[], at: number) => {
        tl.call(() => rows.forEach((r) => rowRefs.current[r]?.classList.add('row-active')), undefined, at);
        tl.call(() => rows.forEach((r) => rowRefs.current[r]?.classList.remove('row-active')), undefined, at + 1.2);
      };
      highlight([1], 0.5); // orchestrator block -> Orchestrator row
      highlight([2], 1.2); // project lanes
      highlight([2, 3], 1.6);
    }, section);

    return () => ctx.revert();
  }, [reduced]);

  // Stats count-up on enter.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const { ScrollTrigger } = configureGSAP();
    const ctx = gsap.context(() => {
      HOOD.stats.forEach((stat, i) => {
        const el = statRefs.current[i];
        if (!el) return;
        if (reduced) {
          el.textContent = stat.value;
          return;
        }
        const proxy = { v: 0 };
        gsap.to(proxy, {
          v: stat.numeric,
          duration: 1.4,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
          onUpdate: () => {
            const decimals = stat.decimals ?? 0;
            el.textContent = `${stat.prefix ?? ''}${proxy.v.toFixed(decimals)}${stat.suffix}`;
          },
        });
      });
    }, section);
    return () => ctx.revert();
  }, [reduced]);

  // Marquee speed scales with |velocity|.
  useScrollFrame((s) => {
    const el = marqueeRef.current;
    if (!el) return;
    const speed = 1 + Math.min(1, Math.abs(s.frame.velocity) * 4);
    el.style.setProperty('--marquee-dur', `${(36 / speed).toFixed(1)}s`);
  });

  return (
    <section id="hood" ref={sectionRef} aria-labelledby="hood-title" className="section">
      <div className="container">
        <div className="grid-12 mb-[var(--stack-block)]">
          <div className="col-span-4 md:col-span-7 lg:col-span-8">
            <div className="hairline-row mb-8">
              <span className="mono-label">
                {HOOD.index} / {HOOD.label}
              </span>
              <span className="hairline-rule is-drawn" aria-hidden="true" />
            </div>
            <h2 id="hood-title" className="h-display-lg text-[var(--text-1)]">
              {HOOD.h2}
            </h2>
          </div>
        </div>

        <div className="grid-12" style={{ gap: 'var(--gutter)' }}>
          {/* Code card */}
          <div className="col-span-4 md:col-span-8 lg:col-span-6">
            <div className="window">
              <div className="window-bar">
                <span className="window-dot" aria-hidden="true" />
                <span className="window-dot" aria-hidden="true" />
                <span className="window-dot" aria-hidden="true" />
                <span className="window-title">{HOOD.codeTitle}</span>
              </div>
              <div className="p-5 font-mono text-[12px] leading-[1.7]">
                {CODE_LINES.map((line, i) => (
                  <div
                    key={i}
                    ref={(el) => {
                      lineRefs.current[i] = el;
                    }}
                    data-block={i < 4 ? 'orchestrator' : i < 6 ? 'projects' : 'project'}
                    className="code-line"
                    style={{ clipPath: reduced ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)', whiteSpace: 'pre', minHeight: '1.7em' }}
                  >
                    {line.length === 0 ? ' ' : line.map((seg, j) => (
                      <span key={j} style={{ color: KIND_COLOR[seg.kind] }}>
                        {seg.text}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Architecture diagram */}
          <div className="col-span-4 md:col-span-8 lg:col-span-6">
            <div className="card flex h-full flex-col justify-center" style={{ minHeight: 420 }}>
              <svg viewBox="0 0 420 460" className="h-full w-full" role="img" aria-label="Architecture: main thread, orchestrator, project lanes, agent pool and tools connected in a stack">
                {HOOD.diagramRows.map((row, i) => {
                  const y = 20 + i * 92;
                  return (
                    <g key={row}>
                      {i < HOOD.diagramRows.length - 1 && (
                        <g>
                          <path d={`M210 ${y + 56} L210 ${y + 92}`} stroke="var(--line-strong)" strokeWidth="1" />
                          <circle r="2" fill="var(--filament-500)">
                            <animateMotion dur={`${1.6 + i * 0.3}s`} repeatCount="indefinite" path={`M210 ${y + 56} L210 ${y + 92}`} />
                          </circle>
                          <circle r="1.5" fill="var(--mint)">
                            <animateMotion dur={`${2.2 + i * 0.2}s`} repeatCount="indefinite" path={`M210 ${y + 92} L210 ${y + 56}`} />
                          </circle>
                        </g>
                      )}
                      <g
                        ref={(el) => {
                          rowRefs.current[i] = el;
                        }}
                        className="hood-row"
                      >
                        <rect x={60} y={y} width={300} height={56} rx={12} fill="var(--ink-850)" stroke="var(--line)" />
                        <g transform={`translate(84 ${y + 18})`} stroke="var(--text-3)" strokeWidth="1.5" fill="none" strokeLinecap="round">
                          <path d={ROW_ICONS[i]} />
                        </g>
                        <text x={116} y={y + 33} fontSize="12" fill="var(--text-2)" className="font-mono">
                          {row}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="mt-[var(--stack-block)] grid grid-cols-2 gap-px md:grid-cols-4" style={{ background: 'var(--line)' }}>
          {HOOD.stats.map((stat, i) => (
            <div key={stat.caption} className="px-6 py-8" style={{ background: 'var(--ink-950)' }}>
              <span
                ref={(el) => {
                  statRefs.current[i] = el;
                }}
                className="tabular block font-display text-[var(--fs-display-md)] text-[var(--text-1)]"
              >
                {reduced ? stat.value : `${stat.prefix ?? ''}0${stat.suffix}`}
              </span>
              <span className="mono-label mt-2 block">{stat.caption}</span>
            </div>
          ))}
        </div>

        {/* Security band */}
        <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-4">
          {HOOD.security.map((item) => (
            <span key={item} className="flex items-center gap-2.5 text-[13px] text-[var(--text-2)]">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ color: 'var(--filament-500)' }}>
                <path d="M8 1.5l5 2v4c0 3.5-2.2 5.8-5 7-2.8-1.2-5-3.5-5-7v-4l5-2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M5.8 8l1.6 1.6 3-3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {item}
            </span>
          ))}
        </div>

        {/* Logo marquee (neutral text wordmarks, not real logos) */}
        <div ref={marqueeRef} className="marquee mt-14" aria-hidden="true">
          <div className="marquee-track">
            {[...HOOD.marquee, ...HOOD.marquee].map((name, i) => (
              <span key={i} className="font-mono text-[13px] uppercase tracking-[0.14em]" style={{ color: 'var(--text-3)', filter: 'grayscale(1)' }}>
                {name}
              </span>
            ))}
          </div>
        </div>
      </div>

      <style jsx global>{`
        .hood-row rect { transition: stroke var(--dur-base) var(--ease-out), fill var(--dur-base) var(--ease-out); }
        .hood-row.row-active rect { stroke: color-mix(in srgb, var(--filament-500) 55%, transparent); fill: color-mix(in srgb, var(--filament-500) 8%, var(--ink-850)); }
        .hood-row.row-active text { fill: var(--text-1); }
      `}</style>
    </section>
  );
}
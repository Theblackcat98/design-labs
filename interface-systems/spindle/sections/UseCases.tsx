'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/motion/gsap-setup';
import { USE_CASES } from '@/lib/copy';
import { USE_CASE_PROJECTS } from '@/lib/projects';
import { AGENT_MAP } from '@/lib/agents';
import { Tabs } from '@/components/ui/Tabs';
import { AgentIcon } from '@/components/ui/AgentIcon';

/**
 * Use Cases (§7.9): pinned +100vh. Centered tab bar; two-column panel with a
 * prompt card and a project-lanes preview. Switching tabs cross-fades (280ms)
 * with a thread-reroute animation from the prompt to the lanes.
 */
export function UseCases() {
  const [active, setActive] = useState(USE_CASES.tabs[0]!.id);
  const panelRef = useRef<HTMLDivElement>(null);
  const rerouteRef = useRef<SVGPathElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const tab = USE_CASES.tabs.find((t) => t.id === active) ?? USE_CASES.tabs[0]!;
  const projects = USE_CASE_PROJECTS[active] ?? [];

  // Cross-fade + reroute on tab change.
  useEffect(() => {
    const panel = panelRef.current;
    const reroute = rerouteRef.current;
    if (!panel) return;
    if (reroute) {
      const len = reroute.getTotalLength();
      gsap.fromTo(reroute, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.28, ease: 'power2.out' });
    }
    gsap.fromTo(panel, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power3.out' });
  }, [active]);

  return (
    <section
      id="usecases"
      ref={sectionRef}
      aria-labelledby="usecases-title"
      className="relative flex items-center"
      style={{ minHeight: '100svh', paddingBlock: 'var(--section-y-tight)' }}
    >
      <div className="container w-full">
        <div className="mb-10 text-center">
          <div className="hairline-row mb-8 justify-center">
            <span className="mono-label">
              {USE_CASES.index} / {USE_CASES.label}
            </span>
            <span className="hairline-rule is-drawn" aria-hidden="true" />
          </div>
          <h2 id="usecases-title" className="h-display-lg text-[var(--text-1)]">
            {USE_CASES.h2a} <em className="gold-text">{USE_CASES.h2b}</em>
          </h2>
        </div>

        <div className="no-scrollbar mx-auto mb-10 max-w-[720px] overflow-x-auto">
          <Tabs
            tabs={USE_CASES.tabs.map((t) => ({ id: t.id, label: t.label }))}
            active={active}
            onChange={setActive}
            className="justify-center"
          />
        </div>

        <div className="grid-12 items-stretch" style={{ gap: 'var(--gutter)' }}>
          {/* Prompt card */}
          <div className="col-span-4 md:col-span-4 lg:col-span-6">
            <div ref={panelRef} className="card flex h-full flex-col" id={`panel-${active}`} role="tabpanel" aria-labelledby={`tab-${active}`}>
              <p className="mono-label mb-4">You say</p>
              <p className="font-display text-[var(--fs-h3)] leading-snug text-[var(--text-1)]">&ldquo;{tab.prompt}&rdquo;</p>
              <div className="mt-auto pt-6">
                <div className="flex items-center gap-3 rounded-[10px] px-4 py-3" style={{ background: 'color-mix(in srgb, var(--ok) 8%, var(--lane-bg))', border: '1px solid color-mix(in srgb, var(--ok) 25%, transparent)' }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <path d="M2.5 7.5L5.5 10.5L11.5 3.5" stroke="var(--ok)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="font-mono text-[12px] text-[var(--text-2)]">{tab.result}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Lanes preview */}
          <div className="col-span-4 md:col-span-4 lg:col-span-6">
            <div className="card flex h-full flex-col" style={{ position: 'relative' }}>
              {/* reroute thread from prompt to lanes */}
              <svg className="pointer-events-none absolute -left-8 top-1/2 hidden h-24 w-8 lg:block" viewBox="0 0 32 96" aria-hidden="true">
                <path ref={rerouteRef} d="M0 48 C 16 48, 16 48, 32 48" fill="none" stroke="var(--filament-500)" strokeWidth="1.5" />
              </svg>
              <p className="mono-label mb-4">Spindle runs</p>
              <div className="flex flex-1 flex-col gap-3">
                {projects.map((p) => (
                  <div key={p.name} data-project={p.name} className="rounded-[12px] px-4 py-3" style={{ background: 'var(--lane-bg)', border: '1px solid var(--lane-border)' }}>
                    <div className="flex items-center gap-2">
                      <span aria-hidden="true" className="text-[14px] text-[var(--text-1)]">{p.glyph}</span>
                      <span className="text-[14px] font-medium text-[var(--text-1)]">{p.name}</span>
                      <span className="ml-auto flex gap-1.5">
                        {p.agents.map((a, j) => (
                          <span key={j} data-agent={a} data-agent-chip={a} className="grid h-5 w-5 place-items-center rounded-[5px]" style={{ background: 'color-mix(in srgb, var(--agent) 14%, transparent)', color: 'var(--agent)' }} title={AGENT_MAP[a]?.name}>
                            <AgentIcon agent={a} size={12} />
                          </span>
                        ))}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
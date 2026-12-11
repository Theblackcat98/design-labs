'use client';

import { useEffect, useRef } from 'react';
import { gsap, configureGSAP } from '@/lib/motion/gsap-setup';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useMedia } from '@/hooks/useMedia';
import { CREW } from '@/lib/copy';
import { AGENTS, BYO_AGENT, type Agent } from '@/lib/agents';
import { AgentIcon } from '@/components/ui/AgentIcon';
import { scrollStore } from '@/hooks/useScrollState';

function parseHue(css: string): [number, number, number] {
  const m = css.trim().match(/^#([0-9a-f]{6})$/i);
  if (m) {
    const n = parseInt(m[1]!, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return [255, 180, 84];
}

/** Per-agent looping header animation (§7.6). */
function CrewAnim({ agent }: { agent: Agent | 'byo' }) {
  const id = agent === 'byo' ? 'byo' : agent.id;
  switch (id) {
    case 'researcher':
      return (
        <div className="crew-anim" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="crew-line crew-highlight" style={{ animationDelay: `${i * 0.5}s`, width: `${70 - i * 14}%` }} />
          ))}
        </div>
      );
    case 'coder':
      return (
        <div className="crew-anim" aria-hidden="true">
          <span className="crew-code font-mono">const plan = route(msg);</span>
          <span className="caret" />
        </div>
      );
    case 'browser':
      return (
        <div className="crew-anim crew-browser" aria-hidden="true">
          <span className="crew-wire" />
          <span className="crew-cursor" />
        </div>
      );
    case 'reviewer':
      return (
        <div className="crew-anim" aria-hidden="true">
          <span className="crew-diff" />
          <svg className="crew-stamp" width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M6 15l5 5L22 8" stroke="var(--violet)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      );
    case 'analyst':
      return (
        <div className="crew-anim crew-bars" aria-hidden="true">
          {[0.4, 0.75, 0.55, 1, 0.65].map((h, i) => (
            <span key={i} className="crew-bar" style={{ height: `${h * 100}%`, animationDelay: `${i * 0.15}s` }} />
          ))}
        </div>
      );
    case 'scribe':
      return (
        <div className="crew-anim" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="crew-line crew-write" style={{ animationDelay: `${i * 0.6}s`, width: `${80 - i * 18}%` }} />
          ))}
        </div>
      );
    default:
      return (
        <div className="crew-anim crew-plug" aria-hidden="true">
          <span className="crew-plug-a" />
          <span className="crew-plug-b" />
        </div>
      );
  }
}

/**
 * The Crew (§7.6): vertical scroll maps to a horizontal track (pinned, scrub 1).
 * The card nearest the viewport center scales to 1.05 with its agent glow;
 * --mood-a/b follow the active agent hue. Mobile: native scroll-snap carousel.
 */
export function Crew() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dotsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const reduced = useReducedMotion();
  const isMobile = useMedia('(max-width: 767px)');
  const total = AGENTS.length + 1;

  useEffect(() => {
    if (isMobile || reduced) return;
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    const { ScrollTrigger } = configureGSAP();

    const ctx = gsap.context(() => {
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: () => {
            // Active card = nearest to viewport center; drive mood hue.
            const center = window.innerWidth / 2;
            let best = 0;
            let bestDist = Infinity;
            cardRefs.current.forEach((card, i) => {
              if (!card) return;
              const rect = card.getBoundingClientRect();
              const d = Math.abs(rect.left + rect.width / 2 - center);
              if (d < bestDist) {
                bestDist = d;
                best = i;
              }
              const active = i === best;
              card.style.opacity = active ? '1' : '0.6';
              card.style.transform = active ? 'scale(1.05)' : 'scale(0.96)';
            });
            // The active card's --agent token resolves to its hue; BYO uses gold.
            const activeCard = cardRefs.current[best];
            const agentAttr = activeCard?.dataset.agent;
            const hue =
              agentAttr && agentAttr.length > 0
                ? getComputedStyle(activeCard).getPropertyValue('--agent')
                : '#FFB454';
            const [r, g, b] = parseHue(hue);
            scrollStore.extras.crewHue = [r, g, b];
          },
        },
      });
    }, section);

    return () => ctx.revert();
  }, [isMobile, reduced]);

  // Mobile carousel dots.
  useEffect(() => {
    if (!isMobile) return;
    const carousel = trackRef.current;
    if (!carousel) return;
    const onScroll = () => {
      const idx = Math.round(carousel.scrollLeft / (carousel.clientWidth * 0.86));
      dotsRef.current.forEach((d, i) => d && d.setAttribute('aria-current', i === idx ? 'true' : 'false'));
    };
    carousel.addEventListener('scroll', onScroll, { passive: true });
    return () => carousel.removeEventListener('scroll', onScroll);
  }, [isMobile]);

  const scrollToCard = (i: number) => {
    const card = cardRefs.current[i];
    const carousel = trackRef.current;
    if (card && carousel) carousel.scrollTo({ left: card.offsetLeft - 24, behavior: 'smooth' });
  };

  return (
    <section id="crew" ref={sectionRef} aria-labelledby="crew-title" className="relative overflow-hidden" style={{ minHeight: '100svh' }}>
      <div className="container flex h-full flex-col justify-center" style={{ paddingTop: 96, paddingBottom: 48 }}>
        {/* Pinned header */}
        <div className="grid-12 mb-10">
          <div className="col-span-4 md:col-span-6 lg:col-span-6">
            <div className="hairline-row mb-6">
              <span className="mono-label">
                {CREW.index} / {CREW.label}
              </span>
              <span className="hairline-rule is-drawn" aria-hidden="true" />
            </div>
            <h2 id="crew-title" className="h-display-lg text-[var(--text-1)]">
              {CREW.h2a} <em className="gold-text">{CREW.h2b}</em>
            </h2>
            <p className="lead mt-4">{CREW.sub}</p>
          </div>
        </div>

        {/* Track */}
        <div className={isMobile ? 'no-scrollbar snap-x flex gap-6 overflow-x-auto pb-4' : 'overflow-visible'}>
          <div
            ref={trackRef}
            className={isMobile ? 'contents' : 'flex gap-8 pl-[var(--page-margin)]'}
            style={isMobile ? undefined : { paddingRight: '25vw', width: 'max-content' }}
          >
            {AGENTS.map((agent, i) => (
              <div
                key={agent.id}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                data-agent={agent.id}
                className="crew-card relative flex-none overflow-hidden"
                style={{
                  width: isMobile ? '82vw' : 380,
                  height: isMobile ? 500 : 540,
                  borderRadius: 'var(--r-xl)',
                  background: 'color-mix(in srgb, var(--surface-1) 78%, transparent)',
                  border: '1px solid var(--line)',
                  boxShadow: 'var(--shadow-1)',
                  backdropFilter: 'blur(12px)',
                  transition: 'opacity var(--dur-base) var(--ease-out), transform var(--dur-base) var(--ease-out), box-shadow var(--dur-base) var(--ease-out)',
                }}
              >
                {/* Hue-tinted header with looping animation */}
                <div
                  className="relative h-[160px] overflow-hidden"
                  style={{ background: 'color-mix(in srgb, var(--agent) 9%, transparent)' }}
                >
                  <CrewAnim agent={agent} />
                </div>
                <div className="flex h-[calc(100%-160px)] flex-col p-6">
                  <span
                    className="grid h-11 w-11 place-items-center rounded-[10px]"
                    style={{ background: 'color-mix(in srgb, var(--agent) 14%, transparent)', color: 'var(--agent)', border: '1px solid color-mix(in srgb, var(--agent) 30%, transparent)' }}
                  >
                    <AgentIcon agent={agent} />
                  </span>
                  <h3 className="h3 mt-4 text-[var(--text-1)]">{agent.name}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[var(--text-2)]">{agent.roleLine}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {agent.tags.map((tag) => (
                      <span key={tag} className="chip" style={{ height: 24, fontSize: 11 }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="mt-auto flex items-center gap-2 border-t pt-4" style={{ borderColor: 'var(--line)' }}>
                    <span className="mono-label">{CREW.activeInLabel}</span>
                    <span className="flex gap-1.5 text-[13px] text-[var(--text-2)]" aria-hidden="true">
                      {agent.activeIn.map((g) => (
                        <span key={g}>{g}</span>
                      ))}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            {/* Bring your own */}
            <div
              ref={(el) => {
                cardRefs.current[AGENTS.length] = el;
              }}
              data-agent=""
              className="crew-card relative flex-none overflow-hidden"
              style={{
                width: isMobile ? '82vw' : 380,
                height: isMobile ? 500 : 540,
                borderRadius: 'var(--r-xl)',
                background: 'transparent',
                border: '1.5px dashed color-mix(in srgb, var(--filament-500) 45%, transparent)',
                transition: 'opacity var(--dur-base) var(--ease-out), transform var(--dur-base) var(--ease-out)',
              }}
            >
              <div className="relative h-[160px] overflow-hidden" style={{ background: 'color-mix(in srgb, var(--filament-500) 6%, transparent)' }}>
                <CrewAnim agent="byo" />
              </div>
              <div className="flex h-[calc(100%-160px)] flex-col p-6">
                <span
                  className="grid h-11 w-11 place-items-center rounded-[10px]"
                  style={{ background: 'color-mix(in srgb, var(--filament-500) 14%, transparent)', color: 'var(--filament-500)', border: '1px solid color-mix(in srgb, var(--filament-500) 35%, transparent)' }}
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M7 3v4M13 3v4M5 7h10v3a5 5 0 0 1-10 0V7zM10 15v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
                <h3 className="h3 mt-4 text-[var(--text-1)]">{BYO_AGENT.name}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[var(--text-2)]">{BYO_AGENT.roleLine}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {BYO_AGENT.tags.map((tag) => (
                    <span key={tag} className="chip" style={{ height: 24, fontSize: 11 }}>
                      {tag}
                    </span>
                  ))}
                </div>
                <a href="#" className="btn-link mt-auto self-start text-[14px] text-[var(--filament-300)]">
                  {CREW.byoLink} <span aria-hidden="true">→</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile dot pager */}
        {isMobile && (
          <div className="mt-4 flex justify-center gap-2">
            {Array.from({ length: total }, (_, i) => (
              <button
                key={i}
                ref={(el) => {
                  dotsRef.current[i] = el;
                }}
                onClick={() => scrollToCard(i)}
                aria-label={`Go to card ${i + 1}`}
                className="h-2 w-2 rounded-full transition-all"
                style={{ background: 'var(--line-strong)' }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
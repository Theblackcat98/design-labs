'use client';

import { useEffect, useRef } from 'react';
import { gsap, configureGSAP } from '@/lib/motion/gsap-setup';
import { VOICES } from '@/lib/copy';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useMedia } from '@/hooks/useMedia';

// Parallax drift per card (0.9x / 1.1x / 1x scroll speed).
const SPEEDS = [0.9, 1.1, 1];
const OFFSETS = [0, 80, 32];

/**
 * Voices (§7.12): three large quote cards in a staggered layout, drifting at
 * different parallax speeds. Mobile: native swipe carousel with a 1-card peek.
 */
export function Voices() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const reduced = useReducedMotion();
  const isMobile = useMedia('(max-width: 767px)');

  useEffect(() => {
    if (reduced || isMobile) return;
    const section = sectionRef.current;
    if (!section) return;
    const { ScrollTrigger } = configureGSAP();
    const ctx = gsap.context(() => {
      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        gsap.fromTo(
          card,
          { y: (1 - SPEEDS[i]!) * -120 + OFFSETS[i] },
          {
            y: (1 - SPEEDS[i]!) * 120 + OFFSETS[i],
            ease: 'none',
            scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: 1 },
          },
        );
      });
    }, section);
    return () => ctx.revert();
  }, [reduced, isMobile]);

  return (
    <section id="voices" ref={sectionRef} aria-labelledby="voices-title" className="section overflow-hidden">
      <div className="container">
        <div className="mb-[var(--stack-block)]">
          <div className="hairline-row mb-8">
            <span className="mono-label">
              {VOICES.index} / {VOICES.label}
            </span>
            <span className="hairline-rule is-drawn" aria-hidden="true" />
          </div>
          <h2 id="voices-title" className="sr-only">
            Voices
          </h2>
        </div>

        <div className={isMobile ? 'no-scrollbar snap-x flex gap-5 overflow-x-auto pb-4' : 'grid grid-cols-12 gap-[var(--gutter)]'}>
          {VOICES.quotes.map((q, i) => (
            <figure
              key={q.name}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className={isMobile ? 'w-[85vw] flex-none' : i === 0 ? 'col-span-5' : i === 1 ? 'col-span-5 col-start-7' : 'col-span-5 col-start-4'}
              style={isMobile ? undefined : { marginTop: OFFSETS[i] }}
            >
              <div className="card h-full" style={{ background: 'color-mix(in srgb, var(--surface-1) 60%, transparent)' }}>
                <blockquote className="font-display text-[var(--fs-display-md)] leading-[1.15] text-[var(--text-1)]" style={{ fontSize: 'clamp(1.5rem, 1.2rem + 1vw, 2.1rem)' }}>
                  &ldquo;{q.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-6">
                  <span className="block text-[14px] font-medium text-[var(--text-1)]">{q.name}</span>
                  <span className="mono-label mt-1 block">{q.role}</span>
                </figcaption>
              </div>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
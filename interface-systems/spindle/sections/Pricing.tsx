'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/motion/gsap-setup';
import { PRICING } from '@/lib/copy';
import { Toggle } from '@/components/ui/Toggle';
import { track } from '@/lib/analytics';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Pricing (§7.11) — the light interlude. --paper-mix is tweened globally by
 * MoodGradient as this section enters/exits. Prices roll between monthly and
 * annual with a tabular-nums tween; the Pro card is raised with a breathing
 * gold glow.
 */
export function Pricing() {
  const [annual, setAnnual] = useState(false);
  const priceRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const reduced = useReducedMotion();

  // Price roll on toggle.
  useEffect(() => {
    PRICING.tiers.forEach((tier, i) => {
      const el = priceRefs.current[i];
      if (!el) return;
      const target = annual ? tier.annual : tier.monthly;
      if (reduced) {
        el.textContent = `$${target}`;
        return;
      }
      const current = Number(el.textContent.replace('$', '')) || 0;
      const proxy = { v: current };
      gsap.to(proxy, {
        v: target,
        duration: 0.45,
        ease: 'power2.out',
        onUpdate: () => {
          el.textContent = `$${Math.round(proxy.v)}`;
        },
      });
    });
  }, [annual, reduced]);

  return (
    <section id="pricing" aria-labelledby="pricing-title" className="paper-section section relative">
      <div className="container relative">
        <div className="mb-12 text-center">
          <div className="hairline-row mb-8 justify-center">
            <span className="mono-label">
              {PRICING.index} / {PRICING.label}
            </span>
            <span className="hairline-rule is-drawn" aria-hidden="true" />
          </div>
          <h2 id="pricing-title" className="h-display-lg" style={{ color: 'var(--paper-ink)' }}>
            {PRICING.h2a} <em className="italic" style={{ color: 'var(--filament-700)' }}>{PRICING.h2b}</em>
          </h2>
          <p className="lead mx-auto mt-4 max-w-[52ch]" style={{ color: 'var(--paper-ink-2)' }}>
            {PRICING.sub}
          </p>

          <div className="mt-8 flex items-center justify-center gap-3">
            <Toggle
              options={PRICING.toggle}
              value={annual ? 1 : 0}
              onChange={(i) => {
                setAnnual(i === 1);
                track({ name: 'pricing_toggle', props: { mode: i === 1 ? 'annual' : 'monthly' } });
              }}
            />
            <span className="mono-label" style={{ color: 'var(--filament-700)' }}>
              {PRICING.annualTag}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-[var(--gutter)] md:grid-cols-3">
          {PRICING.tiers.map((tier, i) => (
            <div
              key={tier.name}
              className={`card relative flex flex-col ${tier.primary ? 'pro-glow order-first md:order-none' : ''}`}
              style={
                tier.primary
                  ? {
                      borderColor: 'var(--filament-500)',
                      transform: 'translateY(-16px)',
                      background: 'color-mix(in srgb, #FFFFFF 90%, transparent)',
                    }
                  : undefined
              }
            >
              {tier.primary && (
                <span
                  className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-pill px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider"
                  style={{ background: 'var(--filament-500)', color: 'var(--ink-950)' }}
                >
                  {PRICING.mostChosen}
                </span>
              )}
              <h3 className="h4" style={{ color: 'var(--paper-ink)' }}>
                {tier.name}
              </h3>
              <p className="mt-1 text-[13px]" style={{ color: 'var(--paper-ink-3)' }}>
                {tier.blurb}
              </p>
              <div className="mt-6 flex items-baseline gap-1">
                <span
                  ref={(el) => {
                    priceRefs.current[i] = el;
                  }}
                  className="tabular font-display text-[56px] leading-none"
                  style={{ color: 'var(--paper-ink)' }}
                >
                  ${tier.monthly}
                </span>
                {tier.unit && (
                  <span className="font-mono text-[12px]" style={{ color: 'var(--paper-ink-3)' }}>
                    {tier.unit}
                  </span>
                )}
              </div>
              <ul className="mt-6 flex flex-1 flex-col gap-2.5">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[13px]" style={{ color: 'var(--paper-ink-2)' }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="mt-0.5 flex-none" style={{ color: 'var(--filament-600)' }}>
                      <path d="M3 8.5L6.5 12L13 4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <a
                  href="#access"
                  className={`btn ${tier.primary ? 'btn-primary' : 'btn-ghost'} btn-md w-full`}
                  onClick={() => track({ name: 'cta_click', props: { id: `pricing-${tier.name.toLowerCase()}`, label: tier.cta } })}
                >
                  {tier.cta}
                </a>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-14 text-center text-[14px]" style={{ color: 'var(--paper-ink-2)' }}>
          {PRICING.footnote}{' '}
          <a href="#access" className="btn-link font-medium" style={{ color: 'var(--paper-ink)' }}>
            {PRICING.footnoteLink} <span aria-hidden="true">→</span>
          </a>
        </p>
      </div>
    </section>
  );
}
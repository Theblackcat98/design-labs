'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/motion/gsap-setup';
import { FOOTER } from '@/lib/copy';
import { SpindleMark } from '@/components/ui/SpindleMark';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const SOCIALS = [
  {
    name: 'X',
    path: 'M3 3l5.8 7.7L3.2 17h2.6l4.2-4.9L14 17h4l-6.1-8.1L17.6 3H15l-3.9 4.5L7 3H3z',
  },
  {
    name: 'GitHub',
    path: 'M10 1.6c-4.6 0-8.4 3.8-8.4 8.4 0 3.7 2.4 6.9 5.7 8 .4.1.6-.2.6-.4v-1.4c-2.3.5-2.8-1-2.8-1-.4-1-.9-1.2-.9-1.2-.8-.5.1-.5.1-.5.9.1 1.3.9 1.3.9.7 1.3 1.9.9 2.4.7.1-.6.3-.9.5-1.1-1.9-.2-3.9-.9-3.9-4.2 0-.9.3-1.7.9-2.3-.1-.2-.4-1.1.1-2.3 0 0 .7-.2 2.4.9.7-.2 1.5-.3 2.2-.3s1.5.1 2.2.3c1.6-1.1 2.4-.9 2.4-.9.5 1.2.2 2.1.1 2.3.6.6.9 1.4.9 2.3 0 3.3-2 4-3.9 4.2.3.3.6.8.6 1.6v2.4c0 .2.2.5.6.4 3.3-1.1 5.7-4.3 5.7-8 0-4.6-3.8-8.4-8.4-8.4z',
  },
  {
    name: 'LinkedIn',
    path: 'M4.5 3A1.5 1.5 0 0 0 3 4.5 1.5 1.5 0 0 0 4.5 6 1.5 1.5 0 0 0 6 4.5 1.5 1.5 0 0 0 4.5 3zM3.3 7.5v9.5h2.5V7.5H3.3zm4.2 0v9.5h2.5v-5.1c0-1.5 2-1.6 2 0v5.1h2.5v-5.5c0-2.8-3.1-2.7-4.5-1.3V7.5H7.5z',
  },
  {
    name: 'YouTube',
    path: 'M18 6.2c-.2-1-.9-1.7-1.9-1.9C14.4 4 10 4 10 4s-4.4 0-6.1.3c-1 .2-1.7.9-1.9 1.9C1.7 7.9 1.7 10 1.7 10s0 2.1.3 3.8c.2 1 .9 1.7 1.9 1.9 1.7.3 6.1.3 6.1.3s4.4 0 6.1-.3c1-.2 1.7-.9 1.9-1.9.3-1.7.3-3.8.3-3.8s0-2.1-.3-3.8zM8.4 12.6V7.4l5.2 2.6-5.2 2.6z',
  },
];

/**
 * Footer (§7.15): huge faded outlined wordmark revealed upward by parallax,
 * 5-column layout, status pill, socials, copyright.
 */
export function Footer() {
  const sectionRef = useRef<HTMLElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        wordRef.current,
        { yPercent: 32 },
        {
          yPercent: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: 1,
          },
        },
      );
    }, sectionRef);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <footer id="footer" ref={sectionRef} className="relative overflow-hidden" style={{ background: 'var(--ink-1000)' }}>
      {/* Huge outlined wordmark behind the content */}
      <div
        ref={wordRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-[4vw] select-none text-center font-display leading-none"
        style={{
          fontSize: 'clamp(120px, 20vw, 420px)',
          color: 'transparent',
          WebkitTextStroke: '1px var(--line-strong)',
        }}
      >
        Spindle
      </div>

      <div className="container relative z-10 pb-10 pt-24">
        <div className="grid grid-cols-4 gap-8 md:grid-cols-12">
          {/* Brand */}
          <div className="col-span-4 md:col-span-4">
            <div className="flex items-center gap-2.5">
              <SpindleMark size={22} />
              <span className="font-display text-[22px] leading-none text-[var(--text-1)]">Spindle</span>
            </div>
            <p className="mt-4 max-w-[30ch] text-[14px] leading-relaxed text-[var(--text-2)]">{FOOTER.tagline}</p>
            <div className="chip mt-6" style={{ color: 'var(--text-2)' }}>
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background: 'var(--ok)',
                  animation: 'dot-pulse 2s ease-in-out infinite',
                }}
              />
              {FOOTER.status}
            </div>
          </div>

          {/* Link columns */}
          <div className="col-span-4 grid grid-cols-2 gap-8 md:col-span-8 md:grid-cols-4">
            {FOOTER.columns.map((col) => (
              <div key={col.title}>
                <h3 className="mono-label mb-4">{col.title}</h3>
                <ul className="flex flex-col gap-2.5">
                  {col.links.map((link) => (
                    <li key={link}>
                      <a href="#" className="btn-link text-[14px] text-[var(--text-2)] hover:text-[var(--text-1)]">
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-6 border-t pt-8 md:flex-row md:items-center" style={{ borderColor: 'var(--line)' }}>
          <p className="mono-label">{FOOTER.copyright}</p>
          <div className="flex items-center gap-5">
            {SOCIALS.map((s) => (
              <a
                key={s.name}
                href="#"
                aria-label={s.name}
                className="text-[var(--text-3)] transition-transform duration-[var(--dur-fast)] hover:-translate-y-0.5 hover:text-[var(--text-1)]"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path d={s.path} />
                </svg>
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
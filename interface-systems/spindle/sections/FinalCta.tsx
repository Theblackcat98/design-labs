'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap, configureGSAP } from '@/lib/motion/gsap-setup';
import { ACCESS } from '@/lib/copy';
import { AGENTS } from '@/lib/agents';
import { SpindleMark } from '@/components/ui/SpindleMark';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { track } from '@/lib/analytics';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Convergence threads: three agent-hued branches + the gold master. */
const CONVERGE = [
  { d: 'M 120 0 C 120 120, 300 160, 480 210', color: 'var(--coral)' },
  { d: 'M 480 0 L 480 210', color: 'var(--filament-500)' },
  { d: 'M 840 0 C 840 120, 660 160, 480 210', color: 'var(--mint)' },
  { d: 'M 300 0 C 300 140, 400 170, 480 210', color: 'var(--rose)' },
];

/**
 * Access / Final CTA (§7.14) — the climax. Pinned +100vh: every thread
 * converges and knots into the spindle icon while a gold glow swells (driven
 * globally by --access-glow + the orb scale). Email capture validates on blur
 * and submit; success morphs the button to a check and bursts ~24 tiny
 * threads in agent hues.
 */
export function FinalCta() {
  const sectionRef = useRef<HTMLElement>(null);
  const convergeRefs = useRef<Array<SVGPathElement | null>>([]);
  const spindleRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const burstRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const reduced = useReducedMotion();

  // Convergence scrub.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const { ScrollTrigger } = configureGSAP();

    const ctx = gsap.context(() => {
      convergeRefs.current.forEach((p) => {
        if (!p) return;
        const len = p.getTotalLength();
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });
      gsap.set(spindleRef.current, { scale: 0.6, opacity: 0 });

      if (reduced) {
        convergeRefs.current.forEach((p) => p && gsap.set(p, { strokeDashoffset: 0 }));
        gsap.set(spindleRef.current, { scale: 1, opacity: 1 });
        return;
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=100%',
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      tl.to(convergeRefs.current, { strokeDashoffset: 0, duration: 0.6, stagger: 0.06, ease: 'power2.inOut' }, 0)
        .to(spindleRef.current, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(1.6)' }, 0.5);
    }, section);

    return () => ctx.revert();
  }, [reduced]);

  const burst = () => {
    const host = burstRef.current;
    const btn = btnRef.current;
    if (!host || !btn) return;
    const rect = btn.getBoundingClientRect();
    const hostRect = host.getBoundingClientRect();
    const cx = rect.left + rect.width / 2 - hostRect.left;
    const cy = rect.top + rect.height / 2 - hostRect.top;
    for (let i = 0; i < 24; i++) {
      const spark = document.createElement('span');
      const hue = AGENTS[i % AGENTS.length]!.hue;
      const angle = (i / 24) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 60 + Math.random() * 90;
      spark.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:2px;height:${8 + Math.random() * 10}px;border-radius:999px;background:${hue};pointer-events:none;transform:translate(-50%,-50%) rotate(${(angle * 180) / Math.PI}deg);`;
      host.appendChild(spark);
      gsap.to(spark, {
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        onComplete: () => spark.remove(),
      });
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (done) return;
    if (!EMAIL_RE.test(email.trim())) {
      setError(ACCESS.invalidEmail);
      inputRef.current?.focus();
      track({ name: 'signup_submit', props: { ok: false } });
      return;
    }
    setError('');
    setDone(true);
    track({ name: 'signup_submit', props: { ok: true } });
    if (!reduced) burst();
  };

  return (
    <section
      id="access"
      ref={sectionRef}
      aria-labelledby="access-title"
      className="relative flex items-center justify-center overflow-hidden"
      style={{ minHeight: '100svh' }}
    >
      {/* Convergence scene */}
      <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: '42svh' }} aria-hidden="true">
        <svg viewBox="0 0 960 240" preserveAspectRatio="xMidYMin meet" className="h-full w-full">
          {CONVERGE.map((c, i) => (
            <path
              key={i}
              ref={(el) => {
                convergeRefs.current[i] = el;
              }}
              d={c.d}
              fill="none"
              stroke={c.color}
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.85"
            />
          ))}
        </svg>
        <div ref={spindleRef} className="absolute left-1/2 -translate-x-1/2" style={{ top: 'calc(210 / 240 * 42svh)', filter: 'drop-shadow(0 0 24px rgba(255,180,84,0.8))' }}>
          <SpindleMark size={64} />
        </div>
      </div>

      <div className="container relative z-10 flex flex-col items-center pt-[30svh] text-center">
        <div className="hairline-row mb-8 w-full max-w-[560px] justify-center">
          <span className="mono-label">
            {ACCESS.index} / {ACCESS.label}
          </span>
          <span className="hairline-rule is-drawn" aria-hidden="true" />
        </div>
        <h2 id="access-title" className="h-display-xl text-[var(--text-1)]">
          {ACCESS.h2a}
          <br />
          <em className="gold-text">{ACCESS.h2b}</em>
        </h2>
        <p className="lead mx-auto mt-6 max-w-[52ch]">{ACCESS.sub}</p>

        {/* Burst host */}
        <div ref={burstRef} className="relative mt-10 w-full max-w-[480px]" style={{ minHeight: 52 }}>
          <form onSubmit={submit} noValidate className="relative">
            <div className={`field field-with-btn ${error ? 'field-error' : ''}`}>
              <svg className="field-thread" aria-hidden="true">
                <rect x="0" y="0" width="100%" height="100%" rx="999" />
              </svg>
              <input
                ref={inputRef}
                type="email"
                value={done ? ACCESS.success : email}
                readOnly={done}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                onBlur={() => {
                  if (email && !EMAIL_RE.test(email.trim())) setError(ACCESS.invalidEmail);
                }}
                placeholder={ACCESS.placeholder}
                aria-label="Email address"
                aria-invalid={!!error}
                disabled={done}
                style={done ? { color: 'var(--ok)' } : undefined}
              />
              <button
                ref={btnRef}
                type="submit"
                className="btn btn-primary btn-sm absolute right-1.5 top-1/2 -translate-y-1/2"
                style={done ? { background: 'var(--ok)' } : undefined}
              >
                {done ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <path d="M2.5 7.5L5.5 10.5L11.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  ACCESS.cta
                )}
              </button>
            </div>
          </form>
          {error && (
            <p className="mono-label mt-2" role="alert" style={{ color: 'var(--danger)', textTransform: 'none' }}>
              {error}
            </p>
          )}
        </div>

        <p className="mono-label mt-4">{ACCESS.microcopy}</p>
      </div>
    </section>
  );
}
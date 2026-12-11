'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/motion/gsap-setup';
import { configureGSAP } from '@/lib/motion/gsap-setup';
import { splitText } from '@/lib/motion/split-text';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useScrollFrame } from '@/hooks/useScrollState';
import { HERO } from '@/lib/copy';
import { PROJECTS } from '@/lib/projects';
import { AGENT_MAP } from '@/lib/agents';
import { Button } from '@/components/ui/Button';
import { Window } from '@/components/ui/Window';
import { track } from '@/lib/analytics';

const ROW_H = 96; // row slot height inside the projects pane
/** Initial progress-bar fills for the three project rows (scene animates them). */
const ROW_BARS = [0.62, 0.31, 0];

interface RowState {
  glyph: string;
  codename: string;
  descriptor: string;
  agents: string[];
  bar: number; // 0..1
}

/**
 * Hero (§7.2): 100svh (min 780), pinned +40vh.
 * - Centered text stack (eyebrow / H1 / sub / CTAs / trust line).
 * - App window (1040×620) whose top edge enters the first viewport at ~66%.
 *   Resting pose rotateX(14deg) scale(0.96); mouse tilt ±4°/±3° (lerp 0.08);
 *   flattens to rotateX(0) and fades across the pin.
 * - A 10s looping scene inside the window: the user message types itself, the
 *   Orchestrator replies, project rows reorder (Beacon to top, Atlas paused,
 *   Cinder slides in), gold routing threads split to the rows and merge back.
 * - H1 lines drift apart and fade on scroll; sub/CTAs/trust fade staggered.
 */
export function Hero({ onOpenVideo }: { onOpenVideo: () => void }) {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const h1Ref = useRef<HTMLHeadingElement>(null);
  const windowOuterRef = useRef<HTMLDivElement>(null);
  const windowTiltRef = useRef<HTMLDivElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const trustRef = useRef<HTMLParagraphElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);

  const userBubbleRef = useRef<HTMLDivElement>(null);
  const userTextRef = useRef<HTMLSpanElement>(null);
  const orchBubbleRef = useRef<HTMLDivElement>(null);
  const orchTextRef = useRef<HTMLSpanElement>(null);
  const rowsRef = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const barsRef = useRef<Array<HTMLSpanElement | null>>([null, null, null]);
  const dotsRef = useRef<Array<HTMLElement | null>>([]);
  const branchSvgRef = useRef<SVGSVGElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);

  const reduced = useReducedMotion();

  // ---- H1 split + entrance reveal ----------------------------------------
  useEffect(() => {
    const h1 = h1Ref.current;
    if (!h1) return;
    const split = splitText(h1, {
      lines: [HERO.h1a, `<em class="gold-text">${HERO.h1b}</em>`],
    });

    if (reduced) {
      gsap.set(split.lines, { yPercent: 0 });
      return () => split.revert();
    }

    let played = false;
    const play = () => {
      if (played) return;
      played = true;
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
        tl.fromTo(
          '[data-hero-eyebrow]',
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.6 },
        )
          .fromTo(split.lines, { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.09 }, '-=0.3')
          .fromTo(
            split.italics,
            { opacity: 0.3 },
            { opacity: 1, duration: 0.5 },
            '-=0.5',
          )
          .fromTo(subRef.current, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6 }, '-=0.4')
          .fromTo(ctaRef.current, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6 }, '-=0.45')
          .fromTo(trustRef.current, { opacity: 0 }, { opacity: 1, duration: 0.6 }, '-=0.35')
          .fromTo(windowOuterRef.current, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1 }, '-=0.5')
          .fromTo(cueRef.current, { opacity: 0 }, { opacity: 1, duration: 0.5 }, '-=0.3');
      }, sectionRef);
      return ctx;
    };

    let ctx: gsap.Context | undefined;
    // Wait for the preloader to finish (it dispatches spindle:ready), with a
    // 2.1s failsafe so the hero never stays hidden.
    const seen = (() => {
      try {
        return sessionStorage.getItem('spindle-seen') === '1';
      } catch {
        return false;
      }
    })();
    if (seen) {
      ctx = play();
    } else {
      const onReady = () => {
        ctx = play();
      };
      window.addEventListener('spindle:ready', onReady, { once: true });
      const failsafe = window.setTimeout(() => {
        ctx = play();
      }, 2100);
      return () => {
        window.removeEventListener('spindle:ready', onReady);
        window.clearTimeout(failsafe);
        ctx?.revert();
        split.revert();
      };
    }
    return () => {
      ctx?.revert();
      split.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  // ---- Scroll scrub through the pin (§7.2) --------------------------------
  useEffect(() => {
    if (reduced) return;
    const { ScrollTrigger } = configureGSAP();
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=40%',
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      // Window: flatten, scale down, fade out by the end of the pin.
      tl.to(windowTiltRef.current, { rotateX: 0, duration: 1, ease: 'none' }, 0)
        .to(windowOuterRef.current, { scale: 0.92, opacity: 0, y: -30, duration: 1, ease: 'none' }, 0)
        // H1 lines drift apart (line 1 -40px, line 2 -80px) and fade.
        .to('[data-line="0"]', { y: -40, opacity: 0, duration: 0.7, ease: 'none' }, 0)
        .to('[data-line="1"]', { y: -80, opacity: 0, duration: 0.7, ease: 'none' }, 0)
        // Sub, CTAs and trust fade, staggered.
        .to([subRef.current, ctaRef.current, trustRef.current], {
          y: -24,
          opacity: 0,
          duration: 0.6,
          ease: 'none',
          stagger: 0.08,
        }, 0.1)
        .to(cueRef.current, { opacity: 0, duration: 0.3 }, 0);
    }, section);

    return () => ctx.revert();
  }, [reduced]);

  // ---- Scroll cue hides after 40px ----------------------------------------
  useScrollFrame((s) => {
    if (cueRef.current) {
      cueRef.current.style.opacity = s.frame.y > 40 ? '0' : '';
    }
  });

  // ---- Mouse tilt (lerp 0.08) ----------------------------------------------
  useEffect(() => {
    if (reduced) return;
    const outer = windowOuterRef.current;
    const tilt = windowTiltRef.current;
    if (!outer || !tilt) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    // Resting pose.
    gsap.set(tilt, { rotateX: 14, transformPerspective: 1800 });
    gsap.set(outer, { scale: 0.96 });

    const rotX = gsap.quickTo(tilt, 'rotationX', { duration: 0.5, ease: 'power3.out' });
    const rotY = gsap.quickTo(tilt, 'rotationY', { duration: 0.5, ease: 'power3.out' });

    const onMove = (e: PointerEvent) => {
      const rect = outer.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      rotY(gsap.utils.clamp(-4, 4, px * 8));
      rotX(14 + gsap.utils.clamp(-3, 3, -py * 6));
    };
    const onLeave = () => {
      rotX(14);
      rotY(0);
    };

    outer.addEventListener('pointermove', onMove);
    outer.addEventListener('pointerleave', onLeave);
    return () => {
      outer.removeEventListener('pointermove', onMove);
      outer.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced]);

  // ---- The 10s looping scene (§7.2) ----------------------------------------
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const rows: RowState[] = [
      { glyph: '▲', codename: 'Atlas', descriptor: 'Checkout rebuild', agents: ['coder', 'reviewer', 'browser'], bar: 0.62 },
      { glyph: '●', codename: 'Beacon', descriptor: 'Q3 launch deck', agents: ['scribe', 'researcher', 'analyst'], bar: 0.31 },
      { glyph: '■', codename: 'Cinder', descriptor: 'Competitor teardown', agents: ['researcher', 'researcher', 'analyst', 'scribe'], bar: 0 },
    ];

    // Position rows: start order Atlas(0), Beacon(1); Cinder hidden below.
    const setRow = (i: number, slot: number, opts?: { x?: number; opacity?: number }) => {
      const el = rowsRef.current[i];
      if (!el) return;
      gsap.set(el, { y: slot * ROW_H, x: opts?.x ?? 0, opacity: opts?.opacity ?? 1 });
    };

    if (reduced) {
      // Static final frame: Beacon top, Atlas paused, Cinder visible.
      setRow(0, 1, { opacity: 0.45 });
      setRow(1, 0);
      setRow(2, 2);
      if (userTextRef.current) userTextRef.current.textContent = HERO.scene.userMessage;
      if (orchTextRef.current) orchTextRef.current.textContent = HERO.scene.orchestratorReply;
      gsap.set([userBubbleRef.current, orchBubbleRef.current], { opacity: 1 });
      dotsRef.current.forEach((d) => d && gsap.set(d, { scale: 1 }));
      barsRef.current.forEach((b, i) => b && gsap.set(b, { width: `${rows[i]!.bar * 100}%` }));
      return;
    }

    setRow(0, 0);
    setRow(1, 1);
    setRow(2, 2, { x: 32, opacity: 0 });
    gsap.set([userBubbleRef.current, orchBubbleRef.current], { opacity: 0 });
    dotsRef.current.forEach((d) => d && gsap.set(d, { scale: 0 }));

    // Branch thread geometry (window coords, viewBox 1040×620):
    // from the chat pane (x≈300,y≈430) out to each row (x≈700) and merging back.
    const branchPaths = branchSvgRef.current?.querySelectorAll<SVGPathElement>('[data-branch]') ?? [];
    branchPaths.forEach((p) => {
      const len = p.getTotalLength();
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });

    let tl: gsap.core.Timeline;
    const build = () => {
      const userLen = HERO.scene.userMessage.length;
      const orchLen = HERO.scene.orchestratorReply.length;
      const userProxy = { chars: 0 };
      const orchProxy = { chars: 0 };

      tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 0,
        defaults: { ease: 'power3.out' },
        onRepeat: () => {
          // Reset everything for a clean loop.
          setRow(0, 0);
          setRow(1, 1);
          setRow(2, 2, { x: 32, opacity: 0 });
          gsap.set(rowsRef.current[0], { opacity: 1 });
          dotsRef.current.forEach((d) => d && gsap.set(d, { scale: 0 }));
          branchPaths.forEach((p) => {
            const len = p.getTotalLength();
            gsap.set(p, { strokeDashoffset: len });
          });
        },
      });

      // 0–2s: user message types itself.
      tl.to(userBubbleRef.current, { opacity: 1, y: 0, duration: 0.3 }, 0)
        .fromTo(userProxy, { chars: 0 }, {
          chars: userLen,
          duration: 1.8,
          ease: 'none',
          onUpdate: () => {
            if (userTextRef.current) userTextRef.current.textContent = HERO.scene.userMessage.slice(0, Math.round(userProxy.chars));
          },
        }, 0.1)
        // 2–3.4s: orchestrator replies.
        .to(orchBubbleRef.current, { opacity: 1, y: 0, duration: 0.3 }, 2)
        .fromTo(orchProxy, { chars: 0 }, {
          chars: orchLen,
          duration: 1.3,
          ease: 'none',
          onUpdate: () => {
            if (orchTextRef.current) orchTextRef.current.textContent = HERO.scene.orchestratorReply.slice(0, Math.round(orchProxy.chars));
          },
        }, 2.1)
        // 3.4–4.2s: rows reorder — Beacon to top, Atlas dims + Paused.
        .to(rowsRef.current[1], { y: 0, duration: 0.7, ease: 'back.out(1.2)' }, 3.4)
        .to(rowsRef.current[0], { y: ROW_H, opacity: 0.45, duration: 0.7, ease: 'power3.inOut' }, 3.4)
        // Cinder slides in as its agent dots fill one by one.
        .to(rowsRef.current[2], { x: 0, opacity: 1, duration: 0.6 }, 3.6)
        .to(dotsRef.current.slice(8, 12), { scale: 1, duration: 0.3, stagger: 0.12, ease: 'back.out(2)' }, 3.9)
        // 3.8–5s: gold routing threads split to the rows and merge back.
        .to(branchPaths, { strokeDashoffset: 0, duration: 1.2, stagger: 0.1, ease: 'power2.inOut' }, 3.8)
        // 5–7s: hold — bars advance at different rates.
        .to(barsRef.current[1], { width: '58%', duration: 2, ease: 'none' }, 5)
        .to(barsRef.current[2], { width: '22%', duration: 2, ease: 'none' }, 5)
        // 7–8s: fade the scene.
        .to([userBubbleRef.current, orchBubbleRef.current], { opacity: 0, y: -8, duration: 0.5 }, 7.4)
        .to(branchPaths, { strokeDashoffset: (i: number, t: SVGPathElement) => t.getTotalLength(), duration: 0.5, stagger: 0.05 }, 7.4)
        // 8–10s: hold empty before the loop restarts.
        .to({}, { duration: 1.6 }, 8);
      return tl;
    };

    const timeline = build();

    // Play only while in view and the tab is visible.
    let inView = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !document.hidden) timeline.play();
        else timeline.pause();
      },
      { threshold: 0.2 },
    );
    io.observe(scene);
    const onVisibility = () => {
      if (document.hidden) timeline.pause();
      else if (inView) timeline.play();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      timeline.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  const projectRows = PROJECTS;

  return (
    <section
      id="hero"
      ref={sectionRef}
      aria-labelledby="hero-title"
      className="relative flex min-h-[780px] flex-col items-center overflow-visible"
      style={{ minHeight: 'max(100svh, 780px)' }}
    >
      <div ref={textRef} className="container relative z-10 flex flex-col items-center pt-40 text-center">
        {/* Eyebrow */}
        <p data-hero-eyebrow className="eyebrow" style={{ marginBottom: 28 }}>
          <span
            aria-hidden="true"
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              background: 'var(--filament-500)',
              boxShadow: '0 0 10px rgba(255,180,84,0.8)',
              animation: 'dot-pulse 2s ease-in-out infinite',
            }}
          />
          {HERO.eyebrow}
        </p>

        {/* H1 */}
        <h1 id="hero-title" ref={h1Ref} className="h-display-xl text-[var(--text-1)]" style={{ marginBottom: 28 }} />

        {/* Sub */}
        <p ref={subRef} className="lead mx-auto max-w-[640px]" style={{ marginBottom: 36 }}>
          {HERO.sub}
        </p>

        {/* CTAs */}
        <div ref={ctaRef} className="flex flex-col items-center gap-4 sm:flex-row">
          <Button variant="primary" size="lg" magnetic analyticsId="hero-cta" onClick={() => {
            const el = document.getElementById('access');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}>
            {HERO.ctaPrimary}
            <span aria-hidden="true">→</span>
          </Button>
          <Button variant="ghost" size="lg" onClick={onOpenVideo} data-cursor-label="Play">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
              <path d="M3 2l9 5-9 5V2z" />
            </svg>
            {HERO.ctaSecondary}
          </Button>
        </div>

        {/* Trust line */}
        <p ref={trustRef} className="mono-label mt-8" style={{ marginTop: 32 }}>
          {HERO.trust}
        </p>
      </div>

      {/* App window */}
      <div className="relative z-10 mt-[clamp(24px,6vh,72px)] w-full" style={{ perspective: 1800 }}>
        <div ref={windowOuterRef} className="mx-auto w-full max-w-[1040px] px-[var(--page-margin)]">
          <div ref={windowTiltRef} style={{ transformStyle: 'preserve-3d' }}>
            <Window title={HERO.windowTitle}>
              <div ref={sceneRef} className="relative grid md:grid-cols-[62%_38%]">
                {/* Chat pane */}
                <div className="flex min-h-[380px] flex-col gap-4 p-6 md:min-h-[520px]">
                  <div
                    ref={userBubbleRef}
                    className="ml-auto max-w-[85%] rounded-[14px] rounded-br-[4px] px-4 py-3 text-[14px] leading-relaxed"
                    style={{ background: 'var(--ink-800)', color: 'var(--text-1)', opacity: 0 }}
                  >
                    <span ref={userTextRef} />
                    <span className="caret" aria-hidden="true" />
                  </div>
                  <div
                    ref={orchBubbleRef}
                    className="mr-auto max-w-[85%] rounded-[14px] rounded-bl-[4px] px-4 py-3 text-[14px] leading-relaxed"
                    style={{
                      background: 'color-mix(in srgb, var(--filament-500) 10%, var(--ink-850))',
                      border: '1px solid color-mix(in srgb, var(--filament-500) 30%, transparent)',
                      color: 'var(--text-1)',
                      opacity: 0,
                    }}
                  >
                    <span className="mr-2 inline-block h-2 w-2 rounded-full align-middle" style={{ background: 'var(--filament-500)', boxShadow: '0 0 0 3px color-mix(in srgb, var(--filament-500) 20%, transparent)' }} aria-hidden="true" />
                    <span ref={orchTextRef} />
                  </div>
                  {/* Composer */}
                  <div className="mt-auto flex items-center gap-3 rounded-pill px-4 py-3" style={{ background: 'var(--ink-850)', border: '1px solid var(--line)' }}>
                    <span className="text-[13px] text-[var(--text-3)]">{HERO.composerPlaceholder}</span>
                    <span className="ml-auto grid h-7 w-7 place-items-center rounded-pill" style={{ background: 'var(--filament-500)', color: 'var(--ink-950)' }} aria-hidden="true">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M6 10V2M2.5 5.5L6 2l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </span>
                  </div>
                </div>

                {/* Projects pane */}
                <div className="hidden border-l p-5 md:block" style={{ borderColor: 'var(--line)' }}>
                  <p className="mono-label mb-4">{HERO.projectsTitle}</p>
                  <div className="relative" style={{ height: ROW_H * 3 }}>
                    {projectRows.map((p, i) => (
                      <div
                        key={p.codename}
                        ref={(el) => {
                          rowsRef.current[i] = el;
                        }}
                        data-project={p.codename}
                        className="absolute inset-x-0 rounded-[10px] px-3 py-2.5"
                        style={{ top: 0, height: ROW_H - 8, background: 'var(--lane-bg)', border: '1px solid var(--lane-border)' }}
                      >
                        <div className="flex items-center gap-2">
                          <span aria-hidden="true" className="text-[13px] text-[var(--text-1)]">{p.glyph}</span>
                          <span className="font-mono text-[12px] font-medium text-[var(--text-1)]">{p.codename}</span>
                          <span
                            className="ml-auto font-mono text-[10px] uppercase tracking-wider"
                            style={{ color: i === 0 ? 'var(--warn)' : 'var(--text-3)' }}
                            data-row-status={i}
                          >
                            {i === 0 ? 'Running' : 'Running'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[var(--text-3)]">{p.descriptor}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="h-[3px] flex-1 overflow-hidden rounded-full" style={{ background: 'var(--line)' }}>
                            <span
                              ref={(el) => {
                                barsRef.current[i] = el;
                              }}
                              className="block h-full rounded-full"
                              style={{ width: `${ROW_BARS[i] * 100}%`, background: i === 0 ? 'var(--warn)' : 'var(--filament-500)' }}
                            />
                          </span>
                          <span className="flex gap-1">
                            {p.agents.map((a, j) => (
                              <span
                                key={`${p.codename}-${j}`}
                                ref={(el) => {
                                  if (i === 2) dotsRef.current[(i * 4 + j) % 12] = el;
                                }}
                                data-agent={a}
                                className="h-2 w-2 rounded-full"
                                style={{ background: AGENT_MAP[a as keyof typeof AGENT_MAP]?.hue }}
                              />
                            ))}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mobile: project chips strip */}
                <div className="flex flex-wrap gap-2 border-t p-4 md:hidden" style={{ borderColor: 'var(--line)' }}>
                  {projectRows.map((p) => (
                    <span key={p.codename} className="chip" data-project={p.codename}>
                      <span aria-hidden="true">{p.glyph}</span>
                      {p.codename}
                    </span>
                  ))}
                </div>

                {/* Routing threads overlay: spans the whole window grid */}
                <svg
                  ref={branchSvgRef}
                  className="pointer-events-none absolute inset-0 hidden md:block"
                  viewBox="0 0 1040 620"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  style={{ overflow: 'visible' }}
                >
                  <path data-branch d="M320 470 C 500 470, 540 90, 690 90" fill="none" stroke="var(--filament-500)" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
                  <path data-branch d="M320 470 C 520 470, 560 190, 690 190" fill="none" stroke="var(--filament-500)" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
                  <path data-branch d="M320 470 C 540 470, 580 290, 690 290" fill="none" stroke="var(--filament-500)" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
                </svg>
              </div>
            </Window>
          </div>
        </div>
      </div>

      {/* Scroll cue */}
      <div ref={cueRef} className="pointer-events-none absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2">
        <span className="mono-label">{HERO.scrollCue}</span>
        <span className="scroll-cue-thread" aria-hidden="true" />
      </div>
    </section>
  );
}
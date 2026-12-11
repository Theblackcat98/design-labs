'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap, configureGSAP } from '@/lib/motion/gsap-setup';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useMedia } from '@/hooks/useMedia';
import { lenisApi } from '@/hooks/useLenis';
import { HOW } from '@/lib/copy';
import { PROJECTS } from '@/lib/projects';
import { AGENT_MAP } from '@/lib/agents';
import { AgentIcon } from '@/components/ui/AgentIcon';

/* Stage geometry (viewBox 960×720, §7.4) */
const VB_W = 960;
const VB_H = 720;
const YOU = { x: 480, y: 44 };
const ORCH = { x: 480, y: 190, r: 40 };
const LANES = PROJECTS.map((p) => ({ ...p, x: p.lane.x }));
const LANE_Y = 290;
const LANE_W = 280;
const LANE_H = 300;
const HEADER_X = [180, 480, 780];

const MAIN_LINE = `M ${YOU.x} ${YOU.y + 22} L ${YOU.x} ${ORCH.y - ORCH.r}`;
const FORK_PATHS = HEADER_X.map(
  (x) => `M ${ORCH.x} ${ORCH.y + ORCH.r} C ${ORCH.x} ${ORCH.y + 90}, ${x} ${LANE_Y - 60}, ${x} ${LANE_Y}`,
);
const INTERRUPT_PATH = `M ${YOU.x - 110} ${YOU.y} C ${YOU.x - 260} ${YOU.y - 10}, ${YOU.x - 260} ${ORCH.y}, ${ORCH.x - ORCH.r - 6} ${ORCH.y}`;

function subThreadPath(laneX: number, slot: { x: number; y: number }): string {
  const hx = laneX + LANE_W / 2;
  const ax = laneX + slot.x;
  const ay = LANE_Y + slot.y;
  return `M ${hx} ${LANE_Y + 40} C ${hx} ${LANE_Y + 70}, ${ax} ${ay - 40}, ${ax} ${ay - 24}`;
}

/**
 * How It Works (§7.4) — the centerpiece. Pinned +500vh on desktop; the stage
 * is sticky on mobile. One scrubbed timeline owns six steps; the step list
 * tracks timeline progress and clicking a step scrolls to its range.
 */
export function Architecture() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const stRef = useRef<gsap.core.Timeline | null>(null);
  const stepRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const reduced = useReducedMotion();
  const isDesktop = useMedia('(min-width: 768px)');

  // Stage element refs
  const bubbleRef = useRef<SVGGElement>(null);
  const mainLineRef = useRef<SVGPathElement>(null);
  const orchRef = useRef<SVGGElement>(null);
  const checklistRef = useRef<SVGGElement>(null);
  const checkRefs = useRef<Array<SVGPathElement | null>>([]);
  const forkRefs = useRef<Array<SVGPathElement | null>>([]);
  const laneRefs = useRef<Array<SVGGElement | null>>([]);
  const nodeRefs = useRef<Array<SVGGElement | null>>([]);
  const subRefs = useRef<Array<SVGPathElement | null>>([]);
  const ringRefs = useRef<Array<SVGCircleElement | null>>([]);
  const meterFillRef = useRef<SVGRectElement>(null);
  const meterLabelRef = useRef<SVGTextElement>(null);
  const badgeRefs = useRef<Array<SVGGElement | null>>([]);
  const terminalRef = useRef<SVGGElement>(null);
  const interruptRef = useRef<SVGPathElement>(null);
  const weaveRefs = useRef<Array<SVGPathElement | null>>([]);
  const resultRef = useRef<SVGGElement>(null);
  const resultRowRefs = useRef<Array<SVGGElement | null>>([]);
  const pulsesRef = useRef<SVGGElement>(null);
  const shimmerRefs = useRef<Array<SVGTextElement | null>>([]);
  const badgeTextRefs = useRef<Array<SVGTextElement | null>>([]);
  const laneStatusRefs = useRef<Array<SVGTextElement | null>>([]);

  // ---- Desktop pinned timeline --------------------------------------------
  useEffect(() => {
    if (!isDesktop || reduced) return;
    const section = sectionRef.current;
    if (!section) return;
    const { ScrollTrigger } = configureGSAP();

    const ctx = gsap.context(() => {
      // Prepare dash states.
      const prep = (el: SVGPathElement | SVGRectElement | null) => {
        if (!el) return;
        const len = (el as SVGGeometryElement).getTotalLength?.() ?? 0;
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
      };
      prep(mainLineRef.current);
      forkRefs.current.forEach(prep);
      subRefs.current.forEach(prep);
      // Weave overlays mirror the sub-thread geometry (set at step 6).
      weaveRefs.current.forEach((w, i) => {
        const src = subRefs.current[i];
        if (w && src) w.setAttribute('d', src.getAttribute('d') ?? '');
      });
      weaveRefs.current.forEach(prep);
      prep(interruptRef.current);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=500%',
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const step = Math.min(5, Math.floor(self.progress * 6));
            setActiveStep((prev) => (prev === step ? prev : step));
            // Reversible text swaps (scrub-safe): reprioritize + pause.
            const t = self.progress * 6;
            const swapped = t > 4.65;
            const paused = t > 4.7;
            badgeTextRefs.current.forEach((el, i) => {
              if (!el) return;
              const order = swapped ? [2, 1, 3] : [1, 2, 3];
              el.textContent = `#${order[i]}`;
            });
            laneStatusRefs.current.forEach((el, i) => {
              if (!el) return;
              if (i === 0 && paused) {
                el.textContent = 'PAUSED';
                el.setAttribute('fill', 'var(--warn)');
              } else {
                el.textContent = 'RUNNING';
                el.setAttribute('fill', 'var(--ok)');
              }
            });
          },
        },
      });
      stRef.current = tl;

      // --- Step 1: You speak once ------------------------------------------
      tl.fromTo(bubbleRef.current, { y: -36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'back.out(1.4)' }, 0)
        .to(mainLineRef.current, { strokeDashoffset: 0, duration: 0.35, ease: 'power2.inOut' }, 0.2)
        .fromTo(orchRef.current, { scale: 0.9, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'power2.out', transformOrigin: '50% 50%' }, 0.4);

      // --- Step 2: The Orchestrator routes ---------------------------------
      tl.fromTo(checklistRef.current, { opacity: 0, scale: 0.92, y: 10 }, { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: 'power3.out', transformOrigin: '0% 0%' }, 1.0)
        .to(checkRefs.current.slice(0, 3), { strokeDashoffset: 0, duration: 0.2, stagger: 0.12, ease: 'power2.out' }, 1.3)
        .to(forkRefs.current[0], { strokeDashoffset: 0, duration: 0.3, ease: 'power2.inOut' }, 1.4)
        .to(forkRefs.current.slice(1), { strokeDashoffset: 0, duration: 0.3, stagger: 0.08, ease: 'power2.inOut' }, 1.5)
        .to(laneRefs.current[0], { opacity: 1, duration: 0.25 }, 1.7)
        .to(laneRefs.current.slice(1), { opacity: 0.35, duration: 0.25 }, 1.7)
        .to(shimmerRefs.current, { opacity: 1, duration: 0.2 }, 1.8);

      // --- Step 3: Projects take shape -------------------------------------
      tl.to(shimmerRefs.current, { opacity: 0, duration: 0.2 }, 2.0)
        .to(laneRefs.current.slice(1), { opacity: 1, duration: 0.3, stagger: 0.08 }, 2.0)
        .fromTo(nodeRefs.current, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, stagger: 0.05, ease: 'back.out(2)', transformOrigin: '50% 50%' }, 2.2)
        .to(subRefs.current, { strokeDashoffset: 0, duration: 0.4, stagger: 0.04, ease: 'power2.inOut' }, 2.5);

      // --- Step 4: Work fans out -------------------------------------------
      tl.to(ringRefs.current, {
        strokeDashoffset: (i: number) => {
          const el = ringRefs.current[i];
          const c = el ? 2 * Math.PI * Number(el.getAttribute('r')) : 176;
          return c * (1 - (0.4 + ((i * 37) % 55) / 100));
        },
        duration: 0.8,
        stagger: 0.03,
        ease: 'none',
      }, 3.0)
        .to(meterFillRef.current, { attr: { width: 540 }, duration: 0.7, ease: 'power2.inOut' }, 3.1)
        .to({}, {
          duration: 0.7,
          ease: 'none',
          onUpdate: function () {
            const p = this.progress();
            const n = Math.round(p * 9);
            if (meterLabelRef.current) meterLabelRef.current.textContent = `CONCURRENCY ${n}/10`;
          },
        }, 3.1)
        .fromTo(badgeRefs.current, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.25, stagger: 0.08 }, 3.5);

      // --- Step 5: You peek, steer, reprioritize ---------------------------
      tl.fromTo(terminalRef.current, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'power3.out', transformOrigin: '50% 100%' }, 4.0)
        .to(terminalRef.current, { opacity: 0, scale: 0.94, duration: 0.25 }, 4.75)
        .to(interruptRef.current, { strokeDashoffset: 0, duration: 0.4, ease: 'power2.inOut' }, 4.3)
        // Badges reprioritize: Beacon (#2) takes the top slot, Atlas drops.
        .to(badgeRefs.current[1], { y: -18, duration: 0.3, ease: 'back.out(1.6)' }, 4.6)
        .to(badgeRefs.current[0], { y: 18, opacity: 0.4, duration: 0.3 }, 4.6)
        .to(laneRefs.current[0], { opacity: 0.45, duration: 0.3 }, 4.7)
        .to(interruptRef.current, { opacity: 0, duration: 0.3 }, 4.9);

      // --- Step 6: One clean answer returns --------------------------------
      tl.to(weaveRefs.current, { strokeDashoffset: 0, duration: 0.5, stagger: 0.05, ease: 'power2.inOut' }, 5.0)
        .fromTo(resultRef.current, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' }, 5.4)
        .fromTo(resultRowRefs.current, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.25, stagger: 0.1 }, 5.6);
    }, section);

    return () => {
      ctx.revert();
      stRef.current = null;
    };
  }, [isDesktop, reduced]);

  // ---- Reduced motion / mobile: static end state --------------------------
  useEffect(() => {
    if (!reduced) return;
    const show = (el: SVGElement | null, opacity = 1) => el && gsap.set(el, { opacity });
    show(bubbleRef.current);
    show(orchRef.current);
    show(checklistRef.current);
    laneRefs.current.forEach((l) => show(l));
    nodeRefs.current.forEach((n) => show(n));
    show(resultRef.current);
    resultRowRefs.current.forEach((r) => show(r));
    [mainLineRef.current, interruptRef.current, ...forkRefs.current, ...subRefs.current, ...weaveRefs.current].forEach((p) => {
      if (p) gsap.set(p, { strokeDashoffset: 0 });
    });
    checkRefs.current.forEach((c) => c && gsap.set(c, { strokeDashoffset: 0 }));
    if (meterLabelRef.current) meterLabelRef.current.textContent = 'CONCURRENCY 9/10';
    if (meterFillRef.current) meterFillRef.current.setAttribute('width', '540');
  }, [reduced]);

  // ---- Pulses: data packets travel the threads (step 4+, in view) ---------
  useEffect(() => {
    if (reduced) return;
    const pulsesG = pulsesRef.current;
    if (!pulsesG) return;

    interface Pulse {
      path: SVGPathElement;
      el: SVGCircleElement;
      offset: number;
      speed: number;
      len: number;
    }
    const pulses: Pulse[] = [];
    const make = (path: SVGPathElement | null, color: string, speed: number, offset: number) => {
      if (!path) return;
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      el.setAttribute('r', '3');
      el.setAttribute('fill', color);
      pulsesG.appendChild(el);
      pulses.push({ path, el, offset, speed, len: path.getTotalLength() });
    };

    // Gold pulses along the fork; hue pulses along the sub-threads.
    forkRefs.current.forEach((p, i) => make(p, 'var(--filament-500)', 0.12 + i * 0.02, i * 0.3));
    let nodeIdx = 0;
    PROJECTS.forEach((proj) => {
      proj.agents.forEach((agent, j) => {
        make(
          subRefs.current[nodeIdx] ?? null,
          AGENT_MAP[agent]?.hue ?? 'var(--filament-500)',
          0.2 + ((j * 13) % 10) / 60,
          (j * 0.21) % 1,
        );
        nodeIdx++;
      });
    });

    let raf = 0;
    let running = false;
    const tick = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(tick);
      // Gate on the pinned timeline: pulses only exist from step 4 on.
      const progress = stRef.current?.progress() ?? 0;
      pulsesG.style.opacity = progress >= 0.5 ? '1' : '0';
      if (progress < 0.5) return;
      const t = now / 1000;
      for (const p of pulses) {
        const prog = (t * p.speed + p.offset) % 1;
        const pt = p.path.getPointAtLength(prog * p.len);
        p.el.setAttribute('cx', String(pt.x));
        p.el.setAttribute('cy', String(pt.y));
      }
    };

    let inView = false;
    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        if (inView && !running) {
          running = true;
          raf = requestAnimationFrame(tick);
        } else if (!inView && running) {
          running = false;
          cancelAnimationFrame(raf);
        }
      },
      { threshold: 0.1 },
    );
    io.observe(pulsesG.ownerSVGElement ?? pulsesG);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      pulses.forEach((p) => p.el.remove());
    };
  }, [reduced]);

  // ---- Mobile: steps scroll beneath the sticky stage ----------------------
  useEffect(() => {
    if (isDesktop) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.stepIndex);
            if (!Number.isNaN(idx)) setActiveStep(idx);
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px' },
    );
    stepRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [isDesktop]);

  // ---- Step list click -> scroll to that range ----------------------------
  const goToStep = (i: number) => {
    const st = stRef.current;
    if (st && st.scrollTrigger) {
      const y = st.scrollTrigger.start + ((i + 0.15) / 6) * (st.scrollTrigger.end - st.scrollTrigger.start);
      lenisApi.scrollTo(y, { duration: 1.2 });
    }
  };

  return (
    <section id="how" ref={sectionRef} aria-labelledby="how-title" className="relative">
      {/* Header scrolls away above the pin */}
      <div className="container pt-[var(--section-y)]">
        <div className="grid-12">
          <div className="col-span-4 md:col-span-7 lg:col-span-8">
            <div className="hairline-row mb-8">
              <span className="mono-label">
                {HOW.index} / {HOW.label}
              </span>
              <span className="hairline-rule is-drawn" aria-hidden="true" />
            </div>
            <h2 id="how-title" className="h-display-lg text-[var(--text-1)]">
              {HOW.h2a}
              <br />
              <em className="gold-text">{HOW.h2b}</em>
            </h2>
          </div>
        </div>
      </div>

      {/* Pinned / sticky stage + steps */}
      <div className="container" style={{ paddingTop: 'var(--stack-block)' }}>
        <div className={isDesktop ? 'grid-12' : 'grid-12'}>
          {/* Step list (below the stage on mobile; sticky sidebar on desktop) */}
          <div className="order-2 col-span-4 md:order-1 md:col-span-3 md:sticky md:top-[20vh] md:self-start lg:col-span-4">
            <ol className="flex flex-col gap-1">
              {HOW.steps.map((step, i) => (
                <li key={step.n}>
                  <button
                    ref={(el) => {
                      stepRefs.current[i] = el;
                    }}
                    data-step-index={i}
                    onClick={() => goToStep(i)}
                    data-active={activeStep === i}
                    className="group flex w-full gap-4 rounded-[10px] px-4 py-3 text-left transition-all duration-[var(--dur-fast)]"
                    style={{
                      opacity: activeStep === i ? 1 : 0.35,
                      borderLeft: activeStep === i ? '2px solid var(--filament-500)' : '2px solid transparent',
                    }}
                    aria-current={activeStep === i ? 'step' : undefined}
                  >
                    <span className="mono-label pt-0.5" style={{ color: activeStep === i ? 'var(--filament-500)' : undefined }}>
                      {step.n}
                    </span>
                    <span>
                      <span className="h4 block text-[var(--text-1)]">{step.title}</span>
                      <span className="mt-1 block text-[13px] leading-relaxed text-[var(--text-2)]">{step.body}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {/* Stage (sticky scene on mobile; pinned diagram on desktop) */}
          <div
            ref={stageWrapRef}
            className="order-1 col-span-4 md:order-2 md:col-span-5 lg:col-span-8 max-md:sticky max-md:top-[64px] max-md:z-sticky max-md:h-[46svh] max-md:bg-[var(--ink-950)]"
          >
            <svg
              viewBox={`0 0 ${VB_W} ${VB_H}`}
              className="h-full w-full"
              style={{ maxHeight: isDesktop ? '78svh' : undefined }}
              role="img"
              aria-label="Diagram: one main thread feeds an orchestrator that runs three projects, each with its own agents"
            >
              {/* You node */}
              <g>
                <rect x={YOU.x - 110} y={YOU.y - 22} width={220} height={44} rx={22} fill="var(--ink-850)" stroke="var(--line-strong)" />
                <text x={YOU.x} y={YOU.y + 4} textAnchor="middle" className="font-mono" fontSize="11" letterSpacing="0.08em" fill="var(--text-2)">
                  {HOW.youNode.toUpperCase()}
                </text>
                <g ref={bubbleRef} opacity={0}>
                  <rect x={YOU.x - 96} y={YOU.y - 14} width={192} height={28} rx={14} fill="var(--ink-800)" />
                  <text x={YOU.x} y={YOU.y + 4} textAnchor="middle" fontSize="10" fill="var(--text-1)">
                    launch deck first, pause checkout…
                  </text>
                </g>
              </g>

              {/* Main thread line */}
              <path ref={mainLineRef} d={MAIN_LINE} fill="none" stroke="var(--filament-500)" strokeWidth="2" strokeLinecap="round" />

              {/* Orchestrator */}
              <g ref={orchRef} opacity={0.4}>
                <circle cx={ORCH.x} cy={ORCH.y} r={ORCH.r + 14} fill="none" stroke="var(--filament-500)" strokeWidth="1" strokeDasharray="4 8" opacity="0.5" className="orch-ring" />
                <circle cx={ORCH.x} cy={ORCH.y} r={ORCH.r} fill="color-mix(in srgb, var(--filament-500) 14%, transparent)" stroke="var(--filament-500)" strokeWidth="1.5" />
                <text x={ORCH.x} y={ORCH.y + 4} textAnchor="middle" fontSize="9" letterSpacing="0.12em" fill="var(--filament-300)" className="font-mono">
                  ORCH
                </text>
                <text x={ORCH.x} y={ORCH.y + ORCH.r + 30} textAnchor="middle" fontSize="9" letterSpacing="0.14em" fill="var(--text-3)" className="font-mono">
                  {HOW.orchestratorLabel.toUpperCase()}
                </text>
              </g>

              {/* Task checklist */}
              <g ref={checklistRef} opacity={0}>
                <rect x={640} y={140} width={220} height={120} rx={12} fill="var(--ink-850)" stroke="var(--line)" />
                <text x={656} y={162} fontSize="9" letterSpacing="0.1em" fill="var(--text-3)" className="font-mono">
                  PLAN
                </text>
                {['Route message', 'Scope crew', 'Set priority'].map((item, i) => (
                  <g key={item}>
                    <circle cx={660} cy={182 + i * 24} r={6} fill="none" stroke="var(--line-strong)" />
                    <path
                      ref={(el) => {
                        checkRefs.current[i] = el;
                      }}
                      d={`M ${657} ${182 + i * 24} l 2.4 2.6 l 4.6 -5.4`}
                      fill="none"
                      stroke="var(--ok)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <text x={674} y={186 + i * 24} fontSize="10" fill="var(--text-2)">
                      {item}
                    </text>
                  </g>
                ))}
              </g>

              {/* Router fork */}
              {FORK_PATHS.map((d, i) => (
                <path
                  key={i}
                  ref={(el) => {
                    forkRefs.current[i] = el;
                  }}
                  d={d}
                  fill="none"
                  stroke="var(--filament-500)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity={i === 0 ? 0.9 : 0.4}
                />
              ))}

              {/* Routing shimmer labels */}
              {[1, 2].map((i) => (
                <text
                  key={i}
                  ref={(el) => {
                    shimmerRefs.current[i - 1] = el;
                  }}
                  x={HEADER_X[i]}
                  y={LANE_Y - 12}
                  textAnchor="middle"
                  fontSize="9"
                  letterSpacing="0.1em"
                  fill="var(--text-3)"
                  opacity="0"
                  className="font-mono shimmer-text"
                >
                  {HOW.routingShimmer.toUpperCase()}
                </text>
              ))}

              {/* Project lanes */}
              {LANES.map((proj, li) => (
                <g
                  key={proj.codename}
                  ref={(el) => {
                    laneRefs.current[li] = el;
                  }}
                  opacity={0}
                >
                  <rect x={proj.lane.x} y={LANE_Y} width={LANE_W} height={LANE_H} rx={20} fill="var(--lane-bg)" stroke="var(--lane-border)" />
                  {/* header */}
                  <text x={proj.lane.x + 16} y={LANE_Y + 26} fontSize="12" fill="var(--text-1)">
                    {proj.glyph}
                  </text>
                  <text x={proj.lane.x + 34} y={LANE_Y + 26} fontSize="11" letterSpacing="0.06em" fill="var(--text-1)" className="font-mono">
                    {proj.codename.toUpperCase()}
                  </text>
                  <text x={proj.lane.x + 16} y={LANE_Y + 42} fontSize="9" fill="var(--text-3)">
                    {proj.descriptor}
                  </text>
                  {/* status chip */}
                  <g data-lane-status={li}>
                    <rect x={proj.lane.x + LANE_W - 74} y={LANE_Y + 12} width={60} height={18} rx={9} fill="var(--ink-800)" stroke="var(--line)" />
                    <text
                      ref={(el) => {
                        laneStatusRefs.current[li] = el;
                      }}
                      x={proj.lane.x + LANE_W - 44}
                      y={LANE_Y + 24}
                      textAnchor="middle"
                      fontSize="8"
                      letterSpacing="0.08em"
                      fill="var(--ok)"
                      className="font-mono"
                    >
                      RUNNING
                    </text>
                  </g>
                  {/* priority badge */}
                  <g
                    ref={(el) => {
                      badgeRefs.current[li] = el;
                    }}
                    opacity={0}
                  >
                    <rect x={proj.lane.x + LANE_W - 40} y={LANE_Y + 44} width={26} height={16} rx={8} fill="color-mix(in srgb, var(--filament-500) 16%, transparent)" stroke="var(--filament-600)" strokeWidth="0.75" />
                    <text
                      ref={(el) => {
                        badgeTextRefs.current[li] = el;
                      }}
                      x={proj.lane.x + LANE_W - 27}
                      y={LANE_Y + 55}
                      textAnchor="middle"
                      fontSize="8"
                      fill="var(--filament-300)"
                      className="font-mono"
                    >
                      #{li + 1}
                    </text>
                  </g>
                </g>
              ))}

              {/* Sub-threads + agent nodes */}
              {LANES.flatMap((proj, li) =>
                proj.agents.map((agent, j) => {
                  const slot = proj.lane.agentSlots[j]!;
                  const idx = li * 4 + j;
                  const ax = proj.lane.x + slot.x;
                  const ay = LANE_Y + slot.y;
                  const hue = AGENT_MAP[agent]?.hue ?? 'var(--filament-500)';
                  return (
                    <g key={`${proj.codename}-${agent}-${j}`}>
                      <path
                        ref={(el) => {
                          subRefs.current[idx] = el;
                        }}
                        d={subThreadPath(proj.lane.x, slot)}
                        fill="none"
                        stroke={hue}
                        strokeWidth="1"
                        opacity="0.55"
                      />
                      <circle
                        ref={(el) => {
                          ringRefs.current[idx] = el;
                        }}
                        cx={ax}
                        cy={ay}
                        r={28}
                        fill="none"
                        stroke={hue}
                        strokeWidth="1.5"
                        opacity="0.5"
                        strokeDasharray={2 * Math.PI * 28}
                        strokeDashoffset={2 * Math.PI * 28}
                        transform={`rotate(-90 ${ax} ${ay})`}
                      />
                      <g
                        ref={(el) => {
                          nodeRefs.current[idx] = el;
                        }}
                        data-agent={agent}
                        data-agent-chip={agent}
                        opacity={0}
                        style={{ color: hue }}
                      >
                        <circle cx={ax} cy={ay} r={22} fill="var(--ink-850)" stroke={hue} strokeWidth="1.5" />
                        <g transform={`translate(${ax - 10} ${ay - 10})`} style={{ color: hue }}>
                          <AgentIcon agent={agent} />
                        </g>
                        <text x={ax} y={ay + 38} textAnchor="middle" fontSize="8" letterSpacing="0.08em" fill="var(--text-3)" className="font-mono">
                          {AGENT_MAP[agent]?.name.toUpperCase()}
                        </text>
                      </g>
                    </g>
                  );
                }),
              )}

              {/* Gold weave (step 6): colored threads resolve to gold */}
              {Array.from({ length: 10 }, (_, i) => (
                <path
                  key={`weave-${i}`}
                  ref={(el) => {
                    weaveRefs.current[i] = el;
                  }}
                  d=""
                  fill="none"
                  stroke="var(--filament-500)"
                  strokeWidth="1.25"
                  opacity="0.8"
                />
              ))}

              {/* Concurrency meter */}
              <g>
                <rect x={180} y={612} width={600} height={8} rx={4} fill="var(--ink-800)" />
                <rect ref={meterFillRef} x={180} y={612} width={0} height={8} rx={4} fill="var(--filament-500)" />
                <text ref={meterLabelRef} x={180} y={638} fontSize="9" letterSpacing="0.12em" fill="var(--text-3)" className="font-mono">
                  CONCURRENCY 0/10
                </text>
              </g>

              {/* Interrupt arrow (step 5) */}
              <path
                ref={interruptRef}
                d={INTERRUPT_PATH}
                fill="none"
                stroke="var(--filament-300)"
                strokeWidth="1"
                strokeDasharray="3 5"
                opacity="0.8"
              />

              {/* Terminal (step 5) */}
              <g ref={terminalRef} opacity={0}>
                <rect x={300} y={430} width={200} height={96} rx={10} fill="var(--ink-900)" stroke="var(--mint)" strokeWidth="1" opacity="0.95" />
                <text x={312} y={450} fontSize="8" letterSpacing="0.1em" fill="var(--mint)" className="font-mono">
                  RESEARCHER · SUB-THREAD
                </text>
                <text x={312} y={468} fontSize="9" fill="var(--text-3)" className="font-mono">
                  › reading 14 sources…
                </text>
                <text x={312} y={484} fontSize="9" fill="var(--text-3)" className="font-mono">
                  › cross-checking claims
                </text>
                <text x={312} y={500} fontSize="9" fill="var(--text-2)" className="font-mono">
                  › 3 findings ready
                </text>
              </g>

              {/* Result card (step 6) */}
              <g ref={resultRef} opacity={0}>
                <rect x={270} y={640} width={420} height={72} rx={12} fill="var(--ink-850)" stroke="color-mix(in srgb, var(--filament-500) 35%, transparent)" />
                <text x={286} y={660} fontSize="8" letterSpacing="0.12em" fill="var(--filament-300)" className="font-mono">
                  {HOW.resultTitle.toUpperCase()}
                </text>
                {HOW.resultRows.map((row, i) => (
                  <g
                    key={row}
                    ref={(el) => {
                      resultRowRefs.current[i] = el;
                    }}
                    opacity={0}
                  >
                    <text x={286} y={676 + i * 12} fontSize="9" fill="var(--text-2)" className="font-mono">
                      {row}
                    </text>
                  </g>
                ))}
                <path d="M 660 664 l 4 4.5 l 8 -9" fill="none" stroke="var(--ok)" strokeWidth="1.5" strokeLinecap="round" />
                <text x={668} y={694} textAnchor="end" fontSize="8" fill="var(--text-3)" className="font-mono">
                  {HOW.resultStats}
                </text>
              </g>

              {/* Pulses container */}
              <g ref={pulsesRef} opacity={0} />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
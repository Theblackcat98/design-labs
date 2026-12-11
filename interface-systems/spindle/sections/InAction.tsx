'use client';

import { useEffect, useRef } from 'react';
import { gsap, configureGSAP } from '@/lib/motion/gsap-setup';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useMedia } from '@/hooks/useMedia';
import { ACTION } from '@/lib/copy';
import { PROJECTS } from '@/lib/projects';
import { AGENT_MAP, type AgentId } from '@/lib/agents';
import { AgentIcon } from '@/components/ui/AgentIcon';

const LANE_H = 220; // slot height on the mission board

interface MsgDef {
  kind: 'user' | 'orch' | 'card';
  at: number; // timeline position (seconds of a 100-unit timeline)
  typeDur: number;
  text: string;
  card?: { title: string; meta: string };
}

/** The scripted story, in order. Render order must match the effect's refs. */
const MESSAGES: MsgDef[] = [
  { kind: 'user', at: 0, typeDur: 2.2, text: ACTION.script.userMessages[0]! },
  { kind: 'orch', at: 10, typeDur: 1.4, text: ACTION.script.orchestratorReplies[0]! },
  { kind: 'user', at: 18, typeDur: 2.2, text: ACTION.script.userMessages[1]! },
  { kind: 'orch', at: 27, typeDur: 1.2, text: ACTION.script.orchestratorReplies[1]! },
  { kind: 'user', at: 33, typeDur: 2.0, text: ACTION.script.userMessages[2]! },
  { kind: 'orch', at: 39, typeDur: 1.8, text: ACTION.script.orchestratorReplies[2]! },
  { kind: 'orch', at: 46, typeDur: 1.8, text: ACTION.script.conflict },
  { kind: 'user', at: 55, typeDur: 1.4, text: ACTION.script.interruptUser },
  { kind: 'orch', at: 59, typeDur: 1.0, text: ACTION.script.interruptReply },
  { kind: 'card', at: 64, typeDur: 0, text: '', card: ACTION.script.prCard },
  { kind: 'card', at: 74, typeDur: 0, text: '', card: ACTION.script.deckCard },
  { kind: 'card', at: 88, typeDur: 0, text: '', card: { title: 'Digest', meta: ACTION.script.digest } },
];

/** Flat sub-thread card list (status/log/duration refs by index). */
const SUB_CARDS = PROJECTS.flatMap((p) => p.agents.map((a, j) => ({ project: p, agent: a as AgentId, j })));

/**
 * In Action (§7.5) — "Watch three projects run from one chat". Pinned +350vh.
 * Left: the main thread (chat with composer). Right: the mission board.
 * The whole story is one scrubbed timeline: messages type in, lanes slide in
 * and reorder (transform slot swaps — scrub-safe FLIP), logs stream, the clock
 * scrubs 00:00 -> 06:48, result cards land, and the digest closes it out.
 */
export function InAction() {
  const sectionRef = useRef<HTMLElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const laneRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const barRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null]);
  const laneStatusRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null]);
  const subStatusRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const subLogRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const subDurRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const msgRefs = useRef<Array<HTMLDivElement | null>>([]);
  const reduced = useReducedMotion();
  const isMobile = useMedia('(max-width: 767px)');

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const messages = MESSAGES;
    const subCards = SUB_CARDS;

    if (reduced) {
      // Static: everything visible, final lane order, final stats.
      msgRefs.current.forEach((el) => el && gsap.set(el, { opacity: 1, y: 0 }));
      msgRefs.current.forEach((el, i) => {
        const span = el?.querySelector('[data-msg-text]');
        const def = messages[i];
        if (span && def && def.text) span.textContent = def.text;
      });
      laneRefs.current.forEach((el) => el && gsap.set(el, { opacity: 1, x: 0 }));
      barRefs.current.forEach((b) => b && gsap.set(b, { width: '100%' }));
      if (clockRef.current) clockRef.current.textContent = ACTION.clockEnd;
      return;
    }

    const { ScrollTrigger } = configureGSAP();
    const ctx = gsap.context(() => {
      // Initial lane states: Cinder appears first (slot 0), then Beacon (1),
      // then Atlas (2) which swaps to the top. Base slots = DOM order.
      // base: Atlas 0, Beacon 1, Cinder 2.
      gsap.set(laneRefs.current[2], { y: -2 * LANE_H, opacity: 0, x: 48 }); // Cinder starts hidden at slot 0
      gsap.set(laneRefs.current[1], { y: 0, opacity: 0, x: 48 }); // Beacon hidden at slot 1
      gsap.set(laneRefs.current[0], { y: 2 * LANE_H, opacity: 0, x: 48 }); // Atlas hidden below

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=350%',
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const t = self.progress * 100; // timeline is 0..100
            // Clock scrub 00:00 -> 06:48 (408s).
            if (clockRef.current) {
              const secs = Math.round(408 * Math.min(1, t / 92));
              clockRef.current.textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
            }
            // Lane progress bars + statuses.
            const rates = [1, 0.82, 0.66]; // Atlas fastest (priority #1)
            laneRefs.current.forEach((_, i) => {
              const start = 38 + i * 2;
              const end = [64, 74, 88][i]!;
              const p = Math.min(1, Math.max(0, (t - start) / (end - start))) * rates[i];
              const bar = barRefs.current[i];
              if (bar) bar.style.width = `${(p * 100).toFixed(1)}%`;
              const status = laneStatusRefs.current[i];
              if (status) {
                status.textContent =
                  t >= [64, 74, 88][i] ? 'DONE' : t >= start ? 'RUNNING' : 'QUEUED';
                status.style.color = t >= [64, 74, 88][i] ? 'var(--ok)' : t >= start ? 'var(--filament-300)' : 'var(--text-3)';
              }
            });
            // Sub-thread statuses + streaming logs.
            const now = performance.now() / 1000;
            subCards.forEach((card, i) => {
              const st = subStatusRefs.current[i];
              const lg = subLogRefs.current[i];
              const du = subDurRefs.current[i];
              const laneIdx = PROJECTS.findIndex((p) => p.codename === card.project.codename);
              const done = t >= [64, 74, 88][laneIdx]!;
              const started = t >= 38 + laneIdx * 2;
              if (st) {
                if (done) st.textContent = 'Done';
                else if (!started) st.textContent = 'Queued';
                else {
                  const cycle = [ACTION.laneStatuses.searching, ACTION.laneStatuses.reading, ACTION.laneStatuses.modeling, ACTION.laneStatuses.drafting, ACTION.laneStatuses.testing];
                  st.textContent = cycle[(Math.floor(now * 0.5) + i) % cycle.length]!;
                }
              }
              if (lg) {
                lg.textContent = done ? 'output verified' : started ? ACTION.laneLogs[(Math.floor(now * 0.8) + i * 3) % ACTION.laneLogs.length]! : '—';
              }
              if (du) du.textContent = done ? ['2m 14s', '4m 02s', '6m 48s'][laneIdx]! : '–:––';
            });
            // Keep the chat pinned to the newest message.
            if (chatScrollRef.current) {
              chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
            }
          },
        },
      });

      // --- Messages ---------------------------------------------------------
      messages.forEach((msg, i) => {
        const el = msgRefs.current[i];
        if (!el) return;
        gsap.set(el, { opacity: 0, y: 14 });
        const span = el.querySelector('[data-msg-text]');
        if (msg.kind === 'card' || !span) {
          tl.to(el, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, msg.at);
          return;
        }
        const proxy = { chars: 0 };
        const len = msg.text.length;
        tl.to(el, { opacity: 1, y: 0, duration: 0.3 }, msg.at)
          .fromTo(proxy, { chars: 0 }, {
            chars: len,
            duration: msg.typeDur,
            ease: 'none',
            onUpdate: () => {
              span.textContent = msg.text.slice(0, Math.round(proxy.chars));
            },
          }, msg.at);
      });

      // --- Lane choreography (transform slot swaps) --------------------------
      // 10–16%: Cinder slides into slot 0.
      tl.to(laneRefs.current[2], { opacity: 1, x: 0, duration: 1.2, ease: 'power3.out' }, 10);
      // 27–32%: Beacon into slot 1.
      tl.to(laneRefs.current[1], { opacity: 1, x: 0, duration: 1.0, ease: 'power3.out' }, 27);
      // 33–38%: Atlas appears below, then the board reorders: Atlas -> 0,
      // Cinder -> 1, Beacon -> 2 (FLIP via transforms, scrub-reversible).
      tl.to(laneRefs.current[0], { opacity: 1, x: 0, duration: 0.8 }, 33)
        .to(laneRefs.current[0], { y: 0, duration: 1.0, ease: 'back.out(1.2)' }, 35)
        .to(laneRefs.current[2], { y: -LANE_H, duration: 1.0, ease: 'power3.inOut' }, 35)
        .to(laneRefs.current[1], { y: LANE_H, duration: 1.0, ease: 'power3.inOut' }, 35);
      // 55–62%: interrupt — "Bump the deck above the teardown":
      // Beacon <-> Cinder swap back.
      tl.to(laneRefs.current[1], { y: 0, duration: 1.0, ease: 'back.out(1.2)' }, 59)
        .to(laneRefs.current[2], { y: 0, duration: 1.0, ease: 'power3.inOut' }, 59);
    }, section);

    return () => ctx.revert();
  }, [reduced, isMobile]);

  return (
    <section id="action" ref={sectionRef} aria-labelledby="action-title" className="relative" style={{ minHeight: '100svh' }}>
      <div className="container flex h-full flex-col justify-center" style={{ paddingTop: 88, paddingBottom: 40 }}>
        {/* Header row */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="hairline-row mb-4">
              <span className="mono-label">
                {ACTION.index} / {ACTION.label}
              </span>
              <span className="hairline-rule is-drawn" aria-hidden="true" />
            </div>
            <h2 id="action-title" className="h-display-lg text-[var(--text-1)]" style={{ fontSize: 'var(--fs-display-md)' }}>
              {ACTION.h2a} <em className="gold-text">{ACTION.h2b}</em>
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <span ref={clockRef} className="tabular font-mono text-[20px] text-[var(--filament-300)]">
              {ACTION.clockStart}
            </span>
            <span className="chip hidden sm:inline-flex" style={{ color: 'var(--text-3)' }}>
              3 PROJECTS · 11 AGENTS · 9/10
            </span>
          </div>
        </div>

        <div className="grid-12" style={{ minHeight: isMobile ? undefined : '72svh' }}>
          {/* Main thread card */}
          <div className="col-span-4 md:col-span-5 lg:col-span-5">
            <div className="window flex flex-col" style={{ height: isMobile ? '55svh' : '72svh' }}>
              <div className="window-bar">
                <span className="window-dot" aria-hidden="true" />
                <span className="window-dot" aria-hidden="true" />
                <span className="window-dot" aria-hidden="true" />
                <span className="window-title">{ACTION.chatTitle}</span>
              </div>
              <div ref={chatScrollRef} className="no-scrollbar flex flex-1 flex-col gap-3 overflow-y-auto p-5">
                {MESSAGES.map((msg, i) => (
                  <div
                    key={i}
                    ref={(el) => {
                      msgRefs.current[i] = el;
                    }}
                    style={{ opacity: 0 }}
                  >
                    {msg.kind === 'card' ? (
                      <div className="rounded-[12px] px-4 py-3" style={{ background: 'color-mix(in srgb, var(--filament-500) 8%, var(--ink-850))', border: '1px solid color-mix(in srgb, var(--filament-500) 25%, transparent)' }}>
                        <div className="flex items-center gap-2">
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                            <path d="M2 6.5L4.5 9L10 3" stroke="var(--ok)" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                          <span className="text-[13px] font-medium text-[var(--text-1)]">{msg.card?.title}</span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-[var(--text-3)]">{msg.card?.meta}</p>
                      </div>
                    ) : (
                      <div
                        className={msg.kind === 'user' ? 'ml-auto max-w-[88%] rounded-[14px] rounded-br-[4px] px-4 py-2.5 text-[13px] leading-relaxed' : 'mr-auto max-w-[88%] rounded-[14px] rounded-bl-[4px] px-4 py-2.5 text-[13px] leading-relaxed'}
                        style={
                          msg.kind === 'user'
                            ? { background: 'var(--ink-800)', color: 'var(--text-1)' }
                            : { background: 'color-mix(in srgb, var(--filament-500) 10%, var(--ink-850))', border: '1px solid color-mix(in srgb, var(--filament-500) 28%, transparent)', color: 'var(--text-1)' }
                        }
                      >
                        <span data-msg-text />
                        {msg.kind === 'orch' && <span className="caret" aria-hidden="true" />}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-3 border-t px-4 py-3" style={{ borderColor: 'var(--line)' }}>
                <span className="text-[13px] text-[var(--text-3)]">{ACTION.composerPlaceholder}</span>
                <span className="ml-auto grid h-7 w-7 place-items-center rounded-pill" style={{ background: 'var(--filament-500)', color: 'var(--ink-950)' }} aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M6 10V2M2.5 5.5L6 2l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
              </div>
            </div>
          </div>

          {/* Mission board */}
          <div className="col-span-4 md:col-span-7 lg:col-span-7">
            <div
              className={isMobile ? 'no-scrollbar snap-x flex gap-4 overflow-x-auto' : 'relative'}
              style={isMobile ? undefined : { height: '72svh' }}
            >
              {isMobile && <p className="mono-label absolute -top-6 left-0">Mission board — swipe</p>}
              {PROJECTS.map((proj, li) => (
                <div
                  key={proj.codename}
                  ref={(el) => {
                    laneRefs.current[li] = el;
                  }}
                  data-project={proj.codename}
                  className={isMobile ? 'w-[82vw] flex-none' : 'absolute inset-x-0'}
                  style={
                    isMobile
                      ? undefined
                      : {
                          top: li * LANE_H,
                          height: LANE_H - 16,
                          opacity: 0,
                          willChange: 'transform, opacity',
                        }
                  }
                >
                  <div className="card h-full" style={{ padding: 16 }}>
                    {/* Lane header */}
                    <div className="flex items-center gap-2">
                      <span aria-hidden="true" className="text-[14px] text-[var(--text-1)]">{proj.glyph}</span>
                      <span className="font-mono text-[12px] font-medium text-[var(--text-1)]">{proj.codename}</span>
                      <span className="text-[11px] text-[var(--text-3)]">{proj.descriptor}</span>
                      <span
                        ref={(el) => {
                          laneStatusRefs.current[li] = el;
                        }}
                        className="ml-auto font-mono text-[10px] uppercase tracking-wider"
                        style={{ color: 'var(--text-3)' }}
                      >
                        QUEUED
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="h-[3px] flex-1 overflow-hidden rounded-full" style={{ background: 'var(--line)' }}>
                        <span
                          ref={(el) => {
                            barRefs.current[li] = el;
                          }}
                          className="block h-full rounded-full"
                          style={{ width: '0%', background: 'var(--filament-500)' }}
                        />
                      </span>
                      <span className="flex gap-1">
                        {proj.agents.map((a, j) => (
                          <span key={j} data-agent={a} className="h-2 w-2 rounded-full" style={{ background: AGENT_MAP[a]?.hue }} />
                        ))}
                      </span>
                    </div>
                    {/* Sub-thread cards */}
                    <div className={`mt-3 grid gap-2 ${proj.agents.length > 3 ? 'grid-cols-2' : 'grid-cols-2'}`}>
                      {proj.agents.map((agent, j) => {
                        const flatIdx = SUB_CARDS.findIndex((c) => c.project.codename === proj.codename && c.j === j);
                        return (
                          <div key={j} data-agent={agent} className="rounded-[10px] px-3 py-2" style={{ background: 'var(--lane-bg)', border: '1px solid var(--lane-border)' }}>
                            <div className="flex items-center gap-1.5">
                              <span data-agent={agent} className="grid h-4 w-4 place-items-center rounded-[4px]" style={{ background: 'color-mix(in srgb, var(--agent) 14%, transparent)', color: 'var(--agent)' }}>
                                <AgentIcon agent={agent} size={11} />
                              </span>
                              <span className="text-[11px] font-medium text-[var(--text-2)]">{AGENT_MAP[agent]?.name}</span>
                              <span
                                ref={(el) => {
                                  subDurRefs.current[flatIdx] = el;
                                }}
                                className="ml-auto tabular font-mono text-[9px] text-[var(--text-3)]"
                              >
                                –:––
                              </span>
                            </div>
                            <p
                              ref={(el) => {
                                subStatusRefs.current[flatIdx] = el;
                              }}
                              className="mt-1 truncate text-[10px]"
                              style={{ color: 'var(--agent)' }}
                            >
                              Queued
                            </p>
                            <p
                              ref={(el) => {
                                subLogRefs.current[flatIdx] = el;
                              }}
                              className="mt-0.5 truncate font-mono text-[9px] text-[var(--text-3)]"
                            >
                              —
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
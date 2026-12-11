'use client';

/* ==========================================================================
   Scroll state store — the single source of scroll truth (§6.1).
   - Updated once per GSAP tick by useLenis (no scroll listeners anywhere else).
   - Writes the runtime CSS vars every frame.
   - Frame subscribers (canvas, thread, orb, grain, cursor) get imperative
     callbacks; React components subscribe to a *discrete* snapshot that only
     changes when activeSection / direction / visibility flags change, so
     60fps scrolling never re-renders React.
   ========================================================================== */

import { useEffect, useSyncExternalStore } from 'react';
import { SECTION_IDS, type SectionId } from '@/lib/copy';

export interface ScrollFrame {
  /** scrollY in px */
  y: number;
  /** 0–1 across the whole document */
  progress: number;
  /** px/ms, lerped 0.1, normalized to -1…1 by /3 */
  velocity: number;
  /** -1 up, 0 idle, 1 down */
  direction: number;
  activeIndex: number;
  /** 0–1 progress through the active section */
  sectionProgress: number;
  /** needle head in viewport px (written by MasterThread) */
  headX: number;
  headY: number;
  vh: number;
  vw: number;
  docH: number;
}

export interface DiscreteState {
  activeSection: SectionId;
  direction: number;
  pastHero: boolean;
  inAccess: boolean;
}

interface SectionMetric {
  id: SectionId;
  top: number;
  height: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

class ScrollStore {
  frame: ScrollFrame = {
    y: 0,
    progress: 0,
    velocity: 0,
    direction: 0,
    activeIndex: 0,
    sectionProgress: 0,
    headX: 0,
    headY: 0,
    vh: 0,
    vw: 0,
    docH: 0,
  };

  /** Free-form channel between components (crew hue, paper mix, access glow). */
  extras: Record<string, number | number[] | string> = {};

  sections: SectionMetric[] = [];

  private frameSubs = new Set<(s: ScrollStore) => void>();
  private discreteSubs = new Set<() => void>();
  private discrete: DiscreteState = {
    activeSection: 'hero',
    direction: 0,
    pastHero: false,
    inAccess: false,
  };

  get activeSection(): SectionId {
    return this.discrete.activeSection;
  }

  /** Cache section geometry; called on init, resize and ScrollTrigger refresh. */
  measure(): void {
    if (typeof document === 'undefined') return;
    // Seed the needle head at the viewport's 40% line so particles/orb have a
    // sane target before the first thread frame runs.
    if (this.frame.headX === 0 && this.frame.headY === 0) {
      this.frame.headX = window.innerWidth / 2;
      this.frame.headY = window.innerHeight * 0.4;
    }
    this.sections = SECTION_IDS.map((id) => {
      const el = document.getElementById(id);
      if (!el) return { id, top: 0, height: 0 };
      const rect = el.getBoundingClientRect();
      return { id, top: rect.top + window.scrollY, height: rect.height };
    }).filter((s) => s.height > 0);
  }

  /** Called by the ticker producer every frame. */
  update(partial: Partial<ScrollFrame>): void {
    Object.assign(this.frame, partial);
    const f = this.frame;
    const root = document.documentElement;
    root.style.setProperty('--scroll-progress', f.progress.toFixed(4));
    root.style.setProperty('--scroll-velocity', f.velocity.toFixed(4));
    root.style.setProperty('--scroll-dir', String(f.direction));
    root.style.setProperty('--head-x', `${f.headX.toFixed(1)}px`);
    root.style.setProperty('--head-y', `${f.headY.toFixed(1)}px`);

    // Discrete snapshot: only replace (and notify React) when it changes.
    const next: DiscreteState = {
      activeSection: this.sections[f.activeIndex]?.id ?? 'hero',
      direction: f.direction,
      pastHero: f.y > f.vh * 0.8,
      inAccess: next0(this.sections, f.activeIndex),
    };
    const d = this.discrete;
    if (
      next.activeSection !== d.activeSection ||
      Math.sign(next.direction) !== Math.sign(d.direction) ||
      next.pastHero !== d.pastHero ||
      next.inAccess !== d.inAccess
    ) {
      this.discrete = next;
      this.discreteSubs.forEach((fn) => fn());
    }

    this.frameSubs.forEach((fn) => fn(this));
  }

  /** Section progress 0–1 for a given section id (used by mood / scene code). */
  sectionT(id: SectionId): number {
    const s = this.sections.find((m) => m.id === id);
    if (!s || s.height === 0) return 0;
    return clamp((this.frame.y + this.frame.vh * 0.5 - s.top) / s.height, 0, 1);
  }

  onFrame(fn: (s: ScrollStore) => void): () => void {
    this.frameSubs.add(fn);
    return () => this.frameSubs.delete(fn);
  }

  subscribeDiscrete(fn: () => void): () => void {
    this.discreteSubs.add(fn);
    return () => this.discreteSubs.delete(fn);
  }

  getDiscrete(): DiscreteState {
    return this.discrete;
  }
}

function next0(sections: SectionMetric[], index: number): boolean {
  return sections[index]?.id === 'access';
}

export const scrollStore = new ScrollStore();

const EMPTY: DiscreteState = scrollStore.getDiscrete();

/** React-facing hook: re-renders only on discrete changes (section/direction). */
export function useScrollState(): DiscreteState {
  return useSyncExternalStore(
    (cb) => scrollStore.subscribeDiscrete(cb),
    () => scrollStore.getDiscrete(),
    () => EMPTY,
  );
}

/** Imperative per-frame subscription. `fn` must be stable (useCallback/useRef). */
export function useScrollFrame(fn: (s: ScrollStore) => void): void {
  useEffect(() => scrollStore.onFrame(fn), [fn]);
}

export { clamp };
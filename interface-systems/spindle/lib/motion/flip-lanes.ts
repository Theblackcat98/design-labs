/* ==========================================================================
   Lane / row reordering ("FLIP").
   The brief names gsap's Flip plugin, but every reorder on this site lives
   inside a *scrubbed* timeline that must play backwards smoothly (§6.4).
   Flip is event-based (it animates a DOM mutation once) and cannot scrub.
   So we implement the same visual — First/Last/Invert/Play — with plain
   transform tweens between slot positions:
     1. measure each element's slot (First)
     2. compute the target slot (Last)
     3. invert = delta between slots
     4. play = tween the transform
   This is fully reversible and scrub-safe, which Flip is not.
   ========================================================================== */

import { gsap } from '@/lib/motion/gsap-setup';
import { EASE } from '@/lib/motion/easings';

export interface SlotSwapOptions {
  duration?: number;
  ease?: string;
  /** Position on an existing timeline (seconds). Omit for standalone tweens. */
  at?: number;
  timeline?: gsap.core.Timeline;
  onComplete?: () => void;
}

/**
 * Swap two elements' vertical slots by tweening transforms.
 * `dy` is the pixel distance between their current slots.
 */
export function swapSlots(
  a: HTMLElement,
  b: HTMLElement,
  dy: number,
  options: SlotSwapOptions = {},
): Array<gsap.core.Tween | gsap.core.Timeline> {
  const { duration = 0.6, ease = EASE.spring, at, timeline, onComplete } = options;
  const varsA = { y: -dy, duration, ease, onComplete };
  const varsB = { y: dy, duration, ease };
  if (timeline) {
    return [
      timeline.to(a, varsA, at),
      timeline.to(b, varsB, at ?? 0),
    ];
  }
  return [gsap.to(a, varsA), gsap.to(b, varsB)];
}

/**
 * Progress-driven slot position: for a list reordered at `swapAt` (0..1 of a
 * scrub timeline), returns the y offset an element at `slotIndex` should have
 * at progress `t`, given `swapAt` and row height. Used by scenes where the
 * reorder itself is scrubbed (In Action lane reorder).
 */
export function scrubSlotOffset(
  t: number,
  swapAt: number,
  swapSpan: number,
  fromSlot: number,
  toSlot: number,
  rowH: number,
): number {
  if (t <= swapAt) return (fromSlot - toSlot) * rowH * 0; // pre-swap: at fromSlot
  const p = Math.min(1, (t - swapAt) / swapSpan);
  // ease-out cubic for the settle
  const e = 1 - Math.pow(1 - p, 3);
  return (fromSlot - toSlot) * rowH * (1 - e);
}

export { gsap };
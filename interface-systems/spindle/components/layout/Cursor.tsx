'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/motion/gsap-setup';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const INTERACTIVE = 'a, button, [role="button"], [role="tab"], input, textarea, select, [data-cursor]';
const FIELDS = 'input, textarea, select';

/**
 * Custom cursor (§8): 8px gold dot (instant) + 36px ring (lerp 0.18, blend
 * difference). The ring grows to 56px over interactive elements and shows a
 * contextual label from data-cursor-label. Hidden on touch, under reduced
 * motion, and over form fields (native cursor stays).
 */
export function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    document.documentElement.style.cursor = 'none';
    const fields = document.createElement('style');
    fields.textContent = `${FIELDS} { cursor: auto !important; }`;
    document.head.appendChild(fields);

    let visible = false;
    const dotX = gsap.quickSetter(dot, 'x', 'px');
    const dotY = gsap.quickSetter(dot, 'y', 'px');
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.15, ease: 'power3.out' });
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.15, ease: 'power3.out' });

    const onMove = (e: PointerEvent) => {
      if (!visible) {
        visible = true;
        gsap.set([dot, ring], { opacity: 1 });
      }
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);

      const overField = !!(e.target as HTMLElement).closest?.(FIELDS);
      gsap.set([dot, ring], { opacity: overField ? 0 : 1 });
    };

    const onOver = (e: PointerEvent) => {
      const target = (e.target as HTMLElement).closest?.(INTERACTIVE) as HTMLElement | null;
      if (target) {
        ring.classList.add('is-active');
        if (labelRef.current) {
          labelRef.current.textContent = target.dataset.cursorLabel ?? '';
        }
      }
    };
    const onOut = (e: PointerEvent) => {
      const related = e.relatedTarget as HTMLElement | null;
      if (!related?.closest?.(INTERACTIVE)) {
        ring.classList.remove('is-active');
      }
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });

    return () => {
      document.documentElement.style.cursor = '';
      fields.remove();
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
    };
  }, [reduced]);

  if (reduced) return null;

  return (
    <>
      <div ref={dotRef} className="cursor-dot" style={{ opacity: 0 }} aria-hidden="true" />
      <div ref={ringRef} className="cursor-ring" style={{ opacity: 0 }} aria-hidden="true">
        <span ref={labelRef} className="cursor-label" />
      </div>
    </>
  );
}
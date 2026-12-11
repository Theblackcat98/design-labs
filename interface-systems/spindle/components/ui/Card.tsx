'use client';

import { forwardRef, useCallback, type HTMLAttributes, type ReactNode } from 'react';

/**
 * Card (§5.2): translucent surface-1, hairline border, r-lg, shadow-1,
 * backdrop blur. Hover lifts 4px and a cursor-tracking 240px radial spotlight
 * paints the border via a masked pseudo-element (--spot-x/--spot-y).
 */
export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement> & { children: ReactNode }>(
  function Card({ children, className = '', onPointerMove, ...rest }, ref) {
    const handleMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
        el.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
        onPointerMove?.(e);
      },
      [onPointerMove],
    );

    const setRefs = (el: HTMLDivElement | null) => {
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };

    return (
      <div {...rest} ref={setRefs} onPointerMove={handleMove} className={`card ${className}`}>
        {children}
      </div>
    );
  },
);
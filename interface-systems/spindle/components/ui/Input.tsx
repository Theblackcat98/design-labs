'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, type InputHTMLAttributes } from 'react';

export interface InputHandle {
  focus: () => void;
}

/**
 * Input (§5.2): 52px pill, ink-850 field. On focus the border turns gold and
 * a thread draws once around the field outline (SVG rect, stroke-dashoffset,
 * 700ms). The perimeter is measured from the rect itself.
 */
export const Input = forwardRef<InputHandle, InputHTMLAttributes<HTMLInputElement> & { error?: string }>(
  function Input({ error, className = '', onFocus, ...rest }, ref) {
    const inputRef = useRef<HTMLInputElement>(null);
    const wrapRef = useRef<HTMLDivElement>(null);
    const rectRef = useRef<SVGRectElement>(null);

    useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus() }), []);

    // Measure the rect perimeter so the draw animation is exact.
    useEffect(() => {
      const measure = () => {
        const rect = rectRef.current;
        const wrap = wrapRef.current;
        if (!rect || !wrap) return;
        let len = 0;
        try {
          len = rect.getTotalLength();
        } catch {
          len = 2 * (wrap.offsetWidth + wrap.offsetHeight); // fallback
        }
        wrap.style.setProperty('--field-perimeter', String(len));
      };
      measure();
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }, []);

    return (
      <div className="flex flex-col gap-2">
        <div ref={wrapRef} className={`field ${className}`}>
          <svg className="field-thread" aria-hidden="true">
            <rect
              ref={rectRef}
              x="0"
              y="0"
              width="100%"
              height="100%"
              rx="999"
            />
          </svg>
          <input ref={inputRef} onFocus={onFocus} {...rest} />
        </div>
        {error && (
          <span className="mono-label" role="alert" style={{ color: 'var(--danger)', textTransform: 'none' }}>
            {error}
          </span>
        )}
      </div>
    );
  },
);
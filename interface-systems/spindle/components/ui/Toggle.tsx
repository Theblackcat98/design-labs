'use client';

import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Toggle (§5.2): two-option sliding pill, 40px high; the thumb animates with
 * --ease-spring (width + position measured from the active option).
 */
export function Toggle({
  options,
  value,
  onChange,
  className = '',
}: {
  options: readonly string[];
  value: number;
  onChange: (index: number) => void;
  className?: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const [thumb, setThumb] = useState({ left: 4, width: 0 });

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[value];
      if (!el) return;
      setThumb({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [value]);

  return (
    <div className={`toggle-pill ${className}`} role="group" aria-label="Billing period">
      <span
        className="toggle-thumb"
        aria-hidden="true"
        style={{ transform: `translateX(${thumb.left - 4}px)`, width: thumb.width }}
      />
      {options.map((opt, i) => (
        <button
          key={opt}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="toggle-opt"
          aria-pressed={value === i}
          onClick={() => onChange(i)}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * IntersectionObserver hook.
 * @param options.once  keep true after first intersection (reveals fire once)
 * @param options.threshold
 * @param options.rootMargin
 */
export function useInView<T extends Element = HTMLDivElement>(options?: {
  once?: boolean;
  threshold?: number | number[];
  rootMargin?: string;
}): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const once = options?.once ?? false;
  const threshold = options?.threshold ?? 0.15;
  const rootMargin = options?.rootMargin ?? '0px 0px -10% 0px';

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { threshold, rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once, threshold, rootMargin]);

  return [ref, inView];
}
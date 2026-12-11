/* GSAP-friendly ease names. Only built-in eases — no club plugins.
   CSS counterparts live in tokens.css (--ease-*). */

export const EASE = {
  out: 'power3.out',
  expo: 'expo.out',
  inOut: 'power2.inOut',
  sine: 'sine.inOut',
  spring: 'back.out(1.56)',
  cine: 'power4.out',
  none: 'none',
} as const;

export const CSS_EASE = {
  out: 'var(--ease-out)',
  inOut: 'var(--ease-in-out)',
  expo: 'var(--ease-expo)',
  spring: 'var(--ease-spring)',
} as const;

export const DUR = {
  instant: 0.09,
  fast: 0.18,
  base: 0.28,
  slow: 0.52,
  reveal: 0.9,
  cine: 1.4,
} as const;
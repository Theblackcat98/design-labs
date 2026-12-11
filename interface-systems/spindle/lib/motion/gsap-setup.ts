import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/* Single registration point. Every module imports gsap from here so plugins
   are registered exactly once, before any timeline is built. */

let configured = false;

export function configureGSAP(): { gsap: typeof gsap; ScrollTrigger: typeof ScrollTrigger } {
  if (configured) return { gsap, ScrollTrigger };
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out', duration: 1 });
  ScrollTrigger.config({ ignoreMobileResize: true });
  configured = true;
  return { gsap, ScrollTrigger };
}

export { gsap, ScrollTrigger };
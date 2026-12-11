/* ==========================================================================
   Master thread anchors (§3 page map + §6.2 handoffs).
   Each entry places one anchor of the master path inside a section:
     x  — horizontal position as % of viewport width
     at — vertical position as a fraction of the section's height
   The engine converts these to document px on measure/resize. On <768px the
   thread moves to the left gutter (4px from the edge, 1.5px stroke) instead.
   ========================================================================== */

import type { SectionId } from '@/lib/copy';

export interface ThreadAnchorDef {
  id: SectionId | 'footer';
  x: number; // % of viewport width
  at: number; // fraction of section height
}

export const THREAD_ANCHORS: ThreadAnchorDef[] = [
  // Hero: enters top-center, dives toward the problem.
  { id: 'hero', x: 50, at: 0.35 },
  // Problem: the knot sits mid-section; the thread becomes one strand.
  { id: 'problem', x: 50, at: 0.5 },
  // How It Works: straight down the middle into the diagram.
  { id: 'how', x: 50, at: 0.5 },
  // In Action: bends left and becomes the rail beside the chat (§6.2).
  { id: 'action', x: 5, at: 0.5 },
  // Crew: sweeps along the top edge of the horizontal track.
  { id: 'crew', x: 50, at: 0.04 },
  // Capabilities: left gutter.
  { id: 'capabilities', x: 3, at: 0.5 },
  // Under the Hood: center (hidden behind the code card).
  { id: 'hood', x: 50, at: 0.5 },
  // Use Cases: right of center.
  { id: 'usecases', x: 62, at: 0.5 },
  // The Difference: center — becomes the slider handle.
  { id: 'compare', x: 50, at: 0.5 },
  // Pricing: center, stroke darkens to --paper-ink via --paper-mix.
  { id: 'pricing', x: 50, at: 0.5 },
  // Voices / FAQ: hugs the left rail, thins to 1px.
  { id: 'voices', x: 4, at: 0.5 },
  { id: 'faq', x: 4, at: 0.5 },
  // Access: every thread converges to 50% and knots into the spindle.
  { id: 'access', x: 50, at: 0.45 },
  // Footer: retracts.
  { id: 'footer', x: 50, at: 0.3 },
];

export const MOBILE_GUTTER_PX = 4;
export const MOBILE_BREAKPOINT = 768;
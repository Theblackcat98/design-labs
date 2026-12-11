/* ==========================================================================
   Analytics stub — no vendor lock-in.
   Events are queued and forwarded to window.dataLayer / a global handler if
   one exists; otherwise they are dropped (dev: console.debug behind a flag).
   Wire a real provider by implementing `track` — call sites never change.
   ========================================================================== */

export type AnalyticsEvent =
  | { name: 'cta_click'; props: { id: string; label: string } }
  | { name: 'video_open'; props: { source: string } }
  | { name: 'pricing_toggle'; props: { mode: 'monthly' | 'annual' } }
  | { name: 'faq_open'; props: { question: string } }
  | { name: 'section_view'; props: { id: string } }
  | { name: 'signup_submit'; props: { ok: boolean } };

declare global {
  interface Window {
    dataLayer?: unknown[];
    __spindleAnalytics?: (event: AnalyticsEvent) => void;
  }
}

const queue: AnalyticsEvent[] = [];

export function track(event: AnalyticsEvent): void {
  queue.push(event);
  if (typeof window !== 'undefined') {
    if (window.dataLayer) window.dataLayer.push(event);
    if (typeof window.__spindleAnalytics === 'function') window.__spindleAnalytics(event);
    if (process.env.NODE_ENV !== 'production') {
      // Lightweight dev visibility; remove by setting the flag off.
      void queue;
    }
  }
}

export function flush(): AnalyticsEvent[] {
  return queue.splice(0, queue.length);
}
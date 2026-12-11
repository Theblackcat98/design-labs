'use client';

import { Modal } from '@/components/ui/Modal';
import { track } from '@/lib/analytics';
import { VIDEO } from '@/lib/copy';

/**
 * Video modal (§7.17): accessible dialog with a 16:9 frame. No real video
 * asset yet — the poster is a labeled placeholder per the brief.
 */
export function VideoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={VIDEO.title}>
      <div className="relative aspect-video w-full" style={{ background: 'var(--ink-950)' }}>
        {/* Placeholder poster: a stylized thread scene, labeled. */}
        <div className="absolute inset-0 grid place-items-center">
          <svg viewBox="0 0 640 360" className="h-full w-full" aria-hidden="true">
            <defs>
              <linearGradient id="vg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,138,61,0.18)" />
                <stop offset="100%" stopColor="rgba(99,82,255,0.10)" />
              </linearGradient>
            </defs>
            <rect width="640" height="360" fill="url(#vg)" />
            <path
              d="M40 300 C 200 300, 240 60, 320 60 C 400 60, 440 300, 600 300"
              fill="none"
              stroke="var(--filament-500)"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.8"
            />
            <circle cx="320" cy="60" r="5" fill="var(--filament-100)" />
            {/* play button */}
            <g transform="translate(320 180)">
              <circle r="36" fill="rgba(255,180,84,0.14)" stroke="var(--filament-500)" strokeWidth="1.5" />
              <path d="M-8 -12L14 0L-8 12Z" fill="var(--filament-500)" />
            </g>
          </svg>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-5 py-4">
          <span className="mono-label">{VIDEO.posterLabel}</span>
          <span className="mono-label" style={{ opacity: 0.6 }}>
            01:30
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 px-6 py-5">
        <p className="body-copy" style={{ maxWidth: '46ch' }}>
          The full tour is being recorded. Join the early access list and you&rsquo;ll see it first.
        </p>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => {
            onClose();
            const el = document.getElementById('access');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
            track({ name: 'cta_click', props: { id: 'video-modal-cta', label: 'Get early access' } });
          }}
        >
          Get early access
        </button>
      </div>
    </Modal>
  );
}
import Link from 'next/link';
import { NOT_FOUND } from '@/lib/copy';

/**
 * 404 (§7.16): a single gold thread snapped in two, each end drifting apart.
 */
export default function NotFound() {
  return (
    <main
      id="main"
      className="relative flex min-h-screen flex-col items-center justify-center gap-8 px-6 text-center"
      style={{ background: 'var(--ink-950)' }}
    >
      <svg width="240" height="80" viewBox="0 0 240 80" fill="none" aria-hidden="true">
        {/* left half */}
        <g className="snapped-left">
          <path
            d="M10 40 C 50 40, 70 40, 100 40"
            stroke="var(--filament-500)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="100" cy="40" r="3" fill="var(--filament-100)" />
        </g>
        {/* right half */}
        <g className="snapped-right">
          <path
            d="M140 40 C 170 40, 190 40, 230 40"
            stroke="var(--filament-500)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="140" cy="40" r="3" fill="var(--filament-100)" />
        </g>
        {/* frayed ends */}
        <path d="M98 36l-6-4M99 44l-7 3M142 36l6-4M141 44l7 3" stroke="var(--filament-600)" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
      </svg>

      <h1 className="h-display-md text-[var(--text-1)]">
        {NOT_FOUND.message}{' '}
        <em className="gold-text">
          <Link href="/" className="btn-link">
            {NOT_FOUND.link} <span aria-hidden="true">→</span>
          </Link>
        </em>
      </h1>

      <style>{`
        .snapped-left { animation: snap-left 3.2s ease-in-out infinite; }
        .snapped-right { animation: snap-right 3.2s ease-in-out infinite; }
        @keyframes snap-left {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(-10px); }
        }
        @keyframes snap-right {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(10px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .snapped-left, .snapped-right { animation: none; }
        }
      `}</style>
    </main>
  );
}
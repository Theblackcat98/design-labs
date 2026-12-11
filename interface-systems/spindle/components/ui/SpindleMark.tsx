'use client';

/**
 * SpindleMark — the brand glyph: a vertical spindle (two mirrored curves)
 * with a thread running through it. Used in nav, preloader, footer, 404,
 * the Access finale, and the favicon (public/spindle.svg mirrors this).
 */
export function SpindleMark({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 2C8.5 7 8.5 17 12 22C15.5 17 15.5 7 12 2Z"
        stroke="var(--filament-500)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M12 2v20" stroke="var(--filament-500)" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
      <circle cx="12" cy="12" r="1.6" fill="var(--filament-500)" />
    </svg>
  );
}
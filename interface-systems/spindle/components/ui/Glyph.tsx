'use client';

/**
 * Project glyph (§1.4): shape is project identity — never color.
 * Hovering a glyph highlights every element with the same data-project
 * (the global highlight grammar, §8).
 */
export function Glyph({
  glyph,
  codename,
  className = '',
  size = 14,
}: {
  glyph: '▲' | '●' | '■';
  codename: string;
  className?: string;
  size?: number;
}) {
  return (
    <span
      data-project={codename}
      data-glyph-hover={codename}
      className={className}
      style={{ fontSize: size, lineHeight: 1, color: 'var(--text-1)' }}
      aria-hidden="true"
    >
      {glyph}
    </span>
  );
}
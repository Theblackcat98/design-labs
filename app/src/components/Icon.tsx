const P: Record<string, React.ReactNode> = {
  search: <><circle cx="7" cy="7" r="4.2" /><path d="M10.2 10.2 13.4 13.4" /></>,
  plus: <path d="M8 3.5v9M3.5 8h9" />,
  grid: <><rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1.2" /><rect x="9" y="2.5" width="4.5" height="4.5" rx="1.2" /><rect x="2.5" y="9" width="4.5" height="4.5" rx="1.2" /><rect x="9" y="9" width="4.5" height="4.5" rx="1.2" /></>,
  board: <><rect x="2.5" y="3" width="3" height="10" rx="1" /><rect x="6.5" y="3" width="3" height="6.5" rx="1" /><rect x="10.5" y="3" width="3" height="8" rx="1" /></>,
  table: <><rect x="2.5" y="3" width="11" height="10" rx="1.5" /><path d="M2.5 6.5h11M2.5 9.8h11M6.5 6.5V13" /></>,
  compare: <><rect x="2.5" y="3" width="4.7" height="10" rx="1.2" /><rect x="8.8" y="3" width="4.7" height="10" rx="1.2" /></>,
  tag: <><path d="M2.5 8.2V3.5h4.7l6 6-4.7 4.7-6-6Z" /><circle cx="5.2" cy="6.2" r=".9" fill="currentColor" stroke="none" /></>,
  folder: <path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h2.2l1.4 1.6H12A1.5 1.5 0 0 1 13.5 6.6v5A1.5 1.5 0 0 1 12 13.1H4A1.5 1.5 0 0 1 2.5 11.6Z" />,
  comment: <path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v5a1.5 1.5 0 0 1-1.5 1.5H7l-3 2.5V11A1.5 1.5 0 0 1 3 9.5Z" />,
  file: <><path d="M4.5 2.5h4.2L12 5.8v7a.7.7 0 0 1-.7.7H4.5a.7.7 0 0 1-.7-.7V3.2a.7.7 0 0 1 .7-.7Z" /><path d="M8.5 2.5V6H12" /></>,
  edit: <><path d="M3 13l.6-2.7L10.8 3a1.4 1.4 0 0 1 2 2L5.7 12.3Z" /><path d="M9.6 4.2l2.2 2.2" /></>,
  check: <path d="M3.5 8.5l3 3 6-7" />,
  x: <path d="M4 4l8 8M12 4l-8 8" />,
  down: <path d="M4 6l4 4 4-4" />,
  right: <path d="M6 4l4 4-4 4" />,
  left: <path d="M13 8H3M7 4L3 8l4 4" />,
  next: <path d="M3 8h10M9 4l4 4-4 4" />,
  external: <path d="M9 3h4v4M13 3 7.5 8.5M12 9.5V12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h2.5" />,
  download: <path d="M8 2.5v7M5 7l3 3 3-3M3 12.5h10" />,
  pin: <><path d="M8 13.5s4-3.4 4-7a4 4 0 0 0-8 0c0 3.6 4 7 4 7Z" /><circle cx="8" cy="6.5" r="1.4" /></>,
  star: <path d="M8 2.6l1.7 3.5 3.8.5-2.8 2.7.7 3.8L8 11.2l-3.4 1.9.7-3.8L2.5 6.6l3.8-.5Z" />,
  trash: <path d="M3.5 4.5h9M6.5 4.5V3h3v1.5M5 4.5l.5 8h5l.5-8" />,
  menu: <path d="M3 4.5h10M3 8h10M3 11.5h10" />,
  dots: <><circle cx="3.5" cy="8" r="1" fill="currentColor" stroke="none" /><circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" /><circle cx="12.5" cy="8" r="1" fill="currentColor" stroke="none" /></>,
  eye: <><path d="M1.8 8S4 3.8 8 3.8 14.2 8 14.2 8 12 12.2 8 12.2 1.8 8 1.8 8Z" /><circle cx="8" cy="8" r="1.8" /></>,
  reset: <><path d="M3.5 8a4.5 4.5 0 1 0 1.4-3.3" /><path d="M3 2.8v2.4h2.4" /></>,
  save: <><path d="M3.5 3.5h7l2 2v7h-9Z" /><path d="M5.5 3.5v3h4v-3M5.5 12.5V9h5v3.5" /></>,
};

export function Icon({ name, size = 16 }: { name: keyof typeof P | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {P[name]}
    </svg>
  );
}

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" role="img" aria-label="design-labs">
      <rect width="22" height="22" rx="6" fill="var(--logo-bg, #8AB4F8)" />
      <path d="M6 14.5 11 6l5 8.5Z" fill="var(--logo-fg, #111216)" />
    </svg>
  );
}

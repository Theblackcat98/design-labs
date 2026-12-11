'use client';

import type { ReactNode } from 'react';

/** Window: app chrome with three neutral 8px dots and a centered mono title. */
export function Window({
  title,
  children,
  className = '',
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`window ${className}`}>
      <div className="window-bar">
        <span className="window-dot" aria-hidden="true" />
        <span className="window-dot" aria-hidden="true" />
        <span className="window-dot" aria-hidden="true" />
        <span className="window-title">{title}</span>
      </div>
      {children}
    </div>
  );
}
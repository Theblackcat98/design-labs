'use client';

import type { ReactNode } from 'react';
import { AGENT_MAP, type AgentId } from '@/lib/agents';

/** Generic chip (28px, pill, mono 12px). */
export function Chip({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`chip ${className}`}>{children}</span>;
}

/** Agent chip: 6px dot in the role hue (§1.4 — hue only ever means agent). */
export function AgentChip({ agent, className = '' }: { agent: AgentId; className?: string }) {
  const a = AGENT_MAP[agent];
  if (!a) return null;
  return (
    <span
      data-agent={agent}
      data-agent-chip={agent}
      className={`chip chip-agent ${className}`}
    >
      <span className="chip-dot" />
      {a.name}
    </span>
  );
}

/** Project chip: glyph + codename. Identity is shape, never color. */
export function ProjectChip({
  glyph,
  codename,
  className = '',
}: {
  glyph: '▲' | '●' | '■';
  codename: string;
  className?: string;
}) {
  return (
    <span data-project={codename} className={`chip ${className}`}>
      <span aria-hidden="true">{glyph}</span>
      {codename}
    </span>
  );
}

export type StatusState = 'queued' | 'running' | 'paused' | 'done';

/** Status chip: Queued (dim), Running (3-dot pulse), Paused (hollow), Done (check). */
export function StatusChip({ state, className = '' }: { state: StatusState; className?: string }) {
  if (state === 'running') {
    return (
      <span className={`chip ${className}`} style={{ color: 'var(--text-1)' }}>
        <span className="status-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        Running
      </span>
    );
  }
  if (state === 'paused') {
    return (
      <span className={`chip ${className}`} style={{ opacity: 0.7 }}>
        <span
          aria-hidden="true"
          style={{
            width: 6,
            height: 6,
            borderRadius: 999,
            border: '1px solid currentColor',
            display: 'inline-block',
          }}
        />
        Paused
      </span>
    );
  }
  if (state === 'done') {
    return (
      <span className={`chip ${className}`} style={{ color: 'var(--ok)' }}>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <path d="M1.5 5.5L4 8L8.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        Done
      </span>
    );
  }
  return (
    <span className={`chip ${className}`} style={{ opacity: 0.55 }}>
      Queued
    </span>
  );
}
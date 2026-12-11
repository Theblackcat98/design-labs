'use client';

import type { Agent } from '@/lib/agents';

/**
 * Agent icons: custom inline SVG, 20px grid, 1.5px stroke, currentColor.
 * One glyph per role — hue is carried by the parent [data-agent] token.
 */
export function AgentIcon({ agent, size = 20 }: { agent: Agent | string; size?: number }) {
  const id = typeof agent === 'string' ? agent : agent.id;
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 20 20',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };
  switch (id) {
    case 'coder':
      return (
        <svg {...common}>
          <path d="M7 5L3 10l4 5M13 5l4 5-4 5" />
        </svg>
      );
    case 'researcher':
      return (
        <svg {...common}>
          <circle cx="9" cy="9" r="5.5" />
          <path d="M13.5 13.5L17 17" />
        </svg>
      );
    case 'browser':
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="7" />
          <path d="M3 10h14M10 3c2.5 2 2.5 12 0 14M10 3c-2.5 2-2.5 12 0 14" />
        </svg>
      );
    case 'reviewer':
      return (
        <svg {...common}>
          <path d="M4 10.5L8 14.5L16 5.5" />
        </svg>
      );
    case 'analyst':
      return (
        <svg {...common}>
          <path d="M4 16V9M9 16V4M14 16v-5" />
          <path d="M3 17.5h14" />
        </svg>
      );
    case 'scribe':
      return (
        <svg {...common}>
          <path d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z" />
        </svg>
      );
    default:
      return null;
  }
}
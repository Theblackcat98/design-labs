import type { ReactNode } from 'react';

export type AgentId = 'coder' | 'researcher' | 'browser' | 'reviewer' | 'analyst' | 'scribe';

export interface Agent {
  id: AgentId;
  name: string;
  /** CSS variable holding the role hue. Hue appears ONLY on agents/sub-threads. */
  hue: string;
  /** Inline SVG icon key (20px grid, 1.5px stroke). */
  icon: 'code' | 'search' | 'globe' | 'check' | 'chart' | 'pen';
  roleLine: string;
  tags: [string, string, string];
  /** Projects this agent is active in (glyphs, per §1.3). */
  activeIn: string[];
  /** Mini-animation key used by the Crew card and Capabilities tiles. */
  anim: 'highlight' | 'typing' | 'clicking' | 'stamping' | 'bars' | 'writing';
  blurb: string;
}

export const AGENTS: Agent[] = [
  {
    id: 'researcher',
    name: 'Researcher',
    hue: 'var(--mint)',
    icon: 'search',
    roleLine: 'Reads the web and your docs. Cites everything.',
    tags: ['Web search', 'Docs', 'Citations'],
    activeIn: ['▲', '●', '■'],
    anim: 'highlight',
    blurb: 'Surfaces sources, reads them closely, and keeps every claim traceable.',
  },
  {
    id: 'coder',
    name: 'Coder',
    hue: 'var(--coral)',
    icon: 'code',
    roleLine: 'Writes, runs and tests code in a sandbox.',
    tags: ['Sandbox', 'Git', 'Tests'],
    activeIn: ['▲', '●'],
    anim: 'typing',
    blurb: 'Implements, runs the suite, and opens the pull request when it is green.',
  },
  {
    id: 'browser',
    name: 'Browser',
    hue: 'var(--sky)',
    icon: 'globe',
    roleLine: 'Navigates sites, fills forms, takes screenshots.',
    tags: ['Navigate', 'Forms', 'Screenshots'],
    activeIn: ['▲'],
    anim: 'clicking',
    blurb: 'Drives real pages: clicks, fills, captures, and reports what it saw.',
  },
  {
    id: 'reviewer',
    name: 'Reviewer',
    hue: 'var(--violet)',
    icon: 'check',
    roleLine: 'Checks everyone else’s work before it reaches you.',
    tags: ['Diffs', 'Fact-check', 'QA'],
    activeIn: ['▲'],
    anim: 'stamping',
    blurb: 'Reads diffs, checks facts, and runs the QA pass before anything ships.',
  },
  {
    id: 'analyst',
    name: 'Analyst',
    hue: 'var(--lemon)',
    icon: 'chart',
    roleLine: 'Crunches data and builds charts.',
    tags: ['SQL', 'Sheets', 'Charts'],
    activeIn: ['●', '■'],
    anim: 'bars',
    blurb: 'Queries, reconciles, and turns raw numbers into something you can read.',
  },
  {
    id: 'scribe',
    name: 'Scribe',
    hue: 'var(--rose)',
    icon: 'pen',
    roleLine: 'Drafts, edits and formats documents.',
    tags: ['Docs', 'Decks', 'Tone'],
    activeIn: ['●', '■'],
    anim: 'writing',
    blurb: 'Writes the draft, keeps the voice, and formats it so it is ready to send.',
  },
];

export const AGENT_MAP: Record<AgentId, Agent> = Object.fromEntries(
  AGENTS.map((a) => [a.id, a]),
) as Record<AgentId, Agent>;

/** Bring-your-own agent card (Crew section, card 7). */
export const BYO_AGENT = {
  name: 'Bring your own',
  roleLine: 'Plug in any agent or tool via MCP or API.',
  tags: ['MCP', 'REST', 'Webhooks'] as const,
  href: '#',
};

export function agentById(id: string): Agent | undefined {
  return AGENT_MAP[id as AgentId];
}

export type { ReactNode };
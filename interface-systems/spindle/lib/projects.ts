import type { AgentId } from './agents';

export interface Project {
  /** Shape is project identity — never color (§1.4). */
  glyph: '▲' | '●' | '■';
  codename: string;
  descriptor: string;
  agents: AgentId[];
  /** Stage geometry for the How It Works diagram (viewBox 960×720). */
  lane: { x: number; agentSlots: Array<{ x: number; y: number }> };
}

/** The three recurring example projects used everywhere (§1.3). */
export const PROJECTS: Project[] = [
  {
    glyph: '▲',
    codename: 'Atlas',
    descriptor: 'Checkout rebuild',
    agents: ['coder', 'reviewer', 'browser'],
    lane: {
      x: 40,
      agentSlots: [
        { x: 90, y: 110 },
        { x: 190, y: 110 },
        { x: 140, y: 190 },
      ],
    },
  },
  {
    glyph: '●',
    codename: 'Beacon',
    descriptor: 'Q3 launch deck',
    agents: ['scribe', 'researcher', 'analyst'],
    lane: {
      x: 340,
      agentSlots: [
        { x: 90, y: 110 },
        { x: 190, y: 110 },
        { x: 140, y: 190 },
      ],
    },
  },
  {
    glyph: '■',
    codename: 'Cinder',
    descriptor: 'Competitor teardown',
    agents: ['researcher', 'researcher', 'analyst', 'scribe'],
    lane: {
      x: 640,
      // 2×2 grid for the four-agent crew
      agentSlots: [
        { x: 90, y: 110 },
        { x: 190, y: 110 },
        { x: 90, y: 200 },
        { x: 190, y: 200 },
      ],
    },
  },
];

export const PROJECT_BY_GLYPH = Object.fromEntries(PROJECTS.map((p) => [p.glyph, p]));

/** Projects used by the Use Cases tab previews (§7.9). */
export interface UseCaseProject {
  glyph: '▲' | '●' | '■';
  name: string;
  agents: AgentId[];
}

export const USE_CASE_PROJECTS: Record<string, UseCaseProject[]> = {
  engineering: [
    { glyph: '▲', name: 'Auth migration', agents: ['coder', 'reviewer', 'browser'] },
    { glyph: '■', name: 'Bug triage', agents: ['analyst', 'scribe'] },
  ],
  research: [
    { glyph: '■', name: 'Literature review', agents: ['researcher', 'researcher', 'analyst', 'scribe'] },
    { glyph: '●', name: 'Weekly watch', agents: ['researcher', 'scribe'] },
  ],
  operations: [
    { glyph: '▲', name: 'Reconciliation', agents: ['analyst', 'browser', 'reviewer'] },
    { glyph: '●', name: 'Vendor follow-up', agents: ['scribe', 'browser'] },
  ],
  content: [
    { glyph: '●', name: 'Repurposing', agents: ['scribe', 'researcher', 'reviewer'] },
    { glyph: '■', name: 'Calendar', agents: ['analyst', 'scribe'] },
  ],
  founders: [
    { glyph: '▲', name: 'Launch', agents: ['coder', 'reviewer', 'browser', 'scribe', 'researcher', 'analyst'] },
    { glyph: '●', name: 'Investor update', agents: ['scribe', 'analyst'] },
    { glyph: '■', name: 'Hiring', agents: ['researcher', 'scribe'] },
  ],
};
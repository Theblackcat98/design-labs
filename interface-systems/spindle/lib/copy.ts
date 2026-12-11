/* ==========================================================================
   All site copy lives here. Sections read from this file — nothing is
   hardcoded in components. Voice: calm, confident, precise, slightly poetic.
   Short sentences. Technical honesty.
   ========================================================================== */

export const META = {
  title: 'Spindle: Talk to one. Work with all.',
  description:
    'One conversation orchestrates every project and every AI agent. Spindle routes, delegates, parallelizes and merges, so you never manage another tab.',
  secondary: 'One thread. Every project. Every agent.',
  tagline: 'Talk to one. Work with all.',
  themeColor: '#0B0A0F',
};

export const NAV = {
  links: [
    { label: 'Product', href: '#hero' },
    { label: 'How it works', href: '#how' },
    { label: 'Agents', href: '#crew' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'Docs', href: '#hood' },
  ],
  signIn: 'Sign in',
  cta: 'Get early access',
  mobileCta: 'Get early access',
};

export const HERO = {
  eyebrow: 'Agent orchestration · Now in early access',
  h1a: 'Talk to one.',
  h1b: 'Work with all.',
  sub: 'Spindle gives you one conversation. Behind it, an orchestrator runs every project, delegates to specialist agents in parallel, and brings back one clean answer.',
  ctaPrimary: 'Get early access',
  ctaSecondary: 'Watch the 90-second tour',
  trust: 'Works with Claude · GPT · Gemini · your own models',
  windowTitle: 'spindle — main thread',
  projectsTitle: 'Projects',
  composerPlaceholder: 'Message Spindle…',
  scrollCue: 'Scroll',
  scene: {
    userMessage:
      'Put the launch deck first, pause checkout until review lands, and start a competitor teardown.',
    orchestratorReply:
      'Done. Beacon is first in queue. Atlas is paused. Cinder started with 4 agents.',
  },
};

export const PROBLEM = {
  index: '01',
  label: 'The problem',
  h2a: 'Three projects. Twelve tabs.',
  h2b: 'One human, playing router.',
  h2Swapped: 'Now there’s one.',
  body: 'Multi-agent work today means babysitting. You copy context between windows, repeat yourself, and decide who does what. The agents are smart. The plumbing is you.',
  counterStart: '12 tabs · 3 projects · 1 you',
  counterEnd: '1 thread · 3 projects · 0 tabs',
  tabFragments: [
    '▲ coder — tab 3',
    '● scribe — tab 7',
    '■ researcher — tab 9',
    'copy / paste',
    'lost context',
    'which one was this?',
    'wrong project',
    'where did I put that?',
    '▲ review — tab 11',
    '● draft v3',
    '■ sources??',
    'alt-tab again',
  ],
};

export const HOW = {
  index: '02',
  label: 'How it works',
  h2a: 'One thread in.',
  h2b: 'Many projects out. One back.',
  steps: [
    {
      n: '01',
      title: 'You speak once.',
      body: 'Everything starts in your main thread. One chat, one history, one place.',
    },
    {
      n: '02',
      title: 'The Orchestrator routes.',
      body: 'It reads your intent, finds the project it belongs to, or starts a new one, and plans the work.',
    },
    {
      n: '03',
      title: 'Projects take shape.',
      body: 'Each project gets its own lane, its own context, and its own crew. Nothing bleeds between them.',
    },
    {
      n: '04',
      title: 'Work fans out, across projects.',
      body: 'Sub-threads run in parallel under one shared concurrency budget. The Orchestrator decides who goes first.',
    },
    {
      n: '05',
      title: 'You peek, steer, reprioritize.',
      body: 'Open any sub-thread to watch it work, or ignore them all. Say “pause Atlas, push Beacon” and the Orchestrator re-plans.',
    },
    {
      n: '06',
      title: 'One clean answer returns.',
      body: 'Results are verified, merged and summarized. You get a digest in your main thread.',
    },
  ],
  orchestratorLabel: 'Orchestrator',
  concurrencyLabel: 'Concurrency',
  resultTitle: 'Main thread',
  resultRows: ['▲ Atlas · PR ready', '● Beacon · Deck v2', '■ Cinder · Teardown'],
  resultStats: '3 projects · 11 agents · 0 conflicts',
  youNode: 'You',
  routingShimmer: 'Routing…',
  interrupt: '“pause Atlas, push Beacon”',
};

export const ACTION = {
  index: '03',
  label: 'In action',
  h2a: 'One chat. Three projects.',
  h2b: 'Zero tabs.',
  chatTitle: 'spindle — main thread',
  boardTitle: 'Mission board',
  clockStart: '00:00',
  clockEnd: '06:48',
  composerPlaceholder: 'Message Spindle…',
  script: {
    userMessages: [
      'Start a competitor teardown on our top three rivals. Keep it going in the background.',
      'Meanwhile, get the Q3 launch deck moving. Pull in last quarter’s numbers.',
      'And fix yesterday’s checkout bug. Test it, then open a PR.',
    ],
    orchestratorReplies: [
      'Started ■ Cinder. 4 agents on it.',
      '● Beacon is live. 3 agents.',
      '▲ Atlas is blocking, so I’ve put it first. Concurrency 9/10.',
    ],
    conflict: 'Shared a source between Cinder and Beacon. Saved one fetch.',
    interruptUser: 'Bump the deck above the teardown.',
    interruptReply: 'Beacon is now second.',
    digest: '3 projects · 11 agents · 0 conflicts · 6m 48s',
    prCard: { title: 'PR #482 · checkout: fix race on retry', meta: '▲ Atlas · Coder + Reviewer · 2m 14s' },
    deckCard: { title: 'Q3 launch deck · v2', meta: '● Beacon · Scribe · 4m 02s' },
    teardownCard: { title: 'Competitor teardown · complete', meta: '■ Cinder · 4 agents · 6m 48s' },
  },
  laneStatuses: {
    searching: 'Searching…',
    reading: 'Reading 14 sources',
    modeling: 'Modeling',
    drafting: 'Drafting',
    testing: 'Running tests',
  },
  laneLogs: [
    'fetch sources…',
    'cross-check claims…',
    'build table…',
    'draft section 2…',
    'run test suite…',
    'review diff…',
    'format output…',
    'verify numbers…',
  ],
};

export const CREW = {
  index: '04',
  label: 'The crew',
  h2a: 'Specialists, on call.',
  h2b: 'Shared across every project.',
  sub: 'Any agent can work on any project, and the Orchestrator decides who goes where.',
  activeInLabel: 'Active in',
  byoLink: 'Browse the agent library',
};

export const CAPABILITIES = {
  index: '05',
  label: 'Capabilities',
  h2a: 'Everything the orchestrator',
  h2b: 'handles for you.',
  tiles: [
    {
      title: 'One main thread',
      body: 'One conversation. One history. Your agents never fragment your attention.',
      visual: 'thread' as const,
      span: 'wide',
    },
    {
      title: 'Many projects, one view',
      body: 'Run Atlas, Beacon and Cinder side by side. Switch focus without losing a thing.',
      visual: 'lanes' as const,
      span: 'side',
    },
    {
      title: 'Priority & budget',
      body: 'A shared concurrency budget, allocated by urgency. Say what matters and it reorders.',
      visual: 'meter' as const,
      span: 'side',
    },
    {
      title: 'Smart routing',
      body: 'Knows which project a message belongs to, or starts a new one.',
      visual: 'routing' as const,
      span: 'third',
    },
    {
      title: 'Peek mode',
      body: 'Open any sub-thread to inspect its reasoning, tools and output.',
      visual: 'peek' as const,
      span: 'third',
    },
    {
      title: 'Steer anytime',
      body: 'Interrupt, redirect or approve mid-flight. The Orchestrator re-plans on the fly.',
      visual: 'steer' as const,
      span: 'third',
    },
    {
      title: 'Scoped memory',
      body: 'Context passes between agents when it should, and stays inside a project when it shouldn’t.',
      visual: 'memory' as const,
      span: 'half',
    },
    {
      title: 'Guardrails',
      body: 'Per-agent permissions, spend limits and human approval gates.',
      visual: 'gate' as const,
      span: 'quarter',
    },
    {
      title: 'Full timeline',
      body: 'A replayable trace of every decision, tool call and handoff.',
      visual: 'timeline' as const,
      span: 'quarter',
    },
  ],
};

export const HOOD = {
  index: '06',
  label: 'Under the hood',
  h2: 'Built like infrastructure.',
  codeTitle: 'spindle.yaml',
  code: `orchestrator:
  model: auto
  max_parallel: 10
  priority: dynamic

projects:
  atlas:
    agents: [coder, reviewer, browser]
    budget: { concurrency: 4, usd: 40 }
    approval: on_destructive
  beacon:
    agents: [scribe, researcher, analyst]
    budget: { concurrency: 3 }
  cinder:
    agents: [researcher, analyst, scribe]
    memory: scoped`,
  diagramRows: ['Main thread', 'Orchestrator', 'Project lanes', 'Agent pool', 'Tools / MCP'],
  // PLACEHOLDER METRICS — swap for real numbers before launch.
  stats: [
    { value: '6×', caption: 'faster than serial workflows', numeric: 6, suffix: '×' },
    { value: '0', caption: 'tabs to manage', numeric: 0, suffix: '' },
    { value: '<200ms', caption: 'delegation latency', numeric: 200, prefix: '<', suffix: 'ms' },
    { value: '99.9%', caption: 'orchestrator uptime', numeric: 99.9, suffix: '%', decimals: 1 },
  ],
  security: ['Isolated sandboxes', 'Per-project memory scopes', 'Audit logs', 'SSO & SCIM'],
  // PLACEHOLDER: neutral text wordmarks, not real trademarks.
  marquee: ['Claude', 'GPT', 'Gemini', 'Llama', 'Mistral', 'Ollama', 'MCP', 'REST', 'Webhooks', 'Postgres', 'S3', 'Vercel'],
};

export const USE_CASES = {
  index: '07',
  label: 'Use cases',
  h2a: 'One interface for',
  h2b: 'every kind of work.',
  tabs: [
    {
      id: 'engineering',
      label: 'Engineering',
      prompt:
        'Migrate our auth to passkeys, update the tests, and open a PR. In the background, triage this week’s bug reports.',
      result: '▲ PR #482 ready · ■ 6 bugs triaged',
    },
    {
      id: 'research',
      label: 'Research',
      prompt:
        'Summarize the last 12 months of research on solid-state batteries, and track new papers weekly.',
      result: '■ 41 papers summarized · ● weekly watch live',
    },
    {
      id: 'operations',
      label: 'Operations',
      prompt:
        'Reconcile this month’s invoices, flag anomalies, and chase the three late vendors.',
      result: '▲ 214 invoices reconciled · ● 3 vendors chased',
    },
    {
      id: 'content',
      label: 'Content',
      prompt:
        'Turn this webinar into a blog post, a thread and five clips, and plan next month’s calendar.',
      result: '● Post + thread + 5 clips · ■ calendar planned',
    },
    {
      id: 'founders',
      label: 'Founders',
      prompt:
        'Run the launch deck, the investor update and the hiring pipeline. Tell me only what needs me.',
      result: '▲ Launch on track · ● update drafted · ■ 2 offers out',
    },
  ],
};

export const COMPARE = {
  index: '08',
  label: 'The difference',
  h2a: 'The best interface for many projects is',
  h2b: 'one conversation.',
  beforeLabel: 'You, as the router',
  afterLabel: 'Spindle',
  caption: 'Drag to compare',
  beforeWindows: [
    'atlas — coder',
    'beacon — scribe',
    'cinder — research',
    'inbox',
    'docs v3',
    'diff #482',
    'sheet — q3',
    'chat — standup',
    'todo',
  ],
};

export const PRICING = {
  index: '09',
  label: 'Pricing',
  h2a: 'Simple,',
  h2b: 'by the thread.',
  sub: 'Priced by how much runs at once, not by how much you ask.',
  toggle: ['Monthly', 'Annual'],
  annualTag: 'Annual · 2 months free',
  mostChosen: 'Most chosen',
  tiers: [
    {
      name: 'Solo',
      monthly: 0,
      annual: 0,
      unit: '',
      blurb: 'For trying the idea.',
      features: ['1 main thread', '2 active projects', '3 concurrent sub-threads', 'Core agents', 'Community support'],
      cta: 'Start free',
      primary: false,
    },
    {
      name: 'Pro',
      monthly: 29,
      annual: 24,
      unit: '/mo',
      blurb: 'For people who run several things at once.',
      features: [
        'Unlimited projects',
        '10 concurrent sub-threads',
        'All agents',
        'Peek mode',
        'Full timeline',
        'Priority models',
      ],
      cta: 'Get early access',
      primary: true,
    },
    {
      name: 'Team',
      monthly: 79,
      annual: 66,
      unit: '/seat/mo',
      blurb: 'For teams that share the crew.',
      features: [
        '30 concurrent sub-threads per workspace',
        'Shared agent library',
        'Guardrails & approvals',
        'SSO',
        'Audit logs',
        'Admin controls',
      ],
      cta: 'Talk to us',
      primary: false,
    },
  ],
  footnote: 'Need on-prem or custom agents?',
  footnoteLink: 'Talk to us',
};

// PLACEHOLDER — fictional testimonials. Replace with real quotes before launch.
export const VOICES = {
  index: '10',
  label: 'Voices',
  quotes: [
    {
      quote: 'I stopped juggling agents. I run three projects from one chat and only look at the digest.',
      name: 'Maya Okonkwo',
      role: 'Head of Product, Northfield Labs',
    },
    {
      quote: 'The best thing it does is route. I stopped telling it which project I meant.',
      name: 'Daniel Reyes',
      role: 'Staff Engineer, Parcelwise',
    },
    {
      quote: 'It feels like having a chief of staff who never needs a briefing.',
      name: 'Priya Nair',
      role: 'Founder, Quillbright',
    },
  ],
};

export const FAQ = {
  index: '11',
  label: 'FAQ',
  note: 'Still curious?',
  noteLink: 'Ask us',
  items: [
    {
      q: 'What is a “main thread”?',
      a: 'It’s the one conversation you have with Spindle. Everything else happens behind it, and anything that needs you comes back to it.',
    },
    {
      q: 'How does it know which project I mean?',
      a: 'The Orchestrator matches your message against active projects, their goals and recent activity. If it isn’t sure, it asks one short question. If nothing matches, it starts a new project.',
    },
    {
      q: 'Can I run several projects at once? Is context shared?',
      a: 'Yes. Each project has its own scoped memory. The Orchestrator shares context between projects only when you allow it, or when a task explicitly needs it.',
    },
    {
      q: 'How is this different from running agents in separate tabs?',
      a: 'In tabs, you are the router. With Spindle, the Orchestrator is. It prioritizes, parallelizes and merges, and you keep a single history.',
    },
    {
      q: 'Which models and tools does it support?',
      a: 'Claude, GPT and Gemini models, your own models via API, and tools through MCP and REST.',
    },
    {
      q: 'Can I see what sub-agents are doing?',
      a: 'Yes. Open any sub-thread to see its reasoning, tool calls and output, or ignore it. Everything is on the timeline.',
    },
    {
      q: 'What happens if an agent fails?',
      a: 'The Orchestrator retries, swaps in another agent, or asks you. Failures never silently vanish. They’re logged and surfaced.',
    },
    {
      q: 'How do you handle security and data?',
      a: 'Agents run in isolated sandboxes, with per-project memory scopes, per-agent permissions and approval gates for destructive actions.',
    },
  ],
};

export const ACCESS = {
  index: '12',
  label: 'Access',
  h2a: 'One conversation.',
  h2b: 'Infinite hands.',
  sub: 'Join the early access list. We’re onboarding teams in waves.',
  cta: 'Request access',
  placeholder: 'you@company.com',
  success: 'You’re on the list.',
  invalidEmail: 'Please enter a valid email.',
  microcopy: 'No credit card · Cancel anytime',
};

export const FOOTER = {
  tagline: 'One thread. Every project. Every agent.',
  status: 'All systems operational',
  copyright: '© 2026 Spindle. All rights reserved.',
  columns: [
    {
      title: 'Product',
      links: ['Overview', 'How it works', 'Agents', 'Pricing', 'Changelog'],
    },
    {
      title: 'Developers',
      links: ['Docs', 'API', 'MCP guide', 'Agent library', 'Status'],
    },
    { title: 'Company', links: ['About', 'Careers', 'Blog', 'Contact'] },
    { title: 'Legal', links: ['Privacy', 'Terms', 'Security', 'DPA'] },
  ],
};

export const NOT_FOUND = {
  message: 'This thread came loose.',
  link: 'Back to the main thread',
};

export const COOKIE = {
  text: 'We use a single anonymous analytics cookie to see which sections get read.',
  accept: 'Accept',
  decline: 'Decline',
};

export const VIDEO = {
  title: 'Spindle — the 90-second tour',
  // PLACEHOLDER: no real video asset yet. The modal shows a labeled poster frame.
  posterLabel: '90-second tour — placeholder',
};

export const SECTION_IDS = [
  'hero',
  'problem',
  'how',
  'action',
  'crew',
  'capabilities',
  'hood',
  'usecases',
  'compare',
  'pricing',
  'voices',
  'faq',
  'access',
] as const;

export type SectionId = (typeof SECTION_IDS)[number];

export const RAIL_INDEX: Record<SectionId, string> = {
  hero: '00',
  problem: '01',
  how: '02',
  action: '03',
  crew: '04',
  capabilities: '05',
  hood: '06',
  usecases: '07',
  compare: '08',
  pricing: '09',
  voices: '10',
  faq: '11',
  access: '12',
};
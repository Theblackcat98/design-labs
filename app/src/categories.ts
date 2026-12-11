import type { Category } from './types';

export const CATEGORIES: { id: Category; label: string; description: string }[] = [
  { id: 'interface', label: 'Interface Systems', description: 'Tools, product interfaces, and design systems.' },
  { id: 'color', label: 'Color Studies', description: 'Palettes, themes, and expressive color systems.' },
  { id: 'motion', label: 'Motion & Interaction', description: 'Kinetic interfaces, transitions, and playful feedback.' },
  { id: 'generative', label: 'Generative Visuals', description: 'Procedural images, patterns, and visual experiments.' },
  { id: 'worlds', label: 'Interactive Worlds', description: 'Explorable scenes, simulations, and spatial studies.' },
  { id: 'other', label: 'Other Experiments', description: 'Independent studies waiting for a more specific home.' },
];

export const categoryLabel = (category: Category) =>
  CATEGORIES.find((item) => item.id === category)?.label ?? CATEGORIES.at(-1)!.label;

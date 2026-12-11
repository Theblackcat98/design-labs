export type Status = 'draft' | 'review' | 'shipped';
export type Category = 'interface' | 'color' | 'motion' | 'generative' | 'worlds' | 'other';
export type FileKind = 'image' | 'md' | 'html' | 'yaml' | 'py' | 'text';
export type ViewMode = 'board' | 'gallery' | 'table';
export type SortMode = 'order' | 'updated' | 'name';

export interface ProjectFile {
  path: string;
  kind: FileKind;
  bytes?: number;
  w?: number;
  h?: number;
  /** user-created file: content lives in the store, not in the repo */
  content?: string;
  user?: boolean;
}

export interface Pin { x: number; y: number; file: string }

export interface Comment {
  id: string;
  text: string;
  at: number;
  pin?: Pin;
  resolved?: boolean;
}

export interface Project {
  id: string;
  folder: string;
  category: Category;
  title: string;
  description: string;
  status: Status;
  tags: string[];
  featured: boolean;
  order: number;
  cover: string | null;
  files: ProjectFile[];
  comments: Comment[];
  updatedAt: number;
}

export interface Prefs {
  view: ViewMode;
  sort: SortMode;
  /** showcase: reveal drafts and editing shortcuts */
  curate: boolean;
}

export const STATUSES: { id: Status; label: string }[] = [
  { id: 'draft', label: 'Draft' },
  { id: 'review', label: 'In review' },
  { id: 'shipped', label: 'Shipped' },
];

export const statusLabel = (s: Status) => STATUSES.find((x) => x.id === s)?.label ?? s;

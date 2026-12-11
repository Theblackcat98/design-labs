import { useEffect, useState, useSyncExternalStore } from 'react';
import seed from './data/projects.json';
import type { Category, Comment, FileKind, Pin, Prefs, Project, ProjectFile, Status } from './types';
import { slug, uid } from './lib/util';

type Seed = Omit<Project, 'comments' | 'updatedAt'>;
type Editable = Partial<Pick<Project, 'title' | 'description' | 'status' | 'tags' | 'featured' | 'order' | 'folder' | 'category' | 'cover'>>;
interface Meta extends Editable { comments?: Comment[]; addedFiles?: ProjectFile[]; updatedAt?: number }

export interface Saved {
  v: 1;
  meta: Record<string, Meta>;
  created: Project[];
  deleted: string[];
  edits: Record<string, string>;
  prefs: Prefs;
}

const KEY = 'design-labs:v1';
const SEED = seed as unknown as Seed[];
const defaultPrefs: Prefs = { view: 'board', sort: 'order', curate: false };
const emptySaved = (): Saved => ({ v: 1, meta: {}, created: [], deleted: [], edits: {}, prefs: { ...defaultPrefs } });

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptySaved();
    const p = JSON.parse(raw);
    if (p?.v !== 1) return emptySaved();
    return { ...emptySaved(), ...p, prefs: { ...defaultPrefs, ...p.prefs } };
  } catch {
    return emptySaved();
  }
}

let saved: Saved = load();
let derived: Project[] | null = null;
const listeners = new Set<() => void>();
let persistTimer: ReturnType<typeof setTimeout> | undefined;
let saveFailed = false;

function derive(s: Saved): Project[] {
  const base: Project[] = [...SEED.map((p) => ({ ...p, comments: [], updatedAt: 0 })), ...s.created]
    .map((p) => ({ ...p, category: p.category ?? 'other' }));
  return base
    .filter((p) => !s.deleted.includes(p.id))
    .map((p) => {
      const m = s.meta[p.id];
      if (!m) return p;
      const { comments, addedFiles, ...rest } = m;
      return { ...p, ...rest, files: [...p.files, ...(addedFiles ?? [])], comments: [...p.comments, ...(comments ?? [])] };
    });
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
    saveFailed = false;
  } catch {
    saveFailed = true; // storage full or unavailable: changes live for this session only
  }
  listeners.forEach((l) => l());
}

function commit(next: Saved) {
  saved = next;
  derived = null;
  clearTimeout(persistTimer);
  persistTimer = setTimeout(persist, 120);
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    saved = load();
    derived = null;
    listeners.forEach((l) => l());
  });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const getProjects = () => (derived ??= derive(saved));

/* ---------------- hooks ---------------- */
export const useProjects = () => useSyncExternalStore(subscribe, getProjects);
export const usePrefs = () => useSyncExternalStore(subscribe, () => saved.prefs);
export const useEdits = () => useSyncExternalStore(subscribe, () => saved.edits);
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed);
export const useProject = (id: string | undefined) => useProjects().find((p) => p.id === id);

const editKey = (id: string, path: string) => `${id}::${path}`;

/* ---------------- file text ---------------- */
// Hosts that only serve web file types (e.g. an artifact preview) get source files as `<name>.txt`:
// build with VITE_TXT_SUFFIX=1 and add the suffix to those mirrored files (see README).
const WEB_TYPES = /\.(html?|css|m?js|json|md|txt|png|jpe?g|gif|svg|webp)$/i;
const txtSuffix = (path: string) => (import.meta.env.VITE_TXT_SUFFIX && !WEB_TYPES.test(path) ? '.txt' : '');
export const fileUrl = (path: string) =>
  `${import.meta.env.BASE_URL}repo/${path.split('/').map(encodeURIComponent).join('/')}${txtSuffix(path)}`;
const textCache = new Map<string, Promise<string>>();
function fetchRepoText(path: string) {
  let p = textCache.get(path);
  if (!p) {
    p = fetch(fileUrl(path)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); });
    p.catch(() => textCache.delete(path));
    textCache.set(path, p);
  }
  return p;
}

export function useFileText(projectId: string, file: ProjectFile | undefined) {
  const edits = useEdits();
  const edited = file ? edits[editKey(projectId, file.path)] : undefined;
  const [orig, setOrig] = useState<string | null>(file?.content ?? null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setError(null);
    if (!file || file.kind === 'image') { setOrig(null); return; }
    if (file.content !== undefined) { setOrig(file.content); return; }
    let alive = true;
    setOrig(null);
    fetchRepoText(file.path).then((t) => alive && setOrig(t)).catch((e) => alive && setError(String(e.message ?? e)));
    return () => { alive = false; };
  }, [file?.path, file?.content, file?.kind]);
  return {
    text: edited ?? orig,
    original: orig,
    edited: edited !== undefined,
    loading: !!file && file.kind !== 'image' && orig === null && edited === undefined && !error,
    error,
  };
}

/* ---------------- actions ---------------- */
function patch(id: string, p: Meta) {
  const cur = saved.meta[id] ?? {};
  commit({ ...saved, meta: { ...saved.meta, [id]: { ...cur, ...p, updatedAt: Date.now() } } });
}
const find = (id: string) => getProjects().find((p) => p.id === id);

export const actions = {
  update(id: string, p: Editable) { patch(id, p); },

  setStatus(id: string, status: Status) { patch(id, { status }); },

  /** move to a status column, placing before another project (or at the end) */
  move(id: string, status: Status, beforeId?: string | null) {
    const col = getProjects().filter((p) => p.status === status && p.id !== id).sort((a, b) => a.order - b.order);
    let order: number;
    const i = beforeId ? col.findIndex((p) => p.id === beforeId) : -1;
    if (i === -1) order = (col.at(-1)?.order ?? 0) + 1;
    else order = ((col[i - 1]?.order ?? col[i].order - 2) + col[i].order) / 2;
    patch(id, { status, order });
  },

  /** only one project is featured at a time */
  setFeatured(id: string, on: boolean) {
    const meta = { ...saved.meta };
    if (on) for (const p of getProjects()) if (p.featured && p.id !== id) meta[p.id] = { ...meta[p.id], featured: false };
    meta[id] = { ...meta[id], featured: on, updatedAt: Date.now() };
    commit({ ...saved, meta });
  },

  addTag(id: string, tag: string) {
    const t = tag.trim().toLowerCase().replace(/\s+/g, '-');
    const p = find(id);
    if (!p || !t || p.tags.includes(t)) return;
    patch(id, { tags: [...p.tags, t] });
  },
  removeTag(id: string, tag: string) {
    const p = find(id);
    if (p) patch(id, { tags: p.tags.filter((t) => t !== tag) });
  },

  addComment(id: string, text: string, pin?: Pin) {
    const body = text.trim();
    if (!body) return;
    const cur = saved.meta[id]?.comments ?? [];
    patch(id, { comments: [...cur, { id: uid(), text: body, at: Date.now(), pin }] });
  },
  toggleResolved(id: string, cid: string) {
    const cur = saved.meta[id]?.comments;
    if (cur?.some((c) => c.id === cid)) patch(id, { comments: cur.map((c) => (c.id === cid ? { ...c, resolved: !c.resolved } : c)) });
  },
  deleteComment(id: string, cid: string) {
    const cur = saved.meta[id]?.comments;
    if (cur) patch(id, { comments: cur.filter((c) => c.id !== cid) });
  },

  create(input: { title: string; folder: string; category?: Category; description?: string; tags?: string[] }): string {
    const taken = new Set(getProjects().map((p) => p.id).concat(SEED.map((s) => s.id)));
    let id = slug(input.title) || 'project';
    for (let n = 2; taken.has(id); n++) id = `${slug(input.title) || 'project'}-${n}`;
    const order = getProjects().reduce((m, p) => Math.max(m, p.order), 0) + 1;
    const project: Project = {
      id, folder: input.folder.trim() || 'unsorted', category: input.category ?? 'other', title: input.title.trim(), description: input.description?.trim() ?? '',
      status: 'draft', tags: input.tags ?? [], featured: false, order, cover: null, files: [], comments: [], updatedAt: Date.now(),
    };
    commit({ ...saved, created: [...saved.created, project] });
    return id;
  },
  remove(id: string) {
    if (saved.created.some((p) => p.id === id)) {
      const { [id]: _m, ...meta } = saved.meta;
      commit({ ...saved, created: saved.created.filter((p) => p.id !== id), meta });
    } else commit({ ...saved, deleted: [...saved.deleted, id] });
  },
  restoreDeleted() { commit({ ...saved, deleted: [] }); },

  addFile(id: string, name: string, content = ''): string | null {
    const p = find(id);
    const clean = name.trim().replace(/[\\/]+/g, '-');
    if (!p || !clean || p.files.some((f) => f.path.endsWith('/' + clean))) return null;
    const ext = clean.split('.').pop()?.toLowerCase() ?? '';
    const kind: FileKind = ({ md: 'md', html: 'html', yaml: 'yaml', yml: 'yaml', py: 'py' } as Record<string, FileKind>)[ext] ?? 'text';
    const file: ProjectFile = { path: `${p.folder}/${clean}`, kind, content, user: true, bytes: content.length };
    patch(id, { addedFiles: [...(saved.meta[id]?.addedFiles ?? []), file] });
    return file.path;
  },
  removeFile(id: string, path: string) {
    const cur = saved.meta[id]?.addedFiles;
    if (!cur) return;
    const { [editKey(id, path)]: _e, ...edits } = saved.edits;
    commit({ ...saved, edits, meta: { ...saved.meta, [id]: { ...saved.meta[id], addedFiles: cur.filter((f) => f.path !== path), updatedAt: Date.now() } } });
  },

  saveEdit(id: string, path: string, content: string) {
    commit({ ...saved, edits: { ...saved.edits, [editKey(id, path)]: content }, meta: { ...saved.meta, [id]: { ...saved.meta[id], updatedAt: Date.now() } } });
  },
  resetEdit(id: string, path: string) {
    const { [editKey(id, path)]: _e, ...edits } = saved.edits;
    commit({ ...saved, edits });
  },

  setPrefs(p: Partial<Prefs>) { commit({ ...saved, prefs: { ...saved.prefs, ...p } }); },

  exportJson(): string { return JSON.stringify(saved, null, 2); },
  importJson(json: string): { ok: boolean; error?: string } {
    try {
      const p = JSON.parse(json);
      if (p?.v !== 1 || typeof p.meta !== 'object') return { ok: false, error: 'Not a design-labs export (v1).' };
      commit({ ...emptySaved(), ...p, prefs: { ...defaultPrefs, ...p.prefs } });
      return { ok: true };
    } catch { return { ok: false, error: 'That file is not valid JSON.' }; }
  },
  resetAll() { commit(emptySaved()); },
};

export const isEdited = (id: string, path: string) => editKey(id, path) in saved.edits;

/* ---------------- selectors ---------------- */
export function folderCounts(projects: Project[]) {
  const m = new Map<string, number>();
  projects.forEach((p) => m.set(p.folder, (m.get(p.folder) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}
export function categoryCounts(projects: Project[]) {
  const m = new Map<Category, number>();
  projects.forEach((p) => m.set(p.category, (m.get(p.category) ?? 0) + 1));
  return [...m.entries()];
}
export function tagCounts(projects: Project[]) {
  const m = new Map<string, number>();
  projects.forEach((p) => p.tags.forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)));
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
export const coverFile = (p: Project) => p.files.find((f) => f.path === p.cover && f.kind === 'image') ?? null;
export const openComments = (p: Project) => p.comments.filter((c) => !c.resolved).length;
export const plateNumber = (projects: Project[], id: string) => [...projects].sort((a, b) => a.order - b.order).findIndex((p) => p.id === id) + 1;

import { useSearchParams } from 'react-router-dom';
import type { Project, SortMode } from '../types';
import { openComments } from '../store';
import { categoryLabel } from '../categories';

export interface Filters {
  folder: string; category: string; tag: string; status: string; q: string; sel: string;
  sp: URLSearchParams;
  set: (patch: Record<string, string | null>) => void;
}

export function useFilters(): Filters {
  const [sp, setSp] = useSearchParams();
  const get = (k: string) => sp.get(k) ?? '';
  const set = (patch: Record<string, string | null>) => {
    const n = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === '') n.delete(k); else n.set(k, v); }
    setSp(n, { replace: true });
  };
  return { folder: get('folder'), category: get('category'), tag: get('tag'), status: get('status'), q: get('q'), sel: get('sel'), sp, set };
}

export const hrefFor = (patch: Record<string, string>) => ({ pathname: '/studio', search: new URLSearchParams(patch).toString() });

export function applyFilters(projects: Project[], f: Pick<Filters, 'folder' | 'category' | 'tag' | 'status' | 'q'>, sort: SortMode): Project[] {
  const q = f.q.trim().toLowerCase();
  const list = projects.filter((p) => {
    if (f.folder && p.folder !== f.folder) return false;
    if (f.category && p.category !== f.category) return false;
    if (f.tag && !p.tags.includes(f.tag)) return false;
    if (f.status === 'commented' ? openComments(p) === 0 : f.status && p.status !== f.status) return false;
    if (q && !`${p.title} ${p.description} ${p.folder} ${categoryLabel(p.category)} ${p.tags.join(' ')}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const by = {
    order: (a: Project, b: Project) => a.order - b.order,
    updated: (a: Project, b: Project) => b.updatedAt - a.updatedAt || a.order - b.order,
    name: (a: Project, b: Project) => a.title.localeCompare(b.title),
  }[sort];
  return list.sort(by);
}

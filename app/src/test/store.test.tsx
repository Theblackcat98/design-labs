import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { actions, openComments, useProjects } from '../store';
import { fuzzy, slug } from '../lib/util';
import { applyFilters } from '../studio/filters';

const projects = () => renderHook(() => useProjects());

beforeEach(() => act(() => actions.resetAll()));

describe('store', () => {
  it('starts from the seed manifest with one featured project', () => {
    const { result } = projects();
    expect(result.current.length).toBeGreaterThan(0);
    expect(result.current.filter((p) => p.featured)).toHaveLength(1);
  });

  it('creates a draft project with a unique id', () => {
    const { result } = projects();
    let a = '', b = '';
    act(() => { a = actions.create({ title: 'Dusk Gradients', folder: 'herdr-app' }); });
    act(() => { b = actions.create({ title: 'Dusk Gradients', folder: 'herdr-app' }); });
    expect(a).toBe('dusk-gradients');
    expect(b).toBe('dusk-gradients-2');
    expect(result.current.find((p) => p.id === a)?.status).toBe('draft');
  });

  it('assigns and filters projects by category', () => {
    const { result } = projects();
    let id = '';
    act(() => { id = actions.create({ title: 'Motion Study', folder: 'motion-lab', category: 'motion' }); });
    expect(result.current.find((p) => p.id === id)?.category).toBe('motion');
    const visible = applyFilters(result.current, { folder: '', category: 'motion', tag: '', status: '', q: '' }, 'order');
    expect(visible.length).toBeGreaterThan(0);
    expect(visible.every((p) => p.category === 'motion')).toBe(true);
    const folder = applyFilters(result.current, { folder: 'motion-lab', category: 'motion', tag: '', status: '', q: '' }, 'order');
    expect(folder.every((p) => p.category === 'motion' && p.folder === 'motion-lab')).toBe(true);
  });

  it('moves a project between columns and orders it before a sibling', () => {
    const { result } = projects();
    const [first, second] = result.current;
    act(() => actions.move(first.id, 'review'));
    act(() => actions.move(second.id, 'review', first.id));
    const col = result.current.filter((p) => p.status === 'review').sort((a, b) => a.order - b.order);
    expect(col.map((p) => p.id)).toEqual([second.id, first.id]);
  });

  it('keeps only one featured project', () => {
    const { result } = projects();
    const other = result.current.find((p) => !p.featured)!;
    act(() => actions.setFeatured(other.id, true));
    expect(result.current.filter((p) => p.featured).map((p) => p.id)).toEqual([other.id]);
  });

  it('adds, resolves and deletes pinned comments', () => {
    const { result } = projects();
    const id = result.current[0].id;
    act(() => actions.addComment(id, '  Needs more contrast  ', { x: 0.4, y: 0.6, file: 'a.png' }));
    let p = result.current.find((x) => x.id === id)!;
    expect(p.comments[0]).toMatchObject({ text: 'Needs more contrast', pin: { x: 0.4, y: 0.6, file: 'a.png' } });
    expect(openComments(p)).toBe(1);
    act(() => actions.toggleResolved(id, p.comments[0].id));
    p = result.current.find((x) => x.id === id)!;
    expect(openComments(p)).toBe(0);
    act(() => actions.deleteComment(id, p.comments[0].id));
    expect(result.current.find((x) => x.id === id)!.comments).toHaveLength(0);
  });

  it('ignores empty comments and duplicate tags', () => {
    const { result } = projects();
    const p0 = result.current[0];
    act(() => actions.addComment(p0.id, '   '));
    act(() => actions.addTag(p0.id, 'Brand New'));
    act(() => actions.addTag(p0.id, 'brand new'));
    const p = result.current.find((x) => x.id === p0.id)!;
    expect(p.comments).toHaveLength(0);
    expect(p.tags.filter((t) => t === 'brand-new')).toHaveLength(1);
  });

  it('deletes seed projects non-destructively and can restore them', () => {
    const { result } = projects();
    const total = result.current.length;
    act(() => actions.remove(result.current[0].id));
    expect(result.current).toHaveLength(total - 1);
    act(() => actions.restoreDeleted());
    expect(result.current).toHaveLength(total);
  });

  it('round-trips through export / import and rejects bad input', () => {
    const { result } = projects();
    let id = '';
    act(() => { id = actions.create({ title: 'Round Trip', folder: 'x' }); });
    const dump = actions.exportJson();
    act(() => actions.resetAll());
    expect(result.current.some((p) => p.id === id)).toBe(false);
    act(() => { expect(actions.importJson(dump).ok).toBe(true); });
    expect(result.current.some((p) => p.id === id)).toBe(true);
    expect(actions.importJson('{nope').ok).toBe(false);
    expect(actions.importJson('{"v":2}').ok).toBe(false);
  });

  it('creates files in a project and tracks edits', () => {
    const { result } = projects();
    const id = result.current[0].id;
    let path: string | null = null;
    act(() => { path = actions.addFile(id, 'notes.md', '# hi'); });
    expect(path).toMatch(/notes\.md$/);
    expect(result.current.find((p) => p.id === id)!.files.some((f) => f.path === path && f.kind === 'md')).toBe(true);
    act(() => { expect(actions.addFile(id, 'notes.md')).toBeNull(); });
  });
});

describe('util', () => {
  it('slugifies', () => expect(slug('  Dusk — Gradients! ')).toBe('dusk-gradients'));
  it('fuzzy ranks subsequence matches and rejects non-matches', () => {
    expect(fuzzy('aur', 'Aurora Ribbons')).toBeGreaterThan(0);
    expect(fuzzy('zzz', 'Aurora Ribbons')).toBeLessThanOrEqual(0);
  });
});

import { useMemo, useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { actions, coverFile, openComments, usePrefs, useProjects } from '../store';
import { applyFilters, useFilters } from './filters';
import { Inspector } from './Inspector';
import { Icon } from '../components/Icon';
import { Thumb } from '../components/Thumb';
import { Empty, StatusChip, TagChip } from '../components/bits';
import { CATEGORIES, categoryLabel } from '../categories';
import { STATUSES, type Project, type SortMode, type Status, type ViewMode } from '../types';
import { timeAgo } from '../lib/util';

const metaLine = (p: Project) => {
  const c = coverFile(p);
  return c?.w ? `${p.folder} · ${c.w}×${c.h}` : `${p.folder} · ${p.files.length} file${p.files.length === 1 ? '' : 's'}`;
};

interface ViewProps { visible: Project[]; selId: string; select: (id: string) => void; open: (id: string) => void }

function Card({ p, selected, select, open, variant, dragProps }: {
  p: Project; selected: boolean; select: () => void; open: () => void; variant: 'board' | 'gallery'; dragProps?: React.HTMLAttributes<HTMLElement>;
}) {
  const n = openComments(p);
  return (
    <article className="card" data-selected={selected ? '1' : '0'} data-variant={variant} {...dragProps}>
      <div className="card-thumb"><Thumb project={p} /></div>
      <div className="card-body">
        <button type="button" className="card-hit" aria-pressed={selected} onClick={select} onDoubleClick={open}>{p.title}</button>
        <div className="card-meta"><span>{metaLine(p)}</span>{n > 0 && <span className="cm" title={`${n} open comment${n === 1 ? '' : 's'}`}><Icon name="comment" size={11} />{n}</span>}</div>
        {variant === 'gallery' && (
          <div className="card-foot"><StatusChip status={p.status} />{p.tags.slice(0, 2).map((t) => <TagChip key={t} tag={t} />)}</div>
        )}
      </div>
      <Link className="card-open" to={`/studio/p/${p.id}`} aria-label={`Open ${p.title}`}><Icon name="external" size={13} /></Link>
    </article>
  );
}

function BoardView({ visible, selId, select, open }: ViewProps) {
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<Status | null>(null);
  const drop = (status: Status, beforeId?: string) => (e: DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    const id = e.dataTransfer.getData('text/plain') || drag;
    if (id && id !== beforeId) actions.move(id, status, beforeId ?? null);
    setDrag(null); setOver(null);
  };
  return (
    <div className="board">
      {STATUSES.map((s) => {
        const col = visible.filter((p) => p.status === s.id);
        return (
          <section key={s.id} className="col" aria-label={s.label} data-over={over === s.id ? '1' : '0'}
            onDragOver={(e) => { if (drag) { e.preventDefault(); setOver(s.id); } }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
            onDrop={drop(s.id)}>
            <header><i className={`dot dot-${s.id}`} />{s.label}<span>{col.length}</span></header>
            <div className="col-list">
              {col.map((p) => (
                <div key={p.id} onDragOver={(e) => { if (drag) e.preventDefault(); }} onDrop={drop(s.id, p.id)}>
                  <Card p={p} variant="board" selected={selId === p.id} select={() => select(p.id)} open={() => open(p.id)}
                    dragProps={{ draggable: true, 'data-dragging': drag === p.id ? '1' : '0', onDragStart: (e) => { e.dataTransfer.setData('text/plain', p.id); e.dataTransfer.effectAllowed = 'move'; setDrag(p.id); }, onDragEnd: () => { setDrag(null); setOver(null); } } as React.HTMLAttributes<HTMLElement>} />
                </div>
              ))}
              {col.length === 0 && <div className="col-empty">{drag ? 'Drop here' : 'Nothing here yet'}</div>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function GalleryView({ visible, selId, select, open }: ViewProps) {
  return (
    <div className="gallery">
      {visible.map((p) => <Card key={p.id} p={p} variant="gallery" selected={selId === p.id} select={() => select(p.id)} open={() => open(p.id)} />)}
    </div>
  );
}

type Key = 'title' | 'category' | 'folder' | 'status' | 'comments' | 'updated';
function TableView({ visible, selId, select, open }: ViewProps) {
  const [key, setKey] = useState<Key | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);
  const rows = useMemo(() => {
    if (!key) return visible;
    const val = (p: Project) => ({ title: p.title.toLowerCase(), category: categoryLabel(p.category), folder: p.folder, status: STATUSES.findIndex((s) => s.id === p.status), comments: openComments(p), updated: p.updatedAt }[key]);
    return [...visible].sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * dir);
  }, [visible, key, dir]);
  const th = (k: Key, label: string) => (
    <th aria-sort={key === k ? (dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={() => { if (key === k) setDir((d) => (d === 1 ? -1 : 1)); else { setKey(k); setDir(1); } }}>{label}{key === k ? (dir === 1 ? ' ↑' : ' ↓') : ''}</button>
    </th>
  );
  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead><tr>{th('title', 'Project')}{th('category', 'Category')}{th('folder', 'Folder')}{th('status', 'Status')}<th>Tags</th>{th('comments', 'Open comments')}{th('updated', 'Updated')}</tr></thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id} data-selected={selId === p.id ? '1' : '0'} onClick={() => select(p.id)} onDoubleClick={() => open(p.id)}>
              <td><button type="button" className="row-hit" aria-pressed={selId === p.id} onClick={() => select(p.id)}>{p.title}</button></td>
              <td>{categoryLabel(p.category)}</td>
              <td className="mono">{p.folder}</td>
              <td><StatusChip status={p.status} /></td>
              <td><span className="tags">{p.tags.map((t) => <TagChip key={t} tag={t} />)}</span></td>
              <td className="mono">{openComments(p) || '–'}</td>
              <td className="mono dim">{p.updatedAt ? timeAgo(p.updatedAt) : 'unchanged'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const VIEWS: { id: ViewMode; label: string; icon: string }[] = [
  { id: 'board', label: 'Board', icon: 'board' },
  { id: 'gallery', label: 'Gallery', icon: 'grid' },
  { id: 'table', label: 'Table', icon: 'table' },
];

export function Library() {
  const projects = useProjects();
  const prefs = usePrefs();
  const f = useFilters();
  const nav = useNavigate();
  const visible = useMemo(() => applyFilters(projects, f, prefs.sort), [projects, f.folder, f.category, f.tag, f.status, f.q, prefs.sort]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = projects.find((p) => p.id === f.sel);
  const selected = chosen ?? visible.find((p) => p.featured) ?? visible[0];
  const select = (id: string) => f.set({ sel: id });
  const open = (id: string) => nav(`/studio/p/${id}`);
  const filtered = !!(f.folder || f.category || f.tag || f.status || f.q);
  const View = { board: BoardView, gallery: GalleryView, table: TableView }[prefs.view];

  return (
    <div className="lib">
      <section className="lib-main topo" aria-label="Projects">
        <div className="toolbar">
          <div className="seg" role="group" aria-label="View">
            {VIEWS.map((v) => (
              <button key={v.id} type="button" aria-pressed={prefs.view === v.id} onClick={() => actions.setPrefs({ view: v.id })}><Icon name={v.icon} size={14} />{v.label}</button>
            ))}
          </div>
          <Link to="/studio/compare" className="btn ghost"><Icon name="compare" size={14} />Compare</Link>
          <label className="filter"><Icon name="search" size={13} /><input value={f.q} onChange={(e) => f.set({ q: e.target.value })} placeholder="Filter projects" aria-label="Filter projects" /></label>
          <select className="sort-select" aria-label="Sort" value={prefs.sort} onChange={(e) => actions.setPrefs({ sort: e.target.value as SortMode })}>
            <option value="order">Manual order</option><option value="updated">Recently updated</option><option value="name">Name A–Z</option>
          </select>
          {filtered && <span className="count">{visible.length} of {projects.length}</span>}
        </div>
        {filtered && (
          <div className="active-filters">
            {f.folder && <button type="button" className="chip" onClick={() => f.set({ folder: null })}>folder: {f.folder} ×</button>}
            {f.category && <button type="button" className="chip" onClick={() => f.set({ category: null })}>{CATEGORIES.find((c) => c.id === f.category)?.label ?? f.category} ×</button>}
            {f.tag && <button type="button" className="chip" onClick={() => f.set({ tag: null })}>tag: {f.tag} ×</button>}
            {f.status && <button type="button" className="chip" onClick={() => f.set({ status: null })}>{f.status} ×</button>}
            {f.q && <button type="button" className="chip" onClick={() => f.set({ q: null })}>“{f.q}” ×</button>}
          </div>
        )}
        {visible.length === 0 && prefs.view !== 'board'
          ? <Empty title="No projects match" hint="Clear a filter, or create a new project." />
          : <View visible={visible} selId={selected?.id ?? ''} select={select} open={open} />}
      </section>
      <Inspector project={selected} open={!!chosen} onClose={() => f.set({ sel: null })} />
    </div>
  );
}

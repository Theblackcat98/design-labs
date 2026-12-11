import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useMatch } from 'react-router-dom';
import { actions, categoryCounts, openComments, tagCounts, useProjects, useSaveFailed } from '../store';
import { hrefFor, useFilters } from './filters';
import { Icon, Logo } from '../components/Icon';
import { toast } from '../components/Toaster';
import { setUi } from '../lib/ui';
import { download } from '../lib/util';
import { categoryLabel, CATEGORIES } from '../categories';
import { STATUSES, statusLabel } from '../types';

function DataMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const onImport = async (f?: File) => {
    if (!f) return;
    const r = actions.importJson(await f.text());
    toast(r.ok ? 'Imported' : r.error ?? 'Import failed');
  };

  return (
    <div className="menu-wrap" ref={ref}>
      <button type="button" className="icon-btn" aria-label="Data menu" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}><Icon name="dots" /></button>
      {open && (
        <div className="menu" role="menu">
          <button role="menuitem" onClick={() => { setOpen(false); download('design-labs-data.json', actions.exportJson(), 'application/json'); toast('Exported'); }}>Export data</button>
          <button role="menuitem" onClick={() => file.current?.click()}>Import data…</button>
          <button role="menuitem" onClick={() => { setOpen(false); actions.restoreDeleted(); toast('Restored deleted projects'); }}>Restore deleted projects</button>
          <hr />
          <button role="menuitem" className="danger" onClick={() => { setOpen(false); if (confirm('Discard all local edits, comments and new projects?')) { actions.resetAll(); toast('Local data reset'); } }}>Reset local data</button>
        </div>
      )}
      <input ref={file} type="file" accept="application/json" hidden onChange={(e) => { setOpen(false); onImport(e.target.files?.[0]); e.target.value = ''; }} />
    </div>
  );
}

function Topbar({ onMenu, navOpen }: { onMenu: () => void; navOpen: boolean }) {
  const projects = useProjects();
  const f = useFilters();
  const saveFailed = useSaveFailed();
  const m = useMatch('/studio/p/:id');
  const compare = useMatch('/studio/compare');
  const proj = projects.find((p) => p.id === m?.params.id);
  const crumbs = proj ? [categoryLabel(proj.category), proj.title] : compare ? ['compare'] : f.category ? [CATEGORIES.find((c) => c.id === f.category)?.label ?? f.category] : f.folder ? [f.folder] : f.tag ? [`#${f.tag}`]
    : f.status === 'commented' ? ['open comments'] : f.status ? [statusLabel(f.status as 'draft').toLowerCase()] : ['all projects'];

  return (
    <header className="st-top">
      <button type="button" className="icon-btn st-menu" aria-label="Menu" aria-expanded={navOpen} onClick={onMenu}><Icon name="menu" /></button>
      <Link to="/studio" className="brand"><Logo /><span>design-labs</span></Link>
      <div className="crumbs" aria-label="Location"><span>studio</span>{crumbs.map((c, i) => <span key={i}><i>/</i>{c}</span>)}</div>
      <button type="button" className="search-btn" onClick={() => setUi({ palette: true })}>
        <Icon name="search" size={14} /><span>Search</span><kbd>⌘K</kbd>
      </button>
      <div className="sync" data-bad={saveFailed ? '1' : '0'} title={saveFailed ? 'Browser storage is full or blocked' : 'Changes are stored in this browser'}>
        <i />{saveFailed ? 'not saved' : 'saved locally'}
      </div>
      <nav className="mode" aria-label="Mode"><span aria-current="page">Studio</span><Link to="/">Showcase</Link></nav>
      <button type="button" className="btn primary st-new" onClick={() => setUi({ newProject: true })}>New project</button>
      <DataMenu />
    </header>
  );
}

function Sidebar() {
  const projects = useProjects();
  const f = useFilters();
  const categoryCountsById = new Map(categoryCounts(projects));
  const categories = CATEGORIES.map((category) => [category.id, categoryCountsById.get(category.id) ?? 0] as const)
    .filter(([, count]) => count > 0);
  const tags = tagCounts(projects);
  const smart = [
    { id: '', label: 'All projects', n: projects.length },
    ...STATUSES.map((s) => ({ id: s.id, label: s.label, n: projects.filter((p) => p.status === s.id).length })),
    { id: 'commented', label: 'Open comments', n: projects.filter((p) => openComments(p) > 0).length },
  ];
  const selProject = projects.find((p) => p.id === f.sel);
  const activeFolder = f.folder || selProject?.folder || '';
  const activeCategory = f.category || selProject?.category || projects.find((p) => p.folder === activeFolder)?.category || '';
  const noFilter = !f.folder && !f.category && !f.tag;

  return (
    <nav className="st-side" aria-label="Library">
      <h3>Library</h3>
      <ul>
        {smart.map((s) => (
          <li key={s.id || 'all'}>
            <Link to={hrefFor(s.id ? { status: s.id } : {})} aria-current={noFilter && f.status === s.id ? 'true' : undefined}>
              <span>{s.label}</span><em>{s.n}</em>
            </Link>
          </li>
        ))}
      </ul>
      <h3>Categories</h3>
      <ul>
        {categories.map(([category, n]) => (
          <li key={category}>
            <Link to={hrefFor({ category })} aria-current={f.category === category ? 'true' : undefined}>
              <span>{categoryLabel(category)}</span><em>{n}</em>
            </Link>
            {activeCategory === category && (
              <ul className="category-folders">
                {[...new Set(projects.filter((p) => p.category === category).map((p) => p.folder))]
                  .sort((a, b) => a.localeCompare(b))
                  .map((folder) => {
                    const items = projects.filter((p) => p.category === category && p.folder === folder).sort((a, b) => a.order - b.order);
                    return (
                      <li key={folder}>
                        <Link to={hrefFor({ category, folder })} aria-current={f.folder === folder ? 'true' : undefined}>
                          <span>{folder === 'standalone' ? 'Standalone experiments' : folder}</span><em>{items.length}</em>
                        </Link>
                        {activeFolder === folder && (
                          <ul className="kids">
                            {items.map((p) => (
                              <li key={p.id}><Link to={hrefFor({ category, folder, sel: p.id })} aria-current={f.sel === p.id ? 'true' : undefined}>{p.title}</Link></li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <h3 className="only-narrow">Site</h3>
      <Link className="side-link only-narrow" to="/">View the showcase →</Link>
      {tags.length > 0 && (
        <>
          <h3>Tags</h3>
          <div className="side-tags">
            {tags.map(([t, n]) => (
              <Link key={t} to={hrefFor({ tag: t })} className="tag" aria-current={f.tag === t ? 'true' : undefined} title={`${n} project${n === 1 ? '' : 's'}`}>{t}</Link>
            ))}
          </div>
        </>
      )}
    </nav>
  );
}

export function Studio() {
  const [nav, setNav] = useState(false);
  const loc = useLocation();
  useEffect(() => setNav(false), [loc.pathname, loc.search]);
  return (
    <div className="studio" data-nav={nav ? '1' : '0'}>
      <Topbar onMenu={() => setNav((v) => !v)} navOpen={nav} />
      <div className="st-body">
        <Sidebar />
        <main className="st-main"><Outlet /></main>
      </div>
      <button type="button" className="st-scrim" aria-label="Close menu" tabIndex={-1} onClick={() => setNav(false)} />
    </div>
  );
}

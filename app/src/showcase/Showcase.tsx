import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useParams } from 'react-router-dom';
import { actions, coverFile, fileUrl, plateNumber, usePrefs, useProject, useProjects } from '../store';
import { Comments } from '../components/Comments';
import { Icon } from '../components/Icon';
import { Thumb } from '../components/Thumb';
import { FileViewer } from '../components/Viewer';
import { Empty } from '../components/bits';
import { usePinning } from '../lib/pins';
import { useTitle } from '../lib/useTitle';
import { baseName, fmtBytes } from '../lib/util';
import { SITE } from '../site';
import { CATEGORIES, categoryLabel } from '../categories';
import { statusLabel, type Project, type ProjectFile } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

/** drafts stay out of the showcase unless you're curating */
function useShown() {
  const projects = useProjects();
  const { curate } = usePrefs();
  return useMemo(() => projects.filter((p) => curate || p.status !== 'draft').sort((a, b) => a.order - b.order), [projects, curate]);
}

export function ShowcaseLayout() {
  const { curate } = usePrefs();
  const projects = useProjects();
  return (
    <div className="showcase">
      <header className="sc-mast">
        <Link to="/" className="sc-word">design<em>·</em>labs</Link>
        <nav aria-label="Sections">
          <NavLink to="/" end>Index</NavLink>
          <a href="#categories" onClick={(e) => { e.preventDefault(); document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>Categories</a>
          <a href="#folders" onClick={(e) => { e.preventDefault(); document.getElementById('folders')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>Folders</a>
          <Link to="/studio">Studio</Link>
        </nav>
        <label className="curate">
          <span>Curate</span>
          <input type="checkbox" role="switch" checked={curate} onChange={(e) => actions.setPrefs({ curate: e.target.checked })} />
          <i aria-hidden="true" />
        </label>
      </header>
      <Outlet />
      <footer className="sc-foot">
        <span>{SITE.name} · {projects.length} specimens</span>
        <span>Notes and edits are stored in this browser. Open the Studio to organize.</span>
      </footer>
    </div>
  );
}

function PlateMedia({ project, file }: { project: Project; file?: ProjectFile }) {
  const pinning = usePinning();
  if (file) return <FileViewer project={project} file={file} pinning={pinning} />;
  return <div className="sc-media-thumb"><Thumb project={project} /></div>;
}

function defaultFile(p: Project): ProjectFile | undefined {
  return coverFile(p) ?? p.files.find((f) => f.kind === 'yaml' && /onyx/.test(f.path)) ?? p.files.find((f) => f.kind === 'yaml')
    ?? p.files.find((f) => f.kind === 'html') ?? p.files.find((f) => f.kind === 'md') ?? p.files[0];
}

function Caption({ project, all, big }: { project: Project; all: Project[]; big?: boolean }) {
  const cover = coverFile(project);
  return (
    <>
      <figcaption>
        <span className="mono-label">Plate {pad(plateNumber(all, project.id))}</span>
        <span className={big ? 'sc-title big' : 'sc-title'}>{project.title}</span>
        <span className="sc-desc">{project.description}</span>
      </figcaption>
      <div className="sc-meta">
        <span>{cover?.w ? `${project.folder} · ${cover.w}×${cover.h}` : `${project.folder} · ${project.files.length} file${project.files.length === 1 ? '' : 's'}`}</span>
        <span className="sc-status" data-status={project.status}><i />{statusLabel(project.status)}</span>
        <span>{categoryLabel(project.category)}</span>
        {project.tags.length > 0 && <span>{project.tags.join(' · ')}</span>}
      </div>
    </>
  );
}

export function Index() {
  useTitle(`${SITE.name} — specimens`);
  const all = useProjects();
  const shown = useShown();
  const { curate } = usePrefs();
  const pinning = usePinning();
  const [folder, setFolder] = useState('');
  const folders = useMemo(() => {
    const m = new Map<string, number>();
    shown.forEach((p) => m.set(p.folder, (m.get(p.folder) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [shown]);
  useEffect(() => { if (folder && !folders.some(([f]) => f === folder)) setFolder(''); }, [folders, folder]);

  if (shown.length === 0) return <div className="sc-pad"><Empty title="No specimens to show" hint={curate ? 'Create a project in the Studio.' : 'Turn on Curate to see drafts, or publish a project from the Studio.'} /></div>;

  const featured = shown.find((p) => p.featured) ?? shown[0];
  const fFile = coverFile(featured);
  const inFolder = folder ? shown.filter((p) => p.folder === folder) : shown;
  const collections = CATEGORIES.map((category) => ({
    ...category,
    projects: inFolder.filter((p) => p.category === category.id),
  })).filter((category) => category.projects.length > 0);

  return (
    <>
      <div className="sc-top">
        <section className="sc-intro">
          <div className="mono-label">Catalogue № 1 · {shown.length} specimen{shown.length === 1 ? '' : 's'}</div>
          <h1>Specimens <em>from the lab.</em></h1>
          <p>{SITE.tagline}</p>
          <div id="folders" className="sc-folders" role="group" aria-label="Folders">
            <button type="button" aria-pressed={folder === ''} onClick={() => setFolder('')}><span>All</span><em>{shown.length}</em></button>
            {folders.map(([f, n]) => <button key={f} type="button" aria-pressed={folder === f} onClick={() => setFolder(f)}><span>{f}</span><em>{n}</em></button>)}
          </div>
          {curate && <p className="sc-note">Curate mode is on: drafts are visible and you can leave notes in the margin. <Link to="/studio">Open the Studio</Link> to reorder, retag and edit.</p>}
        </section>

        <section className="sc-feature" aria-label="Featured plate">
          <figure>
            <Link to={`/p/${featured.id}`} className="sc-feature-media" aria-label={`Open ${featured.title}`}>
              {fFile ? <FileViewer project={featured} file={fFile} pinning={pinning} /> : <Thumb project={featured} />}
            </Link>
            <Caption project={featured} all={all} big />
          </figure>
          <aside className="sc-margin" aria-label="Marginalia">
            <h2 className="mono-label">Marginalia · {featured.comments.filter((c) => !c.resolved).length}</h2>
            <Comments project={featured} file={fFile} pinning={pinning} readOnly={!curate} placeholder="Add a note…" label="Post" />
            {curate && <Link className="sc-link" to={`/studio/p/${featured.id}`}>Edit details →</Link>}
          </aside>
        </section>
      </div>

      <section className="sc-collections" id="categories" aria-label="Collections by category">
        {collections.map((category) => (
          <section className="sc-collection" id={`category-${category.id}`} key={category.id}>
            <header className="sc-collection-head">
              <span className="mono-label">{category.projects.length} specimen{category.projects.length === 1 ? '' : 's'}</span>
              <div><h2>{category.label}</h2><p>{category.description}</p></div>
              <button type="button" className="mono-label" onClick={() => document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Back to index ↑</button>
            </header>
            <div className="sc-grid">
              {category.projects.map((p) => (
                <Link key={p.id} to={`/p/${p.id}`} className="sc-tile" data-current={p.id === featured.id ? '1' : '0'}>
                  <div className="sc-tile-media"><Thumb project={p} /></div>
                  <span className="mono-label">Plate {pad(plateNumber(all, p.id))}{p.status === 'draft' ? ' · draft' : p.id === featured.id ? ' · featured' : ''}</span>
                  <span className="sc-tile-title">{p.title}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </section>
    </>
  );
}

export function PlatePage() {
  const { id } = useParams();
  const project = useProject(id);
  const all = useProjects();
  const shown = useShown();
  const { curate } = usePrefs();
  const pinning = usePinning();
  const [fileSel, setFileSel] = useState<string | null>(null);
  useTitle(project ? `${project.title} — ${SITE.name}` : SITE.name);
  useEffect(() => { setFileSel(null); pinning.setActive(null); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!project) return <div className="sc-pad"><Empty title="Plate not found" hint="It may have been removed." /></div>;
  const file = project.files.find((f) => f.path === fileSel) ?? defaultFile(project);
  const i = shown.findIndex((p) => p.id === project.id);
  const prev = i > 0 ? shown[i - 1] : undefined;
  const next = i >= 0 && i < shown.length - 1 ? shown[i + 1] : undefined;
  const mediaFile = file && file.kind !== 'py' && file.kind !== 'text' ? file : file;

  return (
    <div className="sc-plate">
      <Link to="/" className="sc-back"><Icon name="left" size={14} />Index</Link>
      <div className="sc-plate-grid">
        <figure className="sc-plate-fig">
          <div className="sc-plate-media" data-kind={mediaFile?.kind ?? 'none'}><PlateMedia project={project} file={mediaFile} /></div>
          <Caption project={project} all={all} big />
        </figure>
        <aside className="sc-plate-side">
          <section aria-label="Marginalia">
            <h2 className="mono-label">Marginalia · {project.comments.filter((c) => !c.resolved).length}</h2>
            <Comments project={project} file={file?.kind === 'image' ? file : null} pinning={pinning} readOnly={!curate} placeholder="Add a note…" label="Post" />
          </section>
          <section aria-label="Files">
            <h2 className="mono-label">Files · {project.files.length}</h2>
            <ul className="sc-files">
              {project.files.map((f) => (
                <li key={f.path}>
                  <button type="button" aria-current={file?.path === f.path ? 'true' : undefined} onClick={() => setFileSel(f.path)}>{baseName(f.path)}<em>{fmtBytes(f.bytes)}</em></button>
                  {!f.user && <a href={fileUrl(f.path)} download aria-label={`Download ${baseName(f.path)}`}><Icon name="download" size={13} /></a>}
                </li>
              ))}
            </ul>
          </section>
          {curate && <Link className="sc-link" to={`/studio/p/${project.id}`}>Edit in Studio →</Link>}
        </aside>
      </div>
      <nav className="sc-pn" aria-label="Plates">
        {prev ? <Link to={`/p/${prev.id}`} rel="prev"><span className="mono-label">← Plate {pad(plateNumber(all, prev.id))}</span>{prev.title}</Link> : <span />}
        {next ? <Link to={`/p/${next.id}`} rel="next" className="r"><span className="mono-label">Plate {pad(plateNumber(all, next.id))} →</span>{next.title}</Link> : <span />}
      </nav>
    </div>
  );
}

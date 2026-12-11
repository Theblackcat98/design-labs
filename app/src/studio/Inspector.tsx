import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { actions, coverFile, fileUrl, folderCounts, openComments, useProjects } from '../store';
import { useFilters } from './filters';
import { Comments } from '../components/Comments';
import { EditableText, TagEditor } from '../components/Editable';
import { Icon } from '../components/Icon';
import { Thumb } from '../components/Thumb';
import { FileViewer } from '../components/Viewer';
import { Empty } from '../components/bits';
import { toast } from '../components/Toaster';
import { usePinning } from '../lib/pins';
import { baseName, fmtBytes } from '../lib/util';
import { CATEGORIES } from '../categories';
import { STATUSES, type Category, type Project, type Status } from '../types';

export function Inspector({ project, open, onClose }: { project?: Project; open: boolean; onClose: () => void }) {
  const projects = useProjects();
  const nav = useNavigate();
  const f = useFilters();
  const pinning = usePinning();
  const [tab, setTab] = useState<'comments' | 'files'>('comments');
  useEffect(() => { pinning.setPending(null); pinning.setPinMode(false); pinning.setActive(null); }, [project?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!project) return <aside className="inspector" data-open={open ? '1' : '0'}><Empty title="Nothing selected" hint="Pick a project to inspect it." /></aside>;
  const cover = coverFile(project);
  const folders = folderCounts(projects).map(([x]) => x);
  const n = openComments(project);

  return (
    <aside className="inspector" data-open={open ? '1' : '0'} aria-label={`Inspector: ${project.title}`}>
      <button type="button" className="icon-btn insp-close" aria-label="Close inspector" onClick={onClose}><Icon name="x" /></button>
      <div className="insp-head">
        <EditableText className="insp-title" value={project.title} label="Project title" onCommit={(v) => v && actions.update(project.id, { title: v })} />
        <label className="status-select" data-status={project.status}>
          <i /><select aria-label="Status" value={project.status} onChange={(e) => actions.setStatus(project.id, e.target.value as Status)}>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select><Icon name="down" size={12} />
        </label>
      </div>

      <div className="insp-preview">
        {cover ? <FileViewer project={project} file={cover} pinning={pinning} bare /> : <Thumb project={project} />}
      </div>

      <EditableText multiline className="insp-desc" value={project.description} label="Description" placeholder="Add a description…" onCommit={(v) => actions.update(project.id, { description: v })} />

      <dl className="props">
        <dt>folder</dt>
        <dd>
          <input list="insp-folders" aria-label="Folder" defaultValue={project.folder} key={project.folder}
            onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== project.folder) actions.update(project.id, { folder: v }); else e.target.value = project.folder; }} />
          <datalist id="insp-folders">{folders.map((x) => <option key={x} value={x} />)}</datalist>
        </dd>
        <dt>category</dt>
        <dd>
          <select aria-label="Category" value={project.category} onChange={(e) => actions.update(project.id, { category: e.target.value as Category })}>
            {CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
          </select>
        </dd>
        <dt>tags</dt>
        <dd><TagEditor tags={project.tags} onAdd={(t) => actions.addTag(project.id, t)} onRemove={(t) => actions.removeTag(project.id, t)} onPick={(t) => f.set({ tag: t })} /></dd>
        <dt>showcase</dt>
        <dd>
          <label className="switch">
            <input type="checkbox" role="switch" checked={project.featured} onChange={(e) => { actions.setFeatured(project.id, e.target.checked); toast(e.target.checked ? 'Featured in the showcase' : 'Unfeatured'); }} />
            <span aria-hidden="true" /> Feature on the index
          </label>
        </dd>
      </dl>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'comments'} onClick={() => setTab('comments')}>Comments{n > 0 ? ` · ${n}` : ''}</button>
        <button type="button" role="tab" aria-selected={tab === 'files'} onClick={() => setTab('files')}>Files · {project.files.length}</button>
      </div>

      {tab === 'comments'
        ? <Comments project={project} file={cover} pinning={pinning} />
        : (
          <ul className="file-list">
            {project.files.map((file) => (
              <li key={file.path}>
                <Link to={`/studio/p/${project.id}?file=${encodeURIComponent(file.path)}`}><Icon name={file.kind === 'image' ? 'eye' : 'file'} size={13} /><span>{baseName(file.path)}</span><em>{fmtBytes(file.bytes)}</em></Link>
                {file.kind === 'image' && <a href={fileUrl(file.path)} download aria-label={`Download ${baseName(file.path)}`}><Icon name="download" size={13} /></a>}
              </li>
            ))}
            {project.files.length === 0 && <li className="file-none">No files yet. Open the editor to add one.</li>}
          </ul>
        )}

      <div className="insp-foot">
        <Link to={`/studio/p/${project.id}`} className="btn primary">Open editor</Link>
        <Link to={`/p/${project.id}`} className="btn">In showcase</Link>
        <button type="button" className="icon-btn danger" aria-label={`Delete ${project.title}`} title="Delete project"
          onClick={() => { if (confirm(`Delete “${project.title}” from the app? Its repo files are not touched, and you can restore it from the ⋯ menu.`)) { actions.remove(project.id); toast('Deleted'); nav('/studio'); } }}>
          <Icon name="trash" />
        </button>
      </div>
    </aside>
  );
}

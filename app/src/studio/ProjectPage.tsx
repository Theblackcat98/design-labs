import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { actions, fileUrl, useEdits, useFileText, useProject } from '../store';
import { Comments } from '../components/Comments';
import { EditableText } from '../components/Editable';
import { Icon } from '../components/Icon';
import { FileViewer } from '../components/Viewer';
import { Empty } from '../components/bits';
import { toast } from '../components/Toaster';
import { usePinning } from '../lib/pins';
import { baseName, download, fmtBytes } from '../lib/util';
import { STATUSES, type Status } from '../types';

type Mode = 'preview' | 'edit' | 'split';

export function ProjectPage() {
  const { id } = useParams();
  const project = useProject(id);
  const [sp, setSp] = useSearchParams();
  const pinning = usePinning();
  const edits = useEdits();
  const [mode, setMode] = useState<Mode>('preview');
  const [draft, setDraft] = useState<string | null>(null);
  const [newName, setNewName] = useState('');

  const wanted = sp.get('file');
  const file = project?.files.find((f) => f.path === wanted) ?? project?.files.find((f) => f.path === project.cover) ?? project?.files[0];
  const { text, edited } = useFileText(project?.id ?? '', file);
  const dirty = draft !== null && draft !== (text ?? '');
  const editable = !!file && file.kind !== 'image';
  const splittable = file?.kind === 'md' || file?.kind === 'html' || file?.kind === 'yaml';

  useEffect(() => { setDraft(null); pinning.setPending(null); pinning.setPinMode(false); }, [file?.path]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    if (!project || !file || draft === null) return;
    actions.saveEdit(project.id, file.path, draft);
    setDraft(null);
    toast(`Saved ${baseName(file.path)}`);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!project) return <Empty title="Project not found" hint="It may have been deleted. Restore it from the ⋯ menu." />;

  const pick = (path: string) => {
    if (dirty && !confirm('Discard unsaved changes to this file?')) return;
    setSp({ file: path }, { replace: true });
  };
  const addFile = (e: FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    const path = actions.addFile(project.id, name, name.endsWith('.md') ? `# ${project.title}\n\n` : '');
    if (!path) { toast('A file with that name already exists'); return; }
    setNewName(''); setMode('edit'); setSp({ file: path }, { replace: true });
  };
  const value = draft ?? text ?? '';

  return (
    <div className="pp">
      <header className="pp-head">
        <Link to={`/studio?sel=${encodeURIComponent(project.id)}`} className="btn ghost"><Icon name="left" size={14} />Library</Link>
        <EditableText className="pp-title" value={project.title} label="Project title" onCommit={(v) => v && actions.update(project.id, { title: v })} />
        <label className="status-select" data-status={project.status}>
          <i /><select aria-label="Status" value={project.status} onChange={(e) => actions.setStatus(project.id, e.target.value as Status)}>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select><Icon name="down" size={12} />
        </label>
        <Link to={`/p/${project.id}`} className="btn ghost">View in showcase<Icon name="external" size={13} /></Link>
      </header>

      <div className="pp-body">
        <nav className="pp-files" aria-label="Files">
          <h3>Files</h3>
          <ul>
            {project.files.map((f) => (
              <li key={f.path}>
                <button type="button" aria-current={file?.path === f.path ? 'true' : undefined} onClick={() => pick(f.path)}>
                  <Icon name={f.kind === 'image' ? 'eye' : 'file'} size={13} /><span>{baseName(f.path)}</span>
                  {edits[`${project.id}::${f.path}`] !== undefined && <b className="edited" title="Edited in this browser">●</b>}
                </button>
                {f.user && <button type="button" className="icon-btn" aria-label={`Remove ${baseName(f.path)}`} onClick={() => { if (confirm(`Remove ${baseName(f.path)}?`)) actions.removeFile(project.id, f.path); }}><Icon name="x" size={12} /></button>}
              </li>
            ))}
          </ul>
          <form onSubmit={addFile} className="new-file">
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="new-file.md" aria-label="New file name" />
            <button type="submit" className="icon-btn" aria-label="Add file" disabled={!newName.trim()}><Icon name="plus" /></button>
          </form>
        </nav>

        <section className="pp-main" aria-label="Viewer and editor">
          {!file ? (
            <Empty title="No files yet" hint="Add a Markdown, YAML, HTML or Python file from the sidebar." />
          ) : (
            <>
              <div className="pp-bar">
                <code>{file.path}</code>
                <span className="dim">{fmtBytes(file.bytes)}</span>
                {(edited || dirty) && <span className="badge">{dirty ? 'unsaved' : 'edited'}</span>}
                <span className="grow" />
                {editable && (
                  <div className="seg" role="group" aria-label="Mode">
                    <button type="button" aria-pressed={mode === 'preview'} onClick={() => setMode('preview')}>{file.kind === 'py' || file.kind === 'text' ? 'Read' : 'Preview'}</button>
                    <button type="button" aria-pressed={mode === 'edit'} onClick={() => setMode('edit')}>Edit</button>
                    {splittable && <button type="button" aria-pressed={mode === 'split'} onClick={() => setMode('split')} className="seg-split">Split</button>}
                  </div>
                )}
                {editable && <button type="button" className="btn" disabled={!dirty} onClick={save}><Icon name="save" size={14} />Save</button>}
                {editable && edited && !dirty && <button type="button" className="btn ghost" onClick={() => { actions.resetEdit(project.id, file.path); toast('Reverted to the repo version'); }}><Icon name="reset" size={14} />Revert</button>}
                {editable && dirty && <button type="button" className="btn ghost" onClick={() => setDraft(null)}>Discard</button>}
                {file.kind === 'image'
                  ? <a className="icon-btn" href={fileUrl(file.path)} download aria-label="Download file" title="Download"><Icon name="download" size={15} /></a>
                  : <button type="button" className="icon-btn" aria-label="Download file" title="Download" onClick={() => download(baseName(file.path), value)}><Icon name="download" size={15} /></button>}
              </div>
              <div className="pp-stage" data-mode={editable ? mode : 'preview'}>
                {(mode !== 'preview' && editable) && (
                  <textarea className="editor" aria-label={`Edit ${baseName(file.path)}`} spellCheck={false} value={value} onChange={(e) => setDraft(e.target.value)} />
                )}
                {(mode !== 'edit' || !editable) && (
                  <div className="pp-view"><FileViewer project={project} file={file} draft={draft ?? undefined} pinning={pinning} /></div>
                )}
              </div>
            </>
          )}
        </section>

        <aside className="pp-side" aria-label="Comments">
          <h3>Comments</h3>
          <Comments project={project} file={file} pinning={pinning} />
        </aside>
      </div>
    </div>
  );
}

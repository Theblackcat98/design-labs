import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { actions, folderCounts, useProjects } from '../store';
import { setUi, useUi } from '../lib/ui';
import { Modal } from './Modal';
import { toast } from './Toaster';

export function NewProjectDialog() {
  const { newProject } = useUi();
  if (!newProject) return null;
  return <NewProjectForm />;
}

function NewProjectForm() {
  const projects = useProjects();
  const nav = useNavigate();
  const folders = folderCounts(projects).map(([f]) => f);
  const [title, setTitle] = useState('');
  const [folder, setFolder] = useState(folders[0] ?? 'unsorted');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const close = () => setUi({ newProject: false });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const id = actions.create({ title, folder, description, tags: tags.split(',').map((t) => t.trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean) });
    close();
    toast(`Created “${title.trim()}”`);
    nav(`/studio?sel=${encodeURIComponent(id)}`);
  };

  return (
    <Modal title="New project" onClose={close}>
      <form className="form" onSubmit={submit}>
        <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Dusk Gradients" required /></label>
        <label>Folder
          <input value={folder} onChange={(e) => setFolder(e.target.value)} list="folder-options" placeholder="unsorted" />
          <datalist id="folder-options">{folders.map((f) => <option key={f} value={f} />)}</datalist>
        </label>
        <label>Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="What is this?" /></label>
        <label>Tags<input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="comma, separated" /></label>
        <div className="form-actions">
          <button type="button" className="btn" onClick={close}>Cancel</button>
          <button type="submit" className="btn primary" disabled={!title.trim()}>Create project</button>
        </div>
      </form>
    </Modal>
  );
}

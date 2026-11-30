import { useSearchParams } from 'react-router-dom';
import { useProjects } from '../store';
import { FileViewer } from '../components/Viewer';
import { Empty } from '../components/bits';
import { baseName } from '../lib/util';
import type { Project } from '../types';

function Pane({ side, projects, params, setParams }: { side: 'a' | 'b'; projects: Project[]; params: URLSearchParams; setParams: (n: URLSearchParams) => void }) {
  const fallback = projects[side === 'a' ? 0 : 1] ?? projects[0];
  const project = projects.find((p) => p.id === params.get(side)) ?? fallback;
  const file = project?.files.find((f) => f.path === params.get(`${side}f`)) ?? project?.files.find((f) => f.path === project.cover) ?? project?.files[0];
  const set = (k: string, v: string) => { const n = new URLSearchParams(params); n.set(k, v); if (k === side) n.delete(`${side}f`); setParams(n); };
  if (!project) return null;
  return (
    <section className="cmp-pane" aria-label={`Side ${side.toUpperCase()}`}>
      <div className="cmp-pick">
        <select aria-label={`Project ${side.toUpperCase()}`} value={project.id} onChange={(e) => set(side, e.target.value)}>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <select aria-label={`File ${side.toUpperCase()}`} value={file?.path ?? ''} onChange={(e) => set(`${side}f`, e.target.value)}>
          {project.files.map((f) => <option key={f.path} value={f.path}>{baseName(f.path)}</option>)}
        </select>
      </div>
      <div className="cmp-view">{file ? <FileViewer project={project} file={file} /> : <Empty title="No files" />}</div>
    </section>
  );
}

export function Compare() {
  const projects = useProjects();
  const [params, setParams] = useSearchParams();
  if (projects.length < 1) return <Empty title="Nothing to compare" hint="Create a project first." />;
  return (
    <div className="cmp">
      <header><h1>Compare</h1><p>Two projects side by side. Pick any file: wallpapers, palettes, docs or live HTML.</p></header>
      <div className="cmp-grid">
        <Pane side="a" projects={projects} params={params} setParams={(n) => setParams(n, { replace: true })} />
        <Pane side="b" projects={projects} params={params} setParams={(n) => setParams(n, { replace: true })} />
      </div>
    </div>
  );
}

import { useMemo, type MouseEvent } from 'react';
import { fileUrl, useFileText } from '../store';
import { parsePalette, inkOn, renderMarkdown } from '../lib/content';
import { pinNumbers, type Pinning } from '../lib/pins';
import type { Project, ProjectFile } from '../types';
import { baseName } from '../lib/util';

export type ViewerMode = 'preview' | 'source';

export function CodeView({ text }: { text: string }) {
  const lines = useMemo(() => text.split('\n'), [text]);
  return (
    <pre className="code" tabIndex={0} aria-label="Source">
      {lines.map((l, i) => <span key={i} className="ln" data-n={i + 1}>{l || ' '}{'\n'}</span>)}
    </pre>
  );
}

export function PaletteView({ text }: { text: string }) {
  const pal = useMemo(() => parsePalette(text), [text]);
  const groups = useMemo(() => {
    const m = new Map<string, typeof pal.swatches>();
    pal.swatches.forEach((s) => (m.get(s.group || 'Colors') ?? m.set(s.group || 'Colors', []).get(s.group || 'Colors')!).push(s));
    return [...m.entries()];
  }, [pal]);
  if (!pal.swatches.length) return <CodeView text={text} />;
  return (
    <div className="palette">
      {(pal.name || pal.description) && (
        <header><b>{pal.name}</b>{pal.description && <p>{pal.description}</p>}</header>
      )}
      {groups.map(([g, list]) => (
        <section key={g}>
          <h4>{g}</h4>
          <div className="sw-grid">
            {list.map((s) => (
              <div key={s.key} className="sw" style={{ background: s.hex, color: inkOn(s.hex) }}>
                <span>{s.key}</span><code>{s.hex}</code>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

interface Props {
  project: Project;
  file: ProjectFile;
  mode?: ViewerMode;
  /** override the text shown (e.g. a live editor draft) */
  draft?: string;
  pinning?: Pinning;
  bare?: boolean;
}

export function FileViewer({ project, file, mode = 'preview', draft, pinning, bare }: Props) {
  const { text: stored, loading, error } = useFileText(project.id, file);
  const text = draft ?? stored;

  if (file.kind === 'image') return <ImageView project={project} file={file} pinning={pinning} bare={bare} />;
  if (error) return <div className="vw-msg">Couldn’t load {baseName(file.path)} ({error}).</div>;
  if (loading || text === null) return <div className="vw-msg">Loading {baseName(file.path)}…</div>;

  if (mode === 'source' || file.kind === 'py' || file.kind === 'text') return <CodeView text={text} />;
  if (file.kind === 'md') return <article className="md" dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />;
  if (file.kind === 'yaml') return <PaletteView text={text} />;
  return <iframe className="vw-frame-html" title={baseName(file.path)} sandbox="allow-scripts" srcDoc={text} />;
}

function ImageView({ project, file, pinning, bare }: { project: Project; file: ProjectFile; pinning?: Pinning; bare?: boolean }) {
  const nums = pinNumbers(project);
  const pins = project.comments.filter((c) => c.pin && c.pin.file === file.path);
  const place = (e: MouseEvent<HTMLDivElement>) => {
    if (!pinning?.pinMode) return;
    const r = e.currentTarget.getBoundingClientRect();
    pinning.setPending({ file: file.path, x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) });
  };
  return (
    <div className={`vw-image${bare ? ' bare' : ''}`}>
      <div className="vw-stage" data-pinning={pinning?.pinMode ? '1' : '0'} onClick={place}>
        <img src={fileUrl(file.path)} alt={`${project.title} — ${baseName(file.path)}`} draggable={false} width={file.w} height={file.h} />
        {pins.map((c) => (
          <button
            key={c.id} type="button" className="pin" data-resolved={c.resolved ? '1' : '0'} data-active={pinning?.active === c.id ? '1' : '0'}
            style={{ left: `${c.pin!.x * 100}%`, top: `${c.pin!.y * 100}%` }}
            aria-label={`Comment ${nums.get(c.id)}: ${c.text}`}
            onClick={(e) => { e.stopPropagation(); pinning?.setActive(c.id); }}
          >{nums.get(c.id)}</button>
        ))}
        {pinning?.pending && pinning.pending.file === file.path && (
          <span className="pin draft" style={{ left: `${pinning.pending.x * 100}%`, top: `${pinning.pending.y * 100}%` }}>+</span>
        )}
      </div>
    </div>
  );
}

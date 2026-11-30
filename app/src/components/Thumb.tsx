import { coverFile, fileUrl, useFileText } from '../store';
import { parsePalette } from '../lib/content';
import type { Project } from '../types';

function SkinThumb({ project }: { project: Project }) {
  const yaml = project.files.find((f) => /onyx/.test(f.path) && f.kind === 'yaml') ?? project.files.find((f) => f.kind === 'yaml');
  const { text } = useFileText(project.id, yaml);
  const sw = text ? parsePalette(text).swatches : [];
  const pick = (k: string) => sw.find((s) => s.key === k)?.hex;
  const bg = pick('background') ?? '#111216';
  const dots = ['ui_primary', 'ui_ok', 'ui_warn', 'ui_error', 'ui_label'].map(pick).filter(Boolean) as string[];
  const fallback = ['#8AB4F8', '#6DD58C', '#FDD663', '#F28B82', '#A8C7FA'];
  return (
    <div className="thumb thumb-skin" style={{ background: bg }}>
      <div className="dots">{(dots.length ? dots : fallback).map((c, i) => <i key={i} style={{ background: c }} />)}</div>
      <code>{`background ${bg}`}</code>
    </div>
  );
}

export function Thumb({ project }: { project: Project }) {
  const cover = coverFile(project);
  if (cover) return <img className="thumb thumb-img" src={fileUrl(cover.path)} alt="" loading="lazy" draggable={false} />;
  if (project.files.some((f) => f.kind === 'yaml')) return <SkinThumb project={project} />;
  if (project.files.some((f) => f.kind === 'html')) {
    return (
      <div className="thumb thumb-kit" aria-hidden="true">
        <div className="mini-dock"><i className="on" /><i /><i /><i className="hot" /></div>
      </div>
    );
  }
  return <div className="thumb thumb-mono" aria-hidden="true"><span>{project.title.slice(0, 1).toUpperCase()}</span></div>;
}

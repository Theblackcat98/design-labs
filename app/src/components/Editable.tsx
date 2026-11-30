import { useEffect, useState, type KeyboardEvent } from 'react';
import { TagChip } from './bits';

export function EditableText({ value, onCommit, multiline, className, label, placeholder }: {
  value: string; onCommit: (v: string) => void; multiline?: boolean; className?: string; label: string; placeholder?: string;
}) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const commit = () => { const t = v.trim(); if (t !== value) onCommit(t); else setV(value); };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { setV(value); (e.target as HTMLElement).blur(); }
    else if (e.key === 'Enter' && !multiline) { (e.target as HTMLElement).blur(); }
  };
  return multiline
    ? <textarea className={className} aria-label={label} placeholder={placeholder} value={v} rows={3} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={onKey} />
    : <input className={className} aria-label={label} placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={onKey} />;
}

export function TagEditor({ tags, onAdd, onRemove, onPick }: { tags: string[]; onAdd: (t: string) => void; onRemove: (t: string) => void; onPick?: (t: string) => void }) {
  const [v, setV] = useState('');
  const add = () => { if (v.trim()) { onAdd(v); setV(''); } };
  return (
    <div className="tag-editor">
      {tags.map((t) => <TagChip key={t} tag={t} onRemove={() => onRemove(t)} onClick={onPick ? () => onPick(t) : undefined} />)}
      <input
        value={v} aria-label="Add tag" placeholder="add tag" onChange={(e) => setV(e.target.value)} onBlur={add}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } else if (e.key === 'Backspace' && !v && tags.length) onRemove(tags[tags.length - 1]); }}
      />
    </div>
  );
}

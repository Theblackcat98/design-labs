import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { actions } from '../store';
import { pinNumbers, type Pinning } from '../lib/pins';
import { timeAgo } from '../lib/util';
import type { Project, ProjectFile } from '../types';
import { Icon } from './Icon';

interface Props {
  project: Project;
  /** image currently shown; enables pinning */
  file?: ProjectFile | null;
  pinning: Pinning;
  placeholder?: string;
  label?: string;
  readOnly?: boolean;
}

export function Comments({ project, file, pinning, placeholder = 'Add a comment…', label = 'Comment', readOnly }: Props) {
  const [text, setText] = useState('');
  const [showResolved, setShowResolved] = useState(false);
  const nums = pinNumbers(project);
  const open = project.comments.filter((c) => !c.resolved);
  const resolved = project.comments.filter((c) => c.resolved);
  const canPin = file?.kind === 'image';
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!pinning.active) return;
    listRef.current?.querySelector(`#c-${CSS.escape(pinning.active)}`)?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [pinning.active]);

  useEffect(() => { if (!canPin) { pinning.setPinMode(false); pinning.setPending(null); } }, [canPin]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!text.trim()) return;
    actions.addComment(project.id, text, pinning.pending ?? undefined);
    setText(''); pinning.setPending(null); pinning.setPinMode(false);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(); };

  const item = (c: Project['comments'][number]) => {
    const n = nums.get(c.id);
    return (
      <li key={c.id} id={`c-${c.id}`} className="c-item" data-active={pinning.active === c.id ? '1' : '0'} data-resolved={c.resolved ? '1' : '0'}>
        <button type="button" className={`c-num${n ? ' pinned' : ''}`} onClick={() => pinning.setActive(c.id)} aria-label={n ? `Pin ${n}` : 'Comment'}>
          {n ?? <Icon name="comment" size={11} />}
        </button>
        <div className="c-body">
          <div className="c-meta"><b>You</b><time dateTime={new Date(c.at).toISOString()}>{timeAgo(c.at)}</time></div>
          <p>{c.text}</p>
          {!readOnly && (
            <div className="c-actions">
              <button type="button" onClick={() => actions.toggleResolved(project.id, c.id)}>{c.resolved ? 'Reopen' : 'Resolve'}</button>
              <button type="button" onClick={() => actions.deleteComment(project.id, c.id)}>Delete</button>
            </div>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="comments">
      {open.length === 0 && resolved.length === 0 && <p className="c-empty">{readOnly ? 'No notes yet.' : <>No comments yet.{canPin && ' Drop a pin on the image to point at something.'}</>}</p>}
      <ul className="c-list" ref={listRef}>{open.map(item)}</ul>
      {resolved.length > 0 && (
        <>
          <button type="button" className="c-toggle" onClick={() => setShowResolved((v) => !v)}>
            {showResolved ? 'Hide' : 'Show'} resolved ({resolved.length})
          </button>
          {showResolved && <ul className="c-list">{resolved.map(item)}</ul>}
        </>
      )}
      {!readOnly && <form className="c-form" onSubmit={submit}>
        <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} placeholder={placeholder} rows={2} aria-label="New comment" />
        <div className="c-form-row">
          {canPin && (
            <button type="button" className="c-pin" data-on={pinning.pinMode || pinning.pending ? '1' : '0'}
              onClick={() => { const on = !pinning.pinMode; pinning.setPinMode(on); if (!on) pinning.setPending(null); }}>
              <Icon name="pin" size={13} />
              {pinning.pending ? `Pinned ${Math.round(pinning.pending.x * 100)}, ${Math.round(pinning.pending.y * 100)}` : pinning.pinMode ? 'Click the image…' : 'Pin'}
            </button>
          )}
          <button type="submit" className="c-send" disabled={!text.trim()}>{label}</button>
        </div>
      </form>}
    </div>
  );
}

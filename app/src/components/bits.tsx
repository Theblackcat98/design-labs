import type { Status } from '../types';
import { statusLabel } from '../types';

export const StatusChip = ({ status }: { status: Status }) => (
  <span className={`status status-${status}`}><i />{statusLabel(status)}</span>
);

export const TagChip = ({ tag, onClick, onRemove }: { tag: string; onClick?: () => void; onRemove?: () => void }) => (
  <span className="tag">
    {onClick ? <button type="button" onClick={onClick}>{tag}</button> : tag}
    {onRemove && <button type="button" className="tag-x" aria-label={`Remove tag ${tag}`} onClick={onRemove}>×</button>}
  </span>
);

export const Empty = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="empty"><b>{title}</b>{hint && <span>{hint}</span>}</div>
);

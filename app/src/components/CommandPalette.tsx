import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { actions, useProjects } from '../store';
import { setUi, useUi } from '../lib/ui';
import { download, fuzzy } from '../lib/util';
import { Icon } from './Icon';
import { toast } from './Toaster';

interface Cmd { id: string; label: string; hint: string; icon: string; run: () => void }

export function CommandPalette() {
  const { palette } = useUi();
  return palette ? <Palette /> : null;
}

function Palette() {
  const projects = useProjects();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const close = () => setUi({ palette: false });

  const cmds = useMemo<Cmd[]>(() => {
    const go = (to: string) => () => { close(); nav(to); };
    const actionsList: Cmd[] = [
      { id: 'new', label: 'New project', hint: 'N', icon: 'plus', run: () => { close(); setUi({ newProject: true }); } },
      { id: 'studio', label: 'Open Studio', hint: 'view', icon: 'board', run: go('/studio') },
      { id: 'showcase', label: 'Open Showcase', hint: 'view', icon: 'eye', run: go('/') },
      { id: 'board', label: 'Studio: board view', hint: 'view', icon: 'board', run: () => { actions.setPrefs({ view: 'board' }); go('/studio')(); } },
      { id: 'gallery', label: 'Studio: gallery view', hint: 'view', icon: 'grid', run: () => { actions.setPrefs({ view: 'gallery' }); go('/studio')(); } },
      { id: 'table', label: 'Studio: table view', hint: 'view', icon: 'table', run: () => { actions.setPrefs({ view: 'table' }); go('/studio')(); } },
      { id: 'compare', label: 'Compare projects', hint: 'view', icon: 'compare', run: go('/studio/compare') },
      { id: 'export', label: 'Export data (JSON)', hint: 'file', icon: 'download', run: () => { close(); download('design-labs-data.json', actions.exportJson(), 'application/json'); toast('Exported'); } },
    ];
    const projectCmds: Cmd[] = projects.map((p) => ({
      id: `p:${p.id}`, label: p.title, hint: p.folder, icon: 'folder', run: go(`/studio?sel=${encodeURIComponent(p.id)}`),
    }));
    return [...projectCmds, ...actionsList];
  }, [projects, nav]); // eslint-disable-line react-hooks/exhaustive-deps

  const results = useMemo(
    () => cmds.map((c) => ({ c, s: fuzzy(q, `${c.label} ${c.hint}`) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 12).map((x) => x.c),
    [cmds, q],
  );

  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => { setI(0); }, [q]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setI((v) => Math.min(results.length - 1, v + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setI((v) => Math.max(0, v - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); results[i]?.run(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  };

  return (
    <div className="modal-scrim pal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="pal" role="dialog" aria-modal="true" aria-label="Command palette" onKeyDown={onKey}>
        <div className="pal-input">
          <Icon name="search" />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Jump to a project or run a command…" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-activedescendant={results[i] ? `pal-${results[i].id}` : undefined} />
          <kbd>esc</kbd>
        </div>
        <ul id="pal-list" role="listbox">
          {results.map((c, n) => (
            <li key={c.id} id={`pal-${c.id}`} role="option" aria-selected={n === i} data-on={n === i ? '1' : '0'} onMouseMove={() => setI(n)} onClick={() => c.run()}>
              <Icon name={c.icon} size={14} /><span>{c.label}</span><em>{c.hint}</em>
            </li>
          ))}
          {results.length === 0 && <li className="pal-none">Nothing matches “{q}”.</li>}
        </ul>
      </div>
    </div>
  );
}

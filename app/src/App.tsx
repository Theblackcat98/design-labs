import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CommandPalette } from './components/CommandPalette';
import { NewProjectDialog } from './components/Dialogs';
import { Toaster } from './components/Toaster';
import { Compare } from './studio/Compare';
import { Library } from './studio/Library';
import { ProjectPage } from './studio/ProjectPage';
import { Studio } from './studio/Studio';
import { Index, PlatePage, ShowcaseLayout } from './showcase/Showcase';
import { setUi } from './lib/ui';
import { useTitle } from './lib/useTitle';

function StudioTitle() { useTitle('Studio — design-labs'); return null; }

function Hotkeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setUi({ palette: true }); }
      else if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'n' && !document.querySelector('[role=dialog]')) { e.preventDefault(); setUi({ newProject: true }); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return null;
}

export default function App() {
  return (
    <HashRouter>
      <Hotkeys />
      <Routes>
        <Route element={<ShowcaseLayout />}>
          <Route index element={<Index />} />
          <Route path="p/:id" element={<PlatePage />} />
        </Route>
        <Route path="studio" element={<><StudioTitle /><Studio /></>}>
          <Route index element={<Library />} />
          <Route path="p/:id" element={<ProjectPage />} />
          <Route path="compare" element={<Compare />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <CommandPalette />
      <NewProjectDialog />
      <Toaster />
    </HashRouter>
  );
}

import { useSyncExternalStore } from 'react';

interface UI { palette: boolean; newProject: boolean }
let ui: UI = { palette: false, newProject: false };
const listeners = new Set<() => void>();

export const setUi = (p: Partial<UI>) => { ui = { ...ui, ...p }; listeners.forEach((l) => l()); };
export const useUi = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => ui);

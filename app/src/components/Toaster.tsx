import { useEffect, useState } from 'react';

type Listener = (msg: string) => void;
const listeners = new Set<Listener>();
export const toast = (msg: string) => listeners.forEach((l) => l(msg));

export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const l: Listener = (m) => { setMsg(m); clearTimeout(t); t = setTimeout(() => setMsg(null), 2400); };
    listeners.add(l);
    return () => { listeners.delete(l); clearTimeout(t); };
  }, []);
  return <div className="toast" role="status" aria-live="polite" data-show={msg ? '1' : '0'}>{msg}</div>;
}

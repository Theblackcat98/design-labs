'use client';

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';

interface ToastApi {
  show: (message: string) => void;
}

const ToastContext = createContext<ToastApi>({ show: () => {} });

export function useToast(): ToastApi {
  return useContext(ToastContext);
}

/**
 * Toast (§7.17): bottom-center glass pill, mono text, 3.2s, thread-draw
 * underline. Small UI micro-interaction — lives in the FM-friendly layer.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; key: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback((message: string) => {
    setToast({ message, key: Date.now() });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-modal flex justify-center px-4"
      >
        {toast && (
          <div key={toast.key} className="toast-pill glass pointer-events-auto relative overflow-hidden rounded-pill px-5 py-3">
            <span className="mono-label" style={{ color: 'var(--text-1)', textTransform: 'none' }}>
              {toast.message}
            </span>
            <span className="toast-underline" aria-hidden="true" />
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
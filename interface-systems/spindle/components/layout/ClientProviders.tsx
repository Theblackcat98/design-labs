'use client';

import { type ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/Toast';
import { useLenis } from '@/hooks/useLenis';

/**
 * Client-side wiring that must run once per page: the Lenis <-> GSAP bridge
 * (which also feeds the scroll store) and the toast layer.
 */
export function ClientProviders({ children }: { children: ReactNode }) {
  useLenis();
  return <ToastProvider>{children}</ToastProvider>;
}
import { useState } from 'react';
import type { Pin, Project } from '../types';

export interface Pinning {
  pinMode: boolean;
  setPinMode: (v: boolean) => void;
  pending: Pin | null;
  setPending: (p: Pin | null) => void;
  active: string | null;
  setActive: (id: string | null) => void;
}

export function usePinning(): Pinning {
  const [pinMode, setPinMode] = useState(false);
  const [pending, setPending] = useState<Pin | null>(null);
  const [active, setActive] = useState<string | null>(null);
  return { pinMode, setPinMode, pending, setPending, active, setActive };
}

/** stable pin numbers: order of pinned comments within the project */
export const pinNumbers = (p: Project) => {
  const m = new Map<string, number>();
  p.comments.filter((c) => c.pin).forEach((c, i) => m.set(c.id, i + 1));
  return m;
};

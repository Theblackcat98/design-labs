'use client';

import { motion } from 'framer-motion';

export interface TabDef {
  id: string;
  label: string;
}

/**
 * Tabs (§5.2): mono labels on a 1px track with a gold indicator that slides
 * between tabs (framer-motion shared-layout animation — one of the few places
 * FM is used, per the brief).
 */
export function Tabs({
  tabs,
  active,
  onChange,
  className = '',
}: {
  tabs: TabDef[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div role="tablist" aria-label="Sections" className={`tabs-track no-scrollbar overflow-x-auto ${className}`}>
      {tabs.map((tab) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            id={`tab-${tab.id}`}
            className="tab-btn flex-none"
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
            {selected && (
              <motion.span
                layoutId="tab-indicator"
                className="absolute inset-x-2 bottom-0 h-[2px] rounded-full"
                style={{ background: 'var(--filament-500)' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
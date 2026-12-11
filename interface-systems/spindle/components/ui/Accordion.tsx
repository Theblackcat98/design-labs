'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { track } from '@/lib/analytics';

export interface AccordionItem {
  q: string;
  a: string;
}

/**
 * Accordion (§5.2): hairline-separated rows, plus icon rotates 45° on open,
 * panel height animates with --ease-out / --dur-base (FM height:auto).
 */
export function Accordion({ items, className = '' }: { items: AccordionItem[]; className?: string }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className={className}>
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className="acc-row" data-open={isOpen}>
            <h3>
              <button
                className="acc-q"
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${i}`}
                id={`faq-q-${i}`}
                onClick={() => {
                  setOpen(isOpen ? null : i);
                  if (!isOpen) track({ name: 'faq_open', props: { question: item.q } });
                }}
              >
                <span>{item.q}</span>
                <span className="acc-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={`faq-panel-${i}`}
                  role="region"
                  aria-labelledby={`faq-q-${i}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="acc-panel"
                >
                  <p className="body-copy pb-6">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
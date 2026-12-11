'use client';

import { FAQ } from '@/lib/copy';
import { Accordion } from '@/components/ui/Accordion';

/** FAQ (§7.13): header + note on the left, accordion on the right. */
export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="section">
      <div className="container">
        <div className="grid-12" style={{ gap: 'var(--gutter)' }}>
          <div className="col-span-4 md:col-span-3 lg:col-span-4">
            <div className="hairline-row mb-8">
              <span className="mono-label">
                {FAQ.index} / {FAQ.label}
              </span>
              <span className="hairline-rule is-drawn" aria-hidden="true" />
            </div>
            <h2 id="faq-title" className="h-display-lg text-[var(--text-1)]" style={{ fontSize: 'var(--fs-display-md)' }}>
              Questions, <em className="gold-text">answered.</em>
            </h2>
            <p className="mt-4 text-[14px] text-[var(--text-2)]">
              {FAQ.note}{' '}
              <a href="#access" className="btn-link text-[var(--filament-300)]">
                {FAQ.noteLink} <span aria-hidden="true">→</span>
              </a>
            </p>
          </div>
          <div className="col-span-4 md:col-span-5 lg:col-span-8">
            <Accordion items={FAQ.items} />
          </div>
        </div>
      </div>
    </section>
  );
}
'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { NAV } from '@/lib/copy';
import type { SectionId } from '@/lib/copy';
import { useScrollState } from '@/hooks/useScrollState';
import { lenisApi } from '@/hooks/useLenis';
import { SpindleMark } from '@/components/ui/SpindleMark';
import { Button } from '@/components/ui/Button';

/** Which nav link owns which section (null = keep current highlight). */
const LINK_FOR_SECTION: Record<SectionId, string | null> = {
  hero: '#hero',
  problem: '#hero',
  how: '#how',
  action: '#how',
  crew: '#crew',
  capabilities: '#crew',
  hood: '#hood',
  usecases: null,
  compare: null,
  pricing: '#pricing',
  voices: null,
  faq: null,
  access: null,
};

/**
 * Nav (§7.1): floating glass pill, centered 16px from top. Active link is a
 * gold underline that slides between items (FM layoutId). Hides on scroll
 * down, returns on scroll up. Mobile: hamburger + full-screen sheet.
 */
export function Nav({ onCta }: { onCta?: () => void }) {
  const { activeSection, direction, pastHero } = useScrollState();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetMounted, setSheetMounted] = useState(false);

  const goCta =
    onCta ??
    (() => {
      document.getElementById('access')?.scrollIntoView({ behavior: 'smooth' });
    });

  const hidden = pastHero && direction === 1 && !menuOpen;
  const activeHref = LINK_FOR_SECTION[activeSection] ?? null;

  // Lock Lenis while the sheet is open.
  useEffect(() => {
    if (menuOpen) {
      lenisApi.stop();
      setSheetMounted(true);
    } else {
      lenisApi.start();
      const t = setTimeout(() => setSheetMounted(false), 320);
      return () => clearTimeout(t);
    }
  }, [menuOpen]);

  return (
    <>
      <header
        className="fixed inset-x-0 z-nav flex justify-center px-4"
        style={{
          top: 'var(--nav-top)',
          transform: hidden ? 'translateY(-140%)' : 'translateY(0)',
          transition: 'transform var(--dur-base) var(--ease-out)',
        }}
      >
        <nav
          aria-label="Primary"
          className="glass flex w-full items-center gap-2 rounded-pill py-2 pl-5 pr-2"
          style={{ maxWidth: 880, height: 'var(--nav-h)' }}
        >
          <a href="#hero" className="flex flex-none items-center gap-2" aria-label="Spindle home">
            <SpindleMark size={18} />
            <span className="font-display text-[17px] leading-none text-[var(--text-1)]">Spindle</span>
          </a>

          <div className="mx-2 hidden flex-1 items-center justify-center gap-1 md:flex">
            {NAV.links.map((link) => {
              const active = activeHref === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  className="relative px-3 py-2 text-[14px] font-medium text-[var(--text-2)] transition-colors duration-[var(--dur-fast)] hover:text-[var(--text-1)]"
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full"
                      style={{ background: 'var(--filament-500)' }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    />
                  )}
                </a>
              );
            })}
          </div>

          <div className="ml-auto hidden flex-none items-center gap-2 md:flex">
            <Button variant="ghost" size="sm" analyticsId="nav-signin">
              {NAV.signIn}
            </Button>
            <Button variant="primary" size="sm" analyticsId="nav-cta" onClick={goCta}>
              {NAV.cta}
            </Button>
          </div>

          {/* Mobile hamburger */}
          <button
            className="ml-auto grid h-11 w-11 place-items-center rounded-pill text-[var(--text-1)] md:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              {menuOpen ? (
                <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              ) : (
                <path d="M3 7h14M3 13h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </nav>
      </header>

      {/* Mobile sheet */}
      {sheetMounted && (
        <motion.div
          className="fixed inset-0 z-nav flex flex-col px-6 pb-10 pt-24 md:hidden"
          style={{ background: 'color-mix(in srgb, var(--ink-950) 96%, transparent)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
        >
          <nav aria-label="Mobile" className="flex flex-1 flex-col gap-2">
            {NAV.links.map((link, i) => (
              <motion.a
                key={link.href}
                href={link.href}
                className="h-display-md py-3 text-[var(--text-1)]"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 * i, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </motion.a>
            ))}
          </nav>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 * NAV.links.length, duration: 0.4 }}
          >
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              analyticsId="mobile-sheet-cta"
              onClick={() => {
                setMenuOpen(false);
                goCta();
              }}
            >
              {NAV.mobileCta}
            </Button>
          </motion.div>
        </motion.div>
      )}
    </>
  );
}
'use client';

import { useScrollState } from '@/hooks/useScrollState';
import { useMedia } from '@/hooks/useMedia';
import { lenisApi } from '@/hooks/useLenis';
import { Button } from '@/components/ui/Button';

/**
 * Mobile sticky CTA bar (§7.1): 56px glass bar with "Get early access",
 * visible after the Hero, hidden when the Final CTA is in view.
 */
export function MobileCta() {
  const { pastHero, inAccess } = useScrollState();
  const isMobile = useMedia('(max-width: 767px)');

  if (!isMobile) return null;
  const show = pastHero && !inAccess;

  return (
    <div
      className="glass fixed inset-x-0 bottom-0 z-sticky flex h-14 items-center justify-center px-4"
      style={{
        transform: show ? 'translateY(0)' : 'translateY(110%)',
        transition: 'transform var(--dur-base) var(--ease-out)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        height: 'calc(56px + env(safe-area-inset-bottom, 0px))',
      }}
    >
      <Button
        variant="primary"
        size="sm"
        className="w-full max-w-[420px]"
        analyticsId="mobile-sticky-cta"
        onClick={() => {
          lenisApi.scrollTo('#access', { duration: 1.2 });
        }}
      >
        Get early access
      </Button>
    </div>
  );
}
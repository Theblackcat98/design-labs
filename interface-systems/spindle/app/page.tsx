'use client';

import { useEffect, useState } from 'react';
import { Hero } from '@/sections/Hero';
import { Problem } from '@/sections/Problem';
import { Architecture } from '@/sections/Architecture';
import { InAction } from '@/sections/InAction';
import { Crew } from '@/sections/Crew';
import { Capabilities } from '@/sections/Capabilities';
import { UnderTheHood } from '@/sections/UnderTheHood';
import { UseCases } from '@/sections/UseCases';
import { Compare } from '@/sections/Compare';
import { Pricing } from '@/sections/Pricing';
import { Voices } from '@/sections/Voices';
import { Faq } from '@/sections/Faq';
import { FinalCta } from '@/sections/FinalCta';
import { VideoModal } from '@/components/ui/VideoModal';
import { SECTION_IDS, FAQ } from '@/lib/copy';
import { track } from '@/lib/analytics';

/** JSON-LD: SoftwareApplication + FAQPage (§11). */
function buildJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: 'Spindle',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        description:
          'One conversation orchestrates every project and every AI agent. Spindle routes, delegates, parallelizes and merges, so you never manage another tab.',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQ.items.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  };
}

export default function Page() {
  const [videoOpen, setVideoOpen] = useState(false);

  // section_view analytics (§7.17), fired once per section.
  useEffect(() => {
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !seen.has(entry.target.id)) {
            seen.add(entry.target.id);
            track({ name: 'section_view', props: { id: entry.target.id } });
          }
        });
      },
      { threshold: 0.4 },
    );
    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  return (
    <>
      <main id="main">
        <Hero
          onOpenVideo={() => {
            setVideoOpen(true);
            track({ name: 'video_open', props: { source: 'hero' } });
          }}
        />
        <Problem />
        <Architecture />
        <InAction />
        <Crew />
        <Capabilities />
        <UnderTheHood />
        <UseCases />
        <Compare />
        <Pricing />
        <Voices />
        <Faq />
        <FinalCta />
      </main>

      <VideoModal open={videoOpen} onClose={() => setVideoOpen(false)} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()) }}
      />
    </>
  );
}
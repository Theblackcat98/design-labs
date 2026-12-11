import type { Metadata, Viewport } from 'next';
import { Instrument_Serif, Geist, Geist_Mono } from 'next/font/google';

import '@/styles/tokens.css';
import './globals.css';
import '@/styles/base.css';
import '@/styles/utilities.css';
import '@/styles/light-theme.css';
import '@/styles/fonts.css';

import { META } from '@/lib/copy';
import { ClientProviders } from '@/components/layout/ClientProviders';
import { MoodGradient } from '@/components/background/MoodGradient';
import { ParticleField } from '@/components/background/ParticleField';
import { AmbientOrb } from '@/components/background/AmbientOrb';
import { Grain } from '@/components/background/Grain';
import { MasterThread } from '@/components/thread/MasterThread';
import { Nav } from '@/components/layout/Nav';
import { ProgressRail } from '@/components/layout/ProgressRail';
import { Cursor } from '@/components/layout/Cursor';
import { Preloader } from '@/components/layout/Preloader';
import { BackToTop } from '@/components/layout/BackToTop';
import { CookieNotice } from '@/components/layout/CookieNotice';
import { MobileCta } from '@/components/layout/MobileCta';
import { DebugOverlay } from '@/components/layout/DebugOverlay';
import { ProjectHighlight } from '@/components/layout/ProjectHighlight';
import { Footer } from '@/components/layout/Footer';

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument',
  display: 'swap',
  adjustFontFallback: true,
});

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
  adjustFontFallback: true,
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
  adjustFontFallback: true,
});

export const metadata: Metadata = {
  title: META.title,
  description: META.description,
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://spindle.local'),
  openGraph: {
    title: META.title,
    description: META.description,
    siteName: 'Spindle',
    type: 'website',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: META.secondary }],
  },
  twitter: {
    card: 'summary_large_image',
    title: META.title,
    description: META.description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: META.themeColor,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${geist.variable} ${geistMono.variable}`}
    >
      <body>
        <a href="#main" className="skip-link btn btn-primary btn-sm">
          Skip to content
        </a>

        <ClientProviders>
          {/* Fixed background stack */}
          <MoodGradient />
          <ParticleField />
          <AmbientOrb />
          <Grain />
          {/* The master thread weaves through every section */}
          <MasterThread />

          <Preloader />
          <Nav />
          <ProgressRail />
          <Cursor />
          <BackToTop />
          <CookieNotice />
          <MobileCta />
          <DebugOverlay />
          <ProjectHighlight />

          {children}

          <Footer />

          {/* No-JS fallback (§7.17): the page renders statically; this points
              at the signup form further down the same document. */}
          <noscript>
            <div
              style={{
                position: 'fixed',
                inset: 'auto 0 0 0',
                zIndex: 9999,
                background: '#0B0A0F',
                color: '#F4F1EA',
                padding: '12px 20px',
                fontFamily: 'monospace',
                fontSize: 12,
                borderTop: '1px solid #2E2A3F',
              }}
            >
              JavaScript is off — the animated scenes are replaced by static
              states. <a href="#access" style={{ color: '#FFB454' }}>Jump to the signup form →</a>
            </div>
          </noscript>
        </ClientProviders>
      </body>
    </html>
  );
}
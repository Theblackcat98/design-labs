import { ImageResponse } from 'next/og';
import { META } from '@/lib/copy';

export const alt = 'Spindle — one thread splitting into three project lanes';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/**
 * OG image (§11): the master thread splitting into three lanes with ▲ ● ■
 * glyphs in agent hues on ink. Satori can't render inline SVG, so the threads
 * and glyphs are built from divs; the serif face is fetched at request time
 * with a graceful shapes-only fallback.
 */
export default async function OpengraphImage() {
  // next/og's FontOptions wants the weight as a numeric CSS weight literal.
  type OgFont = { name: string; data: ArrayBuffer; weight: 400; style: 'normal' | 'italic' };
  let fonts: OgFont[] | undefined;

  try {
    const res = await fetch(
      'https://cdn.jsdelivr.net/fontsource/fonts/instrument-serif@latest/latin-400-normal.ttf',
      { signal: AbortSignal.timeout(4000) },
    );
    if (res.ok) {
      fonts = [
        {
          name: 'Instrument Serif',
          data: await res.arrayBuffer(),
          weight: 400,
          style: 'normal',
        },
      ];
    }
  } catch {
    fonts = undefined; // shapes-only fallback
  }

  const hasFont = !!fonts;
  const serif = hasFont ? 'Instrument Serif' : 'serif';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(160deg, #0B0A0F 0%, #12111A 60%, #1A1824 100%)',
          position: 'relative',
        }}
      >
        {/* ambient gold haze from below */}
        <div
          style={{
            position: 'absolute',
            bottom: -220,
            left: '50%',
            marginLeft: -340,
            width: 680,
            height: 440,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,138,61,0.22), transparent 70%)',
          }}
        />

        {/* the master thread, splitting into three lanes */}
        <div style={{ position: 'relative', width: 760, height: 220, display: 'flex' }}>
          {/* trunk */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 0,
              width: 3,
              height: 70,
              marginLeft: -1.5,
              background: 'linear-gradient(#FFE3B8, #FFB454)',
              borderRadius: 999,
            }}
          />
          {/* three branches */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 64,
              width: 3,
              height: 96,
              marginLeft: -1.5,
              background: '#FFB454',
              borderRadius: 999,
              transform: 'rotate(-32deg)',
              transformOrigin: 'top center',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 64,
              width: 3,
              height: 96,
              marginLeft: -1.5,
              background: '#FFB454',
              borderRadius: 999,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 64,
              width: 3,
              height: 96,
              marginLeft: -1.5,
              background: '#FFB454',
              borderRadius: 999,
              transform: 'rotate(32deg)',
              transformOrigin: 'top center',
            }}
          />
          {/* glyphs in agent hues: ▲ coral · ● mint · ■ sky */}
          <div
            style={{
              position: 'absolute',
              left: 118,
              top: 150,
              width: 0,
              height: 0,
              borderLeft: '16px solid transparent',
              borderRight: '16px solid transparent',
              borderBottom: '26px solid #FF7A6B',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 152,
              width: 30,
              height: 30,
              marginLeft: -15,
              borderRadius: '50%',
              background: '#5EEAC0',
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: 118,
              top: 152,
              width: 28,
              height: 28,
              background: '#7CC4FF',
              borderRadius: 4,
            }}
          />
        </div>

        {hasFont && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              marginTop: 28,
            }}
          >
            <div
              style={{
                fontFamily: serif,
                fontSize: 84,
                lineHeight: 1,
                color: '#F4F1EA',
                letterSpacing: -2,
              }}
            >
              Spindle
            </div>
            <div
              style={{
                marginTop: 18,
                fontFamily: serif,
                fontSize: 40,
                fontStyle: 'italic',
                color: '#FFB454',
              }}
            >
              Talk to one. Work with all.
            </div>
            <div
              style={{
                marginTop: 16,
                fontFamily: 'monospace',
                fontSize: 18,
                letterSpacing: 3,
                textTransform: 'uppercase',
                color: '#8D8999',
              }}
            >
              {META.secondary}
            </div>
          </div>
        )}
      </div>
    ),
    { ...size, fonts },
  );
}
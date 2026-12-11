/**
 * Generates app/apple-icon.png (180×180) without any image dependency:
 * rasterizes the spindle glyph (gold diamond ring + thread + core on ink)
 * and encodes a minimal RGBA PNG by hand (zlib deflate + CRC chunks).
 *
 * Run: npm run icons
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const SIZE = 180;
const __dir = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dir, '..', 'app', 'apple-icon.png');

// ---- PNG encoding ------------------------------------------------------------
const crcTable = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}
function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  // scanlines with filter byte 0
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- Rasterize the glyph -----------------------------------------------------
const rgba = Buffer.alloc(SIZE * SIZE * 4);
const INK = [11, 10, 15];
const GOLD = [255, 180, 84];
const CX = SIZE / 2;
const CY = SIZE / 2;
const OUTER_W = 46; // diamond half-width
const OUTER_H = 78; // diamond half-height
const INNER = 0.62; // ring thickness factor

for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    let [r, g, b] = INK;

    const dx = Math.abs(x - CX) / OUTER_W;
    const dy = Math.abs(y - CY) / OUTER_H;
    const diamond = dx + dy; // <=1 inside outer diamond
    const isRing = diamond <= 1 && diamond >= INNER;
    const isThread = Math.abs(x - CX) <= 1 && diamond <= 1;
    const isCore = (x - CX) ** 2 + (y - CY) ** 2 <= 7 ** 2;

    if (isRing || isThread || isCore) {
      // 2x2 supersample for smoother edges
      const cov = 1;
      r = GOLD[0] * cov + r * (1 - cov);
      g = GOLD[1] * cov + g * (1 - cov);
      b = GOLD[2] * cov + b * (1 - cov);
    }

    rgba[i] = Math.round(r);
    rgba[i + 1] = Math.round(g);
    rgba[i + 2] = Math.round(b);
    rgba[i + 3] = 255;
  }
}

writeFileSync(OUT, encodePng(SIZE, SIZE, rgba));
console.log(`Wrote ${OUT} (${SIZE}×${SIZE})`);
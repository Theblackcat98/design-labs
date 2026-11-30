import DOMPurify from 'dompurify';
import { marked } from 'marked';

export function renderMarkdown(text: string): string {
  const html = marked.parse(text, { async: false, gfm: true }) as string;
  return DOMPurify.sanitize(html);
}

export interface Swatch { key: string; hex: string; group: string }
export interface Palette { name?: string; description?: string; swatches: Swatch[] }

/** Pull `key: "#hex"` colours (and their comment-group headings) out of a Hermes skin YAML. */
export function parsePalette(text: string): Palette {
  const out: Swatch[] = [];
  let group = '';
  let name: string | undefined;
  let description: string | undefined;
  for (const line of text.split('\n')) {
    const n = line.match(/^name:\s*(.+)$/); if (n) name = n[1].trim();
    const d = line.match(/^description:\s*(.+)$/); if (d) description = d[1].trim();
    const g = line.match(/^\s{2}#\s*(.+)$/);
    if (g) group = g[1].replace(/\(.*?\)/g, '').trim();
    const m = line.match(/^\s+([A-Za-z0-9_]+):\s*["']?(#[0-9a-fA-F]{6,8})["']?/);
    if (m) out.push({ key: m[1], hex: m[2], group });
  }
  return { name, description, swatches: out };
}

/** readable foreground for a swatch */
export function inkOn(hex: string): string {
  const h = hex.replace('#', '').slice(0, 6);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#14130F' : '#F7F6F2';
}

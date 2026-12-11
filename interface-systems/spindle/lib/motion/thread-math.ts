/* ==========================================================================
   Master thread path math.
   - smoothPath(): Catmull-Rom spline through anchors, emitted as cubic Béziers.
   - samplePath(): dense {len,x,y} samples of an SVG path for head lookup.
   - findLengthAtY(): binary search for the path length whose point sits at a
     given document Y (the needle head tracks the viewport's 40% line).
   - swayAnchors(): velocity-driven lateral offset, taut-string style.
   ========================================================================== */

export interface Pt {
  x: number;
  y: number;
}

export interface PathSample {
  len: number;
  x: number;
  y: number;
}

/** Catmull-Rom -> cubic Bézier. `tension` 0..1 (1 = standard CR). */
export function smoothPath(pts: Pt[], tension = 1): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  // Duplicate endpoints so the spline passes through first/last anchors.
  const p: Pt[] = [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M ${round(pts[0].x)} ${round(pts[0].y)}`;
  for (let i = 0; i < p.length - 3; i++) {
    const p0 = p[i]!;
    const p1 = p[i + 1]!;
    const p2 = p[i + 2]!;
    const p3 = p[i + 3]!;
    const c1x = p1.x + ((p2.x - p0.x) / 6) * tension;
    const c1y = p1.y + ((p2.y - p0.y) / 6) * tension;
    const c2x = p2.x - ((p3.x - p1.x) / 6) * tension;
    const c2y = p2.y - ((p3.y - p1.y) / 6) * tension;
    d += ` C ${round(c1x)} ${round(c1y)}, ${round(c2x)} ${round(c2y)}, ${round(p2.x)} ${round(p2.y)}`;
  }
  return d;
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Velocity -> sway mapping (§6.2).
 * Each anchor is pushed laterally by sway * sin(i*1.7 + t) * falloff, where
 * falloff decays with distance from the needle head: the thread stretches and
 * sways near the head like a taut string being pulled, and stays nearly
 * straight far away. `sway` is driven by a spring following velocity (§springs).
 */
export function swayAnchors(
  anchors: Pt[],
  headY: number,
  sway: number,
  time: number,
): Pt[] {
  if (Math.abs(sway) < 0.1) return anchors;
  return anchors.map((a, i) => {
    const dist = Math.abs(a.y - headY);
    const falloff = Math.max(0, 1 - dist / 900);
    const dx = sway * Math.sin(i * 1.7 + time) * falloff;
    return { x: a.x + dx, y: a.y };
  });
}

/** Sample an SVG path element into {len,x,y} points (cheap head lookup). */
export function samplePath(path: SVGPathElement, steps = 360): PathSample[] {
  const total = path.getTotalLength();
  const samples: PathSample[] = [];
  for (let i = 0; i <= steps; i++) {
    const len = (total * i) / steps;
    const pt = path.getPointAtLength(len);
    samples.push({ len, x: pt.x, y: pt.y });
  }
  return samples;
}

/**
 * Find the path length at document Y. Anchors are ordered by Y and sway is
 * small, so Y is effectively monotonic along the path — binary search is safe
 * and O(log n). Falls back to nearest sample at the ends.
 */
export function findLengthAtY(samples: PathSample[], y: number): number {
  if (samples.length === 0) return 0;
  if (y <= samples[0]!.y) return samples[0]!.len;
  const last = samples[samples.length - 1]!;
  if (y >= last.y) return last.len;
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid]!.y < y) lo = mid;
    else hi = mid;
  }
  const a = samples[lo]!;
  const b = samples[hi]!;
  const t = b.y === a.y ? 0 : (y - a.y) / (b.y - a.y);
  return a.len + (b.len - a.len) * t;
}

export function pointAtY(samples: PathSample[], y: number): Pt {
  const len = findLengthAtY(samples, y);
  // Linear interpolation between neighbouring samples.
  let i = 0;
  while (i < samples.length - 1 && samples[i + 1]!.len < len) i++;
  const a = samples[i]!;
  const b = samples[Math.min(i + 1, samples.length - 1)]!;
  const t = b.len === a.len ? 0 : (len - a.len) / (b.len - a.len);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
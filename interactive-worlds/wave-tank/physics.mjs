// physics.mjs — 2D finite-difference wave equation solver for the Wave Tank lab.
//
// Pure, zero-dependency ES module. Runs in Node (tests) and the browser (UI).
//
// Model: damped 2D wave equation on a uniform grid,
//   next = 2*curr - prev + (c*dt/dx)^2 * ∇²curr,  with c clamped for CFL stability.
// Hard walls (walls mask) are Dirichlet boundaries (u = 0). A sponge layer of
// graded damping around the tank perimeter absorbs outgoing waves so the tank
// never rings with harsh edge reflections.
//
// Emitters are soft harmonic sources injected additively into the field each
// step. They support stationary sources { x, y, freq, phase, amp } and moving
// sources { vx, vy } or orbital motion { orbit: { cx, cy, r, omega } } — the
// latter produces a live Doppler shift (wavefront compression ahead of the
// source, expansion behind it).

export const PRESETS = Object.freeze([
  "double-slit",
  "parabolic-mirror",
  "phased-array",
  "whispering-gallery",
  "doppler",
  "sandbox",
]);

const TWO_PI = Math.PI * 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export class WaveTank {
  /**
   * @param {object} opts
   * @param {number} [opts.width=220]      grid columns
   * @param {number} [opts.height=150]     grid rows
   * @param {number} [opts.waveSpeed=0.5] wave speed in cells per step (CFL-clamped to <= 0.48)
   * @param {number} [opts.damping=0.0015] base per-step velocity damping
   * @param {number} [opts.sponge=14]      absorbing boundary layer thickness (cells)
   */
  constructor({ width = 220, height = 150, waveSpeed = 0.5, damping = 0.0015, sponge = 14 } = {}) {
    this.width = Math.max(8, Math.round(width));
    this.height = Math.max(8, Math.round(height));
    const n = this.width * this.height;

    // Double-buffered height fields.
    this.prev = new Float32Array(n);
    this.curr = new Float32Array(n);
    this.next = new Float32Array(n);

    // Obstacle wall mask (1 = hard wall, Dirichlet u = 0).
    this.walls = new Uint8Array(n);

    // Sponge absorbing boundary: multiplicative damping per cell, graded
    // quadratically from 1 (interior) down to ~0.72 at the very edge.
    this.spongeDepth = Math.max(0, Math.round(sponge));
    this.sponge = new Float32Array(n).fill(1);
    this._buildSponge();

    this.waveSpeed = waveSpeed;
    this.damping = damping;
    this.time = 0; // simulated seconds (1 step = 1/60 s)
    this.emitters = [];
    this.annotations = []; // { x, y, label } — focal points etc., for the UI overlay
    this.presetName = "sandbox";
  }

  _buildSponge() {
    const { width: w, height: h, spongeDepth: d } = this;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dist = Math.min(x, y, w - 1 - x, h - 1 - y);
        if (dist >= d) continue;
        const t = 1 - dist / d; // 0 at interior edge of sponge → 1 at tank edge
        this.sponge[y * w + x] = 1 - 0.28 * t * t;
      }
    }
  }

  /** CFL-safe squared Courant number: c is clamped so c <= 0.48 no matter what the UI sends. */
  get c2() {
    const c = clamp(Number(this.waveSpeed) || 0, 0, 0.48);
    return c * c;
  }

  /**
   * Advance the simulation.
   * @param {number} [dtSteps=1] number of fixed sub-steps to run (each 1/60 s)
   */
  step(dtSteps = 1) {
    const steps = clamp(Math.round(dtSteps) || 1, 1, 64);
    for (let s = 0; s < steps; s++) this._substep();
  }

  _substep() {
    const { width: w, height: h, prev, curr, next, walls, sponge } = this;
    const c2 = this.c2;
    const damp = clamp(Number(this.damping) || 0, 0, 0.2);
    const invDamp = 1 - damp;

    // 1. Interior update + Dirichlet walls + sponge absorption.
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x;
        if (walls[i]) { next[i] = 0; continue; }
        const lap = curr[i - 1] + curr[i + 1] + curr[i - w] + curr[i + w] - 4 * curr[i];
        const v = (2 * curr[i] - prev[i] + c2 * lap) * invDamp * sponge[i];
        next[i] = v > 1e4 ? 1e4 : v < -1e4 ? -1e4 : v; // paranoia clamp; CFL keeps this dormant
      }
    }
    // Border rows/cols: walls stay zero, everything else is a quiet free edge.
    for (let x = 0; x < w; x++) {
      const top = x, bot = (h - 1) * w + x;
      next[top] = walls[top] ? 0 : 0;
      next[bot] = walls[bot] ? 0 : 0;
    }
    for (let y = 0; y < h; y++) {
      const l = y * w, r = y * w + w - 1;
      next[l] = walls[l] ? 0 : 0;
      next[r] = walls[r] ? 0 : 0;
    }

    // 2. Inject emitters (soft sources — they survive inside walls harmlessly).
    this._injectEmitters();

    // 3. Rotate buffers.
    this.prev = curr;
    this.curr = next;
    this.next = prev;
    this.time += 1 / 60;
  }

  _injectEmitters() {
    const { width: w, height: h, curr, walls } = this;
    for (const e of this.emitters) {
      const pos = this._emitterPos(e);
      const freq = Math.max(0, Number(e.freq) || 0);
      const amp = Number.isFinite(e.amp) ? e.amp : 1;
      if (freq <= 0 || amp === 0) continue;
      const phase = Number(e.phase) || 0;
      const s = Math.sin(TWO_PI * freq * this.time + phase);
      const r = Math.max(1, Math.round(e.radius ?? 2));
      const cx = Math.round(pos.x), cy = Math.round(pos.y);
      for (let dy = -r; dy <= r; dy++) {
        const y = cy + dy;
        if (y < 1 || y >= h - 1) continue;
        for (let dx = -r; dx <= r; dx++) {
          const x = cx + dx;
          if (x < 1 || x >= w - 1) continue;
          if (dx * dx + dy * dy > r * r + 0.5) continue;
          const i = y * w + x;
          if (walls[i]) continue;
          curr[i] += s * amp * 0.06;
        }
      }
    }
  }

  /** Current position of an emitter (resolves orbit motion). */
  _emitterPos(e) {
    if (e.orbit) {
      const o = e.orbit;
      const a = (Number(o.omega) || 0) * this.time + (Number(o.phase) || 0);
      return { x: (o.cx ?? e.x ?? 0) + (o.r ?? 0) * Math.cos(a), y: (o.cy ?? e.y ?? 0) + (o.r ?? 0) * Math.sin(a) };
    }
    if (Number.isFinite(e.vx) || Number.isFinite(e.vy)) {
      return { x: (e.x ?? 0) + (e.vx ?? 0) * this.time, y: (e.y ?? 0) + (e.vy ?? 0) * this.time };
    }
    return { x: e.x ?? 0, y: e.y ?? 0 };
  }

  /**
   * Gaussian ripple impulse.
   * @param {number} x @param {number} y grid coords
   * @param {number} radius @param {number} strength
   */
  dropImpulse(x, y, radius = 4, strength = 1) {
    const { width: w, height: h, curr, prev, walls } = this;
    const r = Math.max(1, Math.round(radius));
    const cx = Math.round(x), cy = Math.round(y);
    const sigma2 = (r * r) / 2 || 0.5;
    for (let dy = -r; dy <= r; dy++) {
      const yy = cy + dy;
      if (yy < 1 || yy >= h - 1) continue;
      for (let dx = -r; dx <= r; dx++) {
        const xx = cx + dx;
        if (xx < 1 || xx >= w - 1) continue;
        const i = yy * w + xx;
        if (walls[i]) continue;
        const g = strength * Math.exp(-(dx * dx + dy * dy) / (2 * sigma2));
        // Write to both buffers → zero initial velocity → clean symmetric ring.
        curr[i] += g;
        prev[i] += g;
      }
    }
  }

  /** Paint/erase a round wall brush. */
  setWall(x, y, radius = 2, isWall = true) {
    const { width: w, height: h, walls, curr, prev } = this;
    const r = Math.max(0, Math.round(radius));
    const cx = Math.round(x), cy = Math.round(y);
    for (let dy = -r; dy <= r; dy++) {
      const yy = cy + dy;
      if (yy < 0 || yy >= h) continue;
      for (let dx = -r; dx <= r; dx++) {
        const xx = cx + dx;
        if (xx < 0 || xx >= w) continue;
        if (dx * dx + dy * dy > r * r + 0.5) continue;
        const i = yy * w + xx;
        walls[i] = isWall ? 1 : 0;
        if (isWall) { curr[i] = 0; prev[i] = 0; }
      }
    }
  }

  /** Bresenham wall segment with round brush. */
  drawWallLine(x0, y0, x1, y1, radius = 2, isWall = true) {
    let ax = Math.round(x0), ay = Math.round(y0);
    const bx = Math.round(x1), by = Math.round(y1);
    const dx = Math.abs(bx - ax), sx = ax < bx ? 1 : -1;
    const dy = -Math.abs(by - ay), sy = ay < by ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.setWall(ax, ay, radius, isWall);
      if (ax === bx && ay === by) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; ax += sx; }
      if (e2 <= dx) { err += dx; ay += sy; }
    }
  }

  /**
   * Replace the emitter list.
   * @param {Array<object>} emitters — { x, y, freq, phase, amp, radius?, vx?, vy?, orbit? }
   */
  setEmitters(emitters) {
    this.emitters = Array.isArray(emitters) ? emitters.map((e) => ({ ...e })) : [];
  }

  /** Zero the height fields (keeps walls, emitters, preset). */
  clearWaves() {
    this.prev.fill(0);
    this.curr.fill(0);
    this.next.fill(0);
    this.time = 0;
  }

  /** Full reset: fields, walls, emitters, annotations, back to sandbox. */
  clearAll() {
    this.clearWaves();
    this.walls.fill(0);
    this.emitters = [];
    this.annotations = [];
    this.presetName = "sandbox";
  }

  /**
   * Load a built-in preset.
   * @param {"double-slit"|"parabolic-mirror"|"phased-array"|"whispering-gallery"|"doppler"|"sandbox"} name
   */
  loadPreset(name) {
    if (!PRESETS.includes(name)) throw new Error(`Unknown preset: ${name}`);
    this.clearAll();
    this.presetName = name;
    const { width: w, height: h } = this;
    const cx = w / 2, cy = h / 2;

    switch (name) {
      case "double-slit": {
        // Barrier at x = 0.42w with two slits; point source on the left.
        const bx = Math.round(w * 0.42);
        const slitHalf = Math.max(2, Math.round(h * 0.035));
        const slitA = Math.round(h * 0.32), slitB = Math.round(h * 0.68);
        for (let y = 1; y < h - 1; y++) {
          const inSlit = Math.abs(y - slitA) <= slitHalf || Math.abs(y - slitB) <= slitHalf;
          if (!inSlit) this.setWall(bx, y, 1, true);
        }
        this.setEmitters([{ x: w * 0.14, y: cy, freq: 0.32, phase: 0, amp: 1.15, radius: 2 }]);
        this.annotations = [{ x: w * 0.14, y: cy, label: "source" }];
        break;
      }
      case "parabolic-mirror": {
        // Parabola opening right: x = y²/(4f) + x0, focus at (x0 + f, cy).
        const f = h * 0.28;
        const x0 = w * 0.16;
        const focus = { x: x0 + f, y: cy };
        for (let y = 2; y < h - 2; y++) {
          const t = (y - cy) / Math.max(1, h * 0.42);
          const x = Math.round(x0 + t * t * (h * 0.42) * (h * 0.42) / (4 * f));
          if (x < w - 2) this.setWall(x, y, 1, true);
        }
        this.setEmitters([{ x: w * 0.86, y: cy, freq: 0.3, phase: 0, amp: 1.0, radius: 2 }]);
        this.annotations = [{ ...focus, label: "focus F" }];
        break;
      }
      case "phased-array": {
        // Row of 7 emitters along the left edge; UI steers the beam via phase.
        const n = 7;
        const em = [];
        for (let i = 0; i < n; i++) {
          em.push({
            x: w * 0.08,
            y: cy + (i - (n - 1) / 2) * h * 0.11,
            freq: 0.3,
            phase: 0, // global phase shift applied by the UI
            amp: 0.85,
            radius: 2,
            index: i,
          });
        }
        this.setEmitters(em);
        this.annotations = [{ x: w * 0.08, y: cy, label: "array ×7" }];
        break;
      }
      case "whispering-gallery": {
        // Elliptical cavity; source at F1, energy refocuses at F2.
        const a = w * 0.40, b = h * 0.40;
        const c = Math.sqrt(a * a - b * b);
        const f1 = { x: cx - c, y: cy }, f2 = { x: cx + c, y: cy };
        const steps = 720;
        for (let k = 0; k < steps; k++) {
          const t = (k / steps) * TWO_PI;
          this.setWall(cx + a * Math.cos(t), cy + b * Math.sin(t), 1, true);
        }
        this.setEmitters([{ x: f1.x, y: f1.y, freq: 0.32, phase: 0, amp: 1.0, radius: 2 }]);
        this.annotations = [
          { ...f1, label: "F1 · source" },
          { ...f2, label: "F2 · focus" },
        ];
        break;
      }
      case "doppler": {
        // Emitter orbiting a circle → supersonic-ish sweep with compressed
        // wavefronts ahead, stretched behind.
        this.setEmitters([{
          x: cx, y: cy, freq: 0.34, phase: 0, amp: 1.1, radius: 2,
          orbit: { cx, cy, r: h * 0.26, omega: 0.02 },
        }]);
        this.annotations = [{ x: cx, y: cy, label: "orbit" }];
        break;
      }
      case "sandbox":
      default:
        this.setEmitters([]);
        break;
    }
    return this;
  }

  /**
   * Sample the field along a horizontal detector line.
   * @param {number} y row index (clamped into the tank)
   * @returns {Float32Array} length === width
   */
  sampleCrossSection(y) {
    const row = clamp(Math.round(y), 0, this.height - 1);
    const out = new Float32Array(this.width);
    out.set(this.curr.subarray(row * this.width, (row + 1) * this.width));
    return out;
  }

  /**
   * Sample the field along a vertical detector column (diffraction /
   * interference intensity screen).
   * @param {number} x column index (clamped into the tank)
   * @returns {Float32Array} length === height
   */
  sampleColumn(x) {
    const col = clamp(Math.round(x), 0, this.width - 1);
    const out = new Float32Array(this.height);
    for (let y = 0; y < this.height; y++) out[y] = this.curr[y * this.width + col];
    return out;
  }

  /** Total field energy (sum of squares) — handy for tests and the UI meter. */
  energy() {
    let e = 0;
    for (let i = 0; i < this.curr.length; i++) e += this.curr[i] * this.curr[i];
    return e;
  }

  /** True when every field value is finite (stability probe). */
  isFiniteField() {
    for (const f of [this.prev, this.curr, this.next]) {
      for (let i = 0; i < f.length; i++) {
        if (!Number.isFinite(f[i])) return false;
      }
    }
    return true;
  }
}
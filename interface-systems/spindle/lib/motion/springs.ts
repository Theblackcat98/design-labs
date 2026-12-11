/* Damped spring integrator (semi-implicit Euler), used for the master thread
   sway and the ambient orb follow. Fixed-substep so frame drops don't explode. */

export class Spring {
  value = 0;
  velocity = 0;

  constructor(
    public stiffness = 120,
    public damping = 14,
    public mass = 1,
  ) {}

  /** Advance toward `target` by dt seconds. Returns the new value. */
  step(target: number, dt: number): number {
    // Clamp dt so a background tab or long frame can't blow up the integral.
    let remaining = Math.min(dt, 0.1);
    const h = 1 / 120;
    while (remaining > 0) {
      const step = Math.min(h, remaining);
      const force = -this.stiffness * (this.value - target) - this.damping * this.velocity;
      this.velocity += (force / this.mass) * step;
      this.value += this.velocity * step;
      remaining -= step;
    }
    return this.value;
  }

  reset(value = 0): void {
    this.value = value;
    this.velocity = 0;
  }
}

/** Frame-rate independent exponential follow (lerp with dt correction). */
export function follow(current: number, target: number, smoothing: number, dt: number): number {
  // smoothing is "fraction remaining per 1/60s frame" (e.g. 0.15 -> fast)
  const alpha = 1 - Math.pow(smoothing, dt * 60);
  return current + (target - current) * alpha;
}
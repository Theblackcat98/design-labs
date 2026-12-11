'use client';

/* ==========================================================================
   ParticleField (§6.3.2) — fixed canvas, three depth planes.
   - 120 particles desktop / 40 mobile / 24 low-power (Save-Data or
     hardwareConcurrency <= 4).
   - Idle drift: slow sine wander per particle.
   - Velocity: particles elongate into streaks (|velocity| × 28px, max 28,
     oriented along the scroll direction).
   - Needle head: particles within 220px are attracted (strength 0.02); every
     third leaves a short fading trail.
   - 60fps cap, pauses on hidden tab, renders nothing under reduced motion.
   - Pricing: colors mix toward ink at ~20% via extras.paperMix.
   ========================================================================== */

import { useEffect, useRef } from 'react';
import { scrollStore } from '@/hooks/useScrollState';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface Particle {
  x: number;
  y: number;
  plane: 0 | 1 | 2; // far / mid / near
  size: number;
  opacity: number;
  gold: boolean;
  phase: number;
  vx: number;
  vy: number;
  trail: Array<{ x: number; y: number }>;
}

const PLANES = [
  { size: 1, opacity: 0.25, speed: 0.15 },
  { size: 1.5, opacity: 0.4, speed: 0.35 },
  { size: 2, opacity: 0.55, speed: 0.7 },
] as const;

function particleCount(): number {
  if (typeof navigator !== 'undefined') {
    const nav = navigator as Navigator & { saveData?: boolean };
    const lowPower =
      nav.saveData === true || (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 4);
    if (lowPower) return 24;
  }
  if (typeof window !== 'undefined' && window.innerWidth < 768) return 40;
  return 120;
}

export function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return; // render nothing under reduced motion
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let running = true;
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = window.innerWidth;
    let h = window.innerHeight;

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = particleCount();
    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const plane = (i % 3) as 0 | 1 | 2;
      const p = PLANES[plane];
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        plane,
        size: p.size,
        opacity: p.opacity * (0.7 + Math.random() * 0.6),
        gold: Math.random() < 0.1,
        phase: Math.random() * Math.PI * 2,
        vx: 0,
        vy: 0,
        trail: [],
      };
    });

    let lastFrame = 0;
    const FRAME = 1000 / 60;

    const draw = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(draw);
      if (now - lastFrame < FRAME - 0.5) return; // 60fps cap
      lastFrame = now;

      const f = scrollStore.frame;
      const paperMix = (scrollStore.extras.paperMix as number) ?? 0;
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);

      const streak = Math.min(28, Math.abs(f.velocity) * 28 * 3);
      const headX = f.headX;
      const headY = f.headY;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        const plane = PLANES[p.plane];

        // Idle drift: slow sine wander.
        p.x += Math.sin(t * 0.3 + p.phase) * plane.speed * 0.25;
        p.y += Math.cos(t * 0.23 + p.phase * 1.7) * plane.speed * 0.2;

        // Attraction to the needle head within 220px.
        const dx = headX - p.x;
        const dy = headY - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 220 && dist > 0.001) {
          const pull = 0.02 * (1 - dist / 220);
          p.vx += (dx / dist) * pull * 8;
          p.vy += (dy / dist) * pull * 8;
          if (i % 3 === 0) {
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 5) p.trail.shift();
          }
        }
        p.vx *= 0.9;
        p.vy *= 0.9;
        p.x += p.vx;
        p.y += p.vy;

        // Wrap.
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;

        // Color: bone 90% / gold 10%, mixing toward ink during Pricing.
        const base = p.gold ? [255, 180, 84] : [244, 241, 234];
        const ink = [23, 21, 30];
        const r = base[0] + (ink[0] - base[0]) * paperMix;
        const g = base[1] + (ink[1] - base[1]) * paperMix;
        const b = base[2] + (ink[2] - base[2]) * paperMix;
        const alpha = p.opacity * (1 - 0.55 * paperMix);

        // Trail (fading).
        if (p.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(p.trail[0]!.x, p.trail[0]!.y);
          for (let k = 1; k < p.trail.length; k++) ctx.lineTo(p.trail[k]!.x, p.trail[k]!.y);
          ctx.strokeStyle = `rgba(${r | 0},${g | 0},${b | 0},${(alpha * 0.35).toFixed(3)})`;
          ctx.lineWidth = p.size * 0.6;
          ctx.stroke();
        }

        // Streak along scroll direction, or a dot.
        if (streak > 2) {
          const dir = f.direction >= 0 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x, p.y - dir * streak * (0.5 + p.plane * 0.25));
          ctx.strokeStyle = `rgba(${r | 0},${g | 0},${b | 0},${alpha.toFixed(3)})`;
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${alpha.toFixed(3)})`;
          ctx.fill();
        }
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        lastFrame = 0;
        raf = requestAnimationFrame(draw);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    raf = requestAnimationFrame(draw);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reduced]);

  if (reduced) return null;
  return <canvas ref={canvasRef} className="particle-canvas" aria-hidden="true" />;
}
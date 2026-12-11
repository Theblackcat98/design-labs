#!/usr/bin/env python3
"""Dithered aurora ribbons in muted blue, slate indigo, and cool teal.

Paints flowing sine-modulated ribbons as fine stippled dots over graphite.
"""

import math
from pathlib import Path
from PIL import Image, ImageDraw

WIDTH, HEIGHT = 2400, 1400
BACKGROUND = "#121417"
PITCH = 10


def blob(x, y, cx, cy, sx, sy):
    return math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2))


def ribbon(u, v, base_y, amp, freq, phase, width):
    center = base_y + amp * math.sin(u * freq + phase) + 0.04 * math.cos(u * freq * 1.7 - phase)
    dist = abs(v - center) / width
    return math.exp(-(dist ** 2))


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def grain(c, r):
    return (((c * 11 + r * 17) % 7) - 3) / 3.0


def main():
    img = Image.new("RGB", (WIDTH, HEIGHT), BACKGROUND)
    draw = ImageDraw.Draw(img)

    c_dark = (30, 35, 44)
    c_indigo = (74, 88, 128)
    c_blue = (107, 143, 179)   # #6b8fb3
    c_teal = (107, 170, 179)   # #6baab3

    cols = WIDTH // PITCH
    rows = HEIGHT // PITCH

    for r in range(rows):
        y = (r + 0.5) * PITCH
        v = y / HEIGHT
        for c in range(cols):
            x = (c + 0.5) * PITCH
            u = x / WIDTH

            r1 = ribbon(u, v, 0.78 - 0.35 * u, 0.08, 4.5, 0.4, 0.14)
            r2 = ribbon(u, v, 0.25 + 0.22 * u, 0.07, 3.8, 1.9, 0.16)
            r3 = ribbon(u, v, 0.88 - 0.18 * u, 0.05, 5.6, 3.1, 0.11)

            val = 0.75 * r1 + 0.55 * r2 + 0.65 * r3
            val *= 1.0 - 0.55 * blob(u, v, 0.50, 0.46, 0.24, 0.24)
            val = max(0.0, min(1.0, val + grain(c, r) * 0.035))

            if val < 0.08:
                continue

            if val < 0.45:
                col = mix(c_dark, c_indigo, val / 0.45)
            elif val < 0.78:
                col = mix(c_indigo, c_blue, (val - 0.45) / 0.33)
            else:
                col = mix(c_blue, c_teal, (val - 0.78) / 0.22)

            rad = 0.8 + (val ** 1.15) * (PITCH * 0.36)
            draw.ellipse((x - rad, y - rad, x + rad, y + rad), fill=col)

    out = Path(__file__).with_suffix(".png")
    img.save(out)
    print(f"wrote {out} {img.size}")


if __name__ == "__main__":
    main()

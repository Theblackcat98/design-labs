#!/usr/bin/env python3
"""Isometric architectural lattice with wave-modulated muted blue nodes.

Draws a 60-degree isometric grid with subtle graphite hairlines and glowing
vertex dots that fade toward the center.
"""

import math
from pathlib import Path
from PIL import Image, ImageDraw

WIDTH, HEIGHT = 2400, 1400
BACKGROUND = "#121417"
STEP = 44


def blob(x, y, cx, cy, sx, sy):
    return math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2))


def energy(u, v):
    wave = 0.5 + 0.5 * math.sin(u * 9.0 + v * 5.0) * math.cos(u * 4.0 - v * 7.0)
    corner = (
        0.9 * blob(u, v, 0.90, 0.88, 0.30, 0.35)
        + 0.7 * blob(u, v, 0.12, 0.15, 0.25, 0.28)
        + 0.4 * blob(u, v, 0.78, 0.18, 0.22, 0.22)
    )
    val = (0.35 * wave + 0.65 * corner) * (1.0 - 0.65 * blob(u, v, 0.50, 0.46, 0.24, 0.25))
    return max(0.0, min(1.0, val))


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def main():
    img = Image.new("RGB", (WIDTH, HEIGHT), BACKGROUND)
    draw = ImageDraw.Draw(img)

    dy = STEP * math.sqrt(3) / 2
    cols = int(WIDTH / STEP) + 4
    rows = int(HEIGHT / dy) + 4

    base_line = (26, 29, 35)
    glow_line = (58, 78, 100)
    dim_dot = (42, 49, 59)
    blue_dot = (107, 143, 179)   # #6b8fb3
    teal_dot = (107, 170, 179)   # #6baab3

    pts = {}
    for r in range(-1, rows):
        y = r * dy
        offset = (STEP / 2) if (r % 2) else 0
        for c in range(-1, cols):
            x = c * STEP + offset
            pts[(r, c)] = (x, y, energy(x / WIDTH, y / HEIGHT))

    for (r, c), (x, y, e) in pts.items():
        neighbors = [(r, c + 1), (r + 1, c), (r + 1, c + (1 if r % 2 else -1))]
        for nr, nc in neighbors:
            if (nr, nc) in pts:
                nx, ny, ne = pts[(nr, nc)]
                avg = (e + ne) * 0.5
                if avg < 0.06:
                    continue
                draw.line([(x, y), (nx, ny)], fill=mix(base_line, glow_line, avg), width=1)

    for (x, y, e) in pts.values():
        if e < 0.08:
            continue
        rad = 1.2 + e * 3.0
        col = mix(dim_dot, blue_dot, min(1.0, e * 1.2)) if e < 0.7 else mix(blue_dot, teal_dot, (e - 0.7) / 0.3)
        draw.ellipse((x - rad, y - rad, x + rad, y + rad), fill=col)

    out = Path(__file__).with_suffix(".png")
    img.save(out)
    print(f"wrote {out} {img.size}")


if __name__ == "__main__":
    main()

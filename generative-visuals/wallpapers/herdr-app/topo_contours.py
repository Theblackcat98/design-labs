#!/usr/bin/env python3
"""Topographic contour lines over deep graphite with muted blue ridges.

Uses marching squares on a smooth multi-lobe heightfield to draw crisp
2400x1400 vector contour lines, keeping the center quiet for the Home prompt.
"""

import math
from pathlib import Path
from PIL import Image, ImageDraw

WIDTH, HEIGHT = 2400, 1400
BACKGROUND = "#121417"
GRID_W, GRID_H = 320, 186
LEVELS = 22


def blob(x, y, cx, cy, sx, sy):
    return math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2))


def height_at(u, v):
    h = (
        0.85 * blob(u, v, 0.88, 0.86, 0.28, 0.34)
        + 0.65 * blob(u, v, 0.14, 0.18, 0.26, 0.30)
        + 0.45 * blob(u, v, 0.72, 0.22, 0.22, 0.24)
        + 0.38 * blob(u, v, 0.28, 0.82, 0.25, 0.22)
        + 0.14 * math.sin(u * 7.5 + v * 3.2) * math.cos(v * 6.0 - u * 2.5)
    )
    # Quiet the center where the Home prompt sits
    h *= 1.0 - 0.58 * blob(u, v, 0.50, 0.46, 0.23, 0.24)
    return max(0.0, min(1.0, h))


def mix(c1, c2, t):
    return tuple(round(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))


def interp(p1, p2, v1, v2, level):
    if abs(v2 - v1) < 1e-9:
        return ((p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5)
    t = (level - v1) / (v2 - v1)
    return (p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t)


def main():
    img = Image.new("RGB", (WIDTH, HEIGHT), BACKGROUND)
    draw = ImageDraw.Draw(img)

    field = [
        [height_at(x / (GRID_W - 1), y / (GRID_H - 1)) for x in range(GRID_W)]
        for y in range(GRID_H)
    ]

    sx = WIDTH / (GRID_W - 1)
    sy = HEIGHT / (GRID_H - 1)
    low_col = (34, 39, 48)      # subtle graphite line
    mid_col = (68, 92, 118)     # slate blue
    high_col = (107, 143, 179)  # muted blue accent (#6b8fb3)

    for li in range(1, LEVELS):
        level = li / LEVELS
        major = li % 4 == 0
        t = (li / LEVELS) ** 1.1
        col = mix(low_col, mid_col, min(1.0, t * 1.4)) if t < 0.6 else mix(mid_col, high_col, (t - 0.6) / 0.4)
        width = 2 if major else 1

        for y in range(GRID_H - 1):
            for x in range(GRID_W - 1):
                v0 = field[y][x]
                v1 = field[y][x + 1]
                v2 = field[y + 1][x + 1]
                v3 = field[y + 1][x]

                pts = []
                p0 = (x * sx, y * sy)
                p1 = ((x + 1) * sx, y * sy)
                p2 = ((x + 1) * sx, (y + 1) * sy)
                p3 = (x * sx, (y + 1) * sy)

                if (v0 >= level) != (v1 >= level):
                    pts.append(interp(p0, p1, v0, v1, level))
                if (v1 >= level) != (v2 >= level):
                    pts.append(interp(p1, p2, v1, v2, level))
                if (v2 >= level) != (v3 >= level):
                    pts.append(interp(p2, p3, v2, v3, level))
                if (v3 >= level) != (v0 >= level):
                    pts.append(interp(p3, p0, v3, v0, level))

                if len(pts) == 2:
                    draw.line([pts[0], pts[1]], fill=col, width=width)
                elif len(pts) == 4:
                    draw.line([pts[0], pts[1]], fill=col, width=width)
                    draw.line([pts[2], pts[3]], fill=col, width=width)

    out = Path(__file__).with_suffix(".png")
    img.save(out)
    print(f"wrote {out} {img.size}")


if __name__ == "__main__":
    main()

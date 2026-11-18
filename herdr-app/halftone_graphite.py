#!/usr/bin/env python3
"""Graphite & muted-blue halftone dusk (cool counterpart to factory-home/halftone.py)."""

import math
from pathlib import Path
from PIL import Image, ImageDraw

WIDTH, HEIGHT = 2400, 1400
PITCH = 12
BACKGROUND = "#121417"

RAMP = [
    (0.00, "#1c2026"),
    (0.38, "#2e3d4f"),
    (0.70, "#4c6b8a"),
    (0.88, "#6b8fb3"),
    (0.96, "#89abc9"),
    (1.00, "#b8d0e6"),
]

SMALL, LARGE = 0.10, 0.43


def blob(x, y, cx, cy, sx, sy):
    return math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2))


def light(x, y):
    value = (
        0.92 * blob(x, y, 1.00, 1.04, 0.28, 0.36)
        + 0.32 * blob(x, y, 0.90, 0.44, 0.48, 0.58)
        + 0.55 * blob(x, y, 0.95, 0.48, 0.14, 0.46)
        + 0.50 * blob(x, y, 0.68, 0.80, 0.31, 0.24)
        + 0.20 * blob(x, y, 0.08, 0.04, 0.18, 0.12)
    )
    value *= 1 - 0.48 * blob(x, y, 0.50, 0.46, 0.24, 0.24)
    value = max(0.0, min(1.0, value))
    return value + 0.08


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def colour_of(value):
    stops = [(l, tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))) for l, h in RAMP]
    for (low, a), (high, b) in zip(stops, stops[1:]):
        if value <= high:
            return mix(a, b, 0 if high == low else (value - low) / (high - low))
    return stops[-1][1]


def grain(cx, cy):
    return ((cx * 7 + cy * 13) % 5) - 2


def main():
    image = Image.new("RGB", (WIDTH, HEIGHT), BACKGROUND)
    draw = ImageDraw.Draw(image)
    cols = WIDTH // PITCH
    rows = HEIGHT // PITCH
    for row in range(rows):
        y = (row + 0.5) * PITCH
        for col in range(cols):
            x = (col + 0.5) * PITCH
            value = light(x / WIDTH, y / HEIGHT) + grain(col, row) * 0.014
            if value <= 0.045:
                continue
            colour = colour_of(min(0.985, value))
            radius = max(0.9, (SMALL + (LARGE - SMALL) * value ** 1.2) * PITCH)
            radius *= 1 + grain(row, col) * 0.02
            draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=colour)
    out = Path(__file__).with_suffix(".png")
    image.save(out)
    print(f"wrote {out} {image.size}")


if __name__ == "__main__":
    main()

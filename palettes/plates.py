#!/usr/bin/env python3
"""Render horizontal halftone plates from halftone-inks.json.

One plate per palette: its own five inks, its own screen shape, cell size and
angle, a ten-step tone scale of the same screen, the ink bar with hexes and the
spec block. Square output is 1440x900 (rendered 1600x1000, downscaled here for
the site at whatever size the caller wants).

    python3 plates.py                  # every palette -> ./plates/*.webp
    python3 plates.py ember-halftone   # one palette
    python3 plates.py '' /tmp/out      # all, elsewhere
"""
import json, math, pathlib
from PIL import Image, ImageDraw, ImageFont

SS = 2                     # supersample factor
W, H = 1600, 1000          # drawing canvas
OUT = (1440, 900)          # what lands on disk
M = 72
LEFT_X0, LEFT_X1 = M, 616
FIELD = (640, M, W - M, H - M)   # x0,y0,x1,y1

HERE = pathlib.Path(__file__).resolve().parent
FONT_DIRS = [
    pathlib.Path.home() / 'hermes/repos/storytold/pdfcraft/assets/fonts',
    pathlib.Path('/usr/share/fonts/truetype/dejavu'),
]

def pick(*names):
    for d in FONT_DIRS:
        for n in names:
            if (d / n).exists():
                return str(d / n)
    raise SystemExit('no font found for %s' % (names,))

SANS = pick('Inter-SemiBold.ttf', 'DejaVuSans-Bold.ttf')
SANS_MED = pick('Inter-Medium.ttf', 'DejaVuSans.ttf')
MONO = pick('JetBrainsMono-Regular.ttf', 'DejaVuSansMono.ttf')

def font(path, size):
    return ImageFont.truetype(path, int(size * SS))

def hex2rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def srgb2lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def lin2srgb(c):
    c = max(0.0, min(1.0, c))
    return 255.0 * (c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055)

def ramp_lut(stops, n=512):
    """Interpolate the 5 printed inks in linear light -> lookup by t in [0,1]."""
    cols = [hex2rgb(s['hex']) for s in stops]
    pos = [s['pos'] / 100.0 for s in stops]
    lin = [tuple(srgb2lin(c) for c in col) for col in cols]
    lut = []
    for k in range(n):
        t = k / (n - 1)
        for i in range(len(pos) - 1):
            if pos[i] <= t <= pos[i + 1]:
                f = (t - pos[i]) / max(1e-9, pos[i + 1] - pos[i])
                c = tuple(lin[i][j] + (lin[i + 1][j] - lin[i][j]) * f for j in range(3))
                lut.append(tuple(int(round(lin2srgb(v))) for v in c))
                break
        else:
            lut.append(cols[-1] if t > 0.5 else cols[0])
    return lut

def lum(rgb):
    r, g, b = (srgb2lin(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

def poly(cx, cy, pts, ang):
    ca, sa = math.cos(ang), math.sin(ang)
    out = []
    for x, y in pts:
        out.append((cx + x * ca - y * sa, cy + x * sa + y * ca))
    return out

def draw_screen(img, box, stops, shape, cell, angle_deg, bg):
    """Halftone a left->right gradient of the palette inks inside box."""
    lut = ramp_lut(stops)
    x0, y0, x1, y1 = [v * SS for v in box]
    w, h = x1 - x0, y1 - y0
    p = cell * (box[2] - box[0]) / 520.0 * SS
    ang = math.radians(angle_deg)
    d = ImageDraw.Draw(img)
    ca, sa = math.cos(ang), math.sin(ang)
    # basis vectors
    ux, uy = ca * p, sa * p
    vx, vy = -sa * p, ca * p
    diag = math.hypot(w, h)
    n = int(diag / p) + 3
    cx0, cy0 = (x0 + x1) / 2, (y0 + y1) / 2
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            cx = cx0 + i * ux + j * vx
            cy = cy0 + i * uy + j * vy
            if not (x0 - p <= cx <= x1 + p and y0 - p <= cy <= y1 + p):
                continue
            t = (cx - x0) / w
            t = 0.0 if t < 0 else (1.0 if t > 1 else t)
            ink = lut[int(t * (len(lut) - 1))]
            a = t
            if shape == 'Bayer 4x4':
                bx = int((cx - x0) / (p * 0.999)) % 4
                by = int((cy - y0) / (p * 0.999)) % 4
                if a * 1.02 <= (BAYER[by][bx] + 0.5) / 16.0:
                    continue
                r = p * 0.46
                d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=ink)
            elif shape in ('Line screen', 'Diagonal hatch'):
                th = max(0.6 * SS, p * a * 1.25)
                L = p * 0.85
                d.polygon(poly(cx, cy, [(-th / 2, -L), (th / 2, -L), (th / 2, L), (-th / 2, L)],
                               ang + math.pi / 2), fill=ink)
            elif shape == 'Open ring':
                R = p * 0.5 * math.sqrt(max(a, 0.0))
                if R < 0.8 * SS:
                    continue
                d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=ink)
                Ri = R * 0.55
                d.ellipse([cx - Ri, cy - Ri, cx + Ri, cy + Ri], fill=bg)
            elif shape == 'Plus sign':
                s = p * 0.95 * math.sqrt(max(a, 0.0))
                b = s * 0.34
                pts = [(-b / 2, -s / 2), (b / 2, -s / 2), (b / 2, -b / 2), (s / 2, -b / 2),
                       (s / 2, b / 2), (b / 2, b / 2), (b / 2, s / 2), (-b / 2, s / 2),
                       (-b / 2, b / 2), (-s / 2, b / 2), (-s / 2, -b / 2), (-b / 2, -b / 2)]
                d.polygon(poly(cx, cy, pts, ang), fill=ink)
            elif shape == 'Triangle':
                a2 = a if a <= 0.5 else 1 - a
                s = p * 1.02 * math.sqrt(max(a2, 0.0) * 2)
                if s < 0.7 * SS:
                    continue
                hh = s * 0.866
                if a <= 0.5:
                    pts = [(0, -hh * 0.66), (s / 2, hh * 0.34), (-s / 2, hh * 0.34)]
                else:
                    pts = [(0, hh * 0.66), (-s / 2, -hh * 0.34), (s / 2, -hh * 0.34)]
                d.polygon(poly(cx, cy, pts, ang), fill=ink)
            elif shape == 'Diamond':
                s = p * 0.98 * math.sqrt(max(a, 0.0))
                pts = [(0, -s / 2), (s / 2, 0), (0, s / 2), (-s / 2, 0)]
                d.polygon(poly(cx, cy, pts, 0), fill=ink)
            elif shape == 'Square dot':
                s = p * 0.92 * math.sqrt(max(a, 0.0))
                pts = [(-s / 2, -s / 2), (s / 2, -s / 2), (s / 2, s / 2), (-s / 2, s / 2)]
                d.polygon(poly(cx, cy, pts, ang), fill=ink)
            else:  # Round dot
                R = p * 0.5 * math.sqrt(max(a, 0.0))
                if R < 0.5 * SS:
                    continue
                d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=ink)

def tracked(d, xy, text, fnt, fill, tracking=0):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=fnt, fill=fill)
        x += d.textlength(ch, font=fnt) + tracking * SS
    return x

def fit_lines(text, fnt, maxw, d):
    words, lines, cur = text.split(), [], ''
    for wd in words:
        t = (cur + ' ' + wd).strip()
        if d.textlength(t, font=fnt) <= maxw:
            cur = t
        else:
            lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)
    return lines

def render(pal, out_path):
    _orig_keys = set(pal)
    pal = dict(pal)
    pal.setdefault('var', '--halftone-' + pal['slug'])
    pal.setdefault('credit', 'GR8RSTUDIO.COM')
    pal.setdefault('shape', 'Round dot')
    pal.setdefault('cell', 6)
    pal.setdefault('angle', 45)
    given = 'shape' in pal and pal.get('shape')
    stops = pal['stops']
    paper = hex2rgb(stops[0]['hex'])
    inks = [hex2rgb(s['hex']) for s in stops]
    # text colour: whichever printed ink contrasts most with the paper
    ink = max(inks, key=lambda c: abs(lum(c) - lum(paper)))
    muted = tuple(int(paper[i] + (ink[i] - paper[i]) * 0.55) for i in range(3))
    faint = tuple(int(paper[i] + (ink[i] - paper[i]) * 0.28) for i in range(3))

    img = Image.new('RGB', (W * SS, H * SS), paper)
    d = ImageDraw.Draw(img)

    # ---- field ----
    bx0, by0, bx1, by1 = FIELD
    field_bg = Image.new('RGB', (int((bx1 - bx0) * SS), int((by1 - by0) * SS)), paper)
    draw_screen(field_bg, (0, 0, bx1 - bx0, by1 - by0), stops, pal['shape'], pal['cell'], pal['angle'], paper)
    img.paste(field_bg, (int(bx0 * SS), int(by0 * SS)))
    d.rectangle([bx0 * SS, by0 * SS, bx1 * SS - 1, by1 * SS - 1], outline=faint, width=SS)

    f_idx = font(MONO, 19)
    f_pill = font(MONO, 13)
    f_title = font(SANS, 74)
    f_var = font(MONO, 17)
    f_lab = font(MONO, 11.5)
    f_val = font(SANS, 27)
    f_name = font(MONO, 10.5)
    f_hex = font(MONO, 12)
    f_foot = font(MONO, 11.5)

    # ---- header: index + pill ----
    d.text((LEFT_X0 * SS, (M - 2) * SS), pal['index'], font=f_idx, fill=muted)
    pill = pal['tag']
    tw = d.textlength(pill, font=f_pill) + 12 * SS  # tracking adds per char below
    tw = sum(d.textlength(c, font=f_pill) + 1.6 * SS for c in pill) + 22 * SS
    ph, pr = 30 * SS, 15 * SS
    px1, py0 = (W - M) * SS, M * SS
    px0 = px1 - tw
    d.rounded_rectangle([px0, py0, px1, py0 + ph], radius=pr, outline=muted, width=int(1.4 * SS))
    tracked(d, (px0 + 11 * SS, py0 + 8 * SS), pill, f_pill, muted, 1.6)

    # ---- title ----
    y = 168
    lines = fit_lines(pal['name'], f_title, (LEFT_X1 - LEFT_X0) * SS, d)
    for ln in lines:
        d.text((LEFT_X0 * SS, y * SS), ln, font=f_title, fill=ink)
        y += 80
    y += 6
    d.text((LEFT_X0 * SS, y * SS), pal['var'], font=f_var, fill=muted)
    y += 38
    d.line([LEFT_X0 * SS, y * SS, LEFT_X1 * SS, y * SS], fill=faint, width=SS)

    # ---- spec rows ----
    if 'shape' in _orig_keys:
        rows = [('SHAPE', pal['shape']),
                ('CELL · ANGLE', '%d px · %d°' % (pal['cell'], pal['angle'])),
                ('MAPPED', '5 inks · OKLab')]
    else:
        rows = [('FAMILY', 'Halftone'),
                ('LOOP', '20 s · seamless'),
                ('MAPPED', '5 inks · OKLCH')]
    sy = 412
    for lab, val in rows:
        tracked(d, (LEFT_X0 * SS, sy * SS), lab, f_lab, muted, 1.7)
        d.text((LEFT_X0 * SS, (sy + 19) * SS), val, font=f_val, fill=ink)
        sy += 60

    # ---- tone scale: the same screen at ten fixed tones ----
    ty = 600
    tracked(d, (LEFT_X0 * SS, ty * SS), 'TONE SCALE', f_lab, muted, 1.7)
    rw = sum(d.textlength(c, font=f_lab) + 1.7 * SS for c in '0-100%')
    tracked(d, (LEFT_X1 * SS - rw, ty * SS), '0-100%', f_lab, muted, 1.7)
    sx0, sy0 = LEFT_X0, ty + 26
    sw = (LEFT_X1 - LEFT_X0) / 10.0
    for k in range(10):
        cl = int(round(k * sw * SS))
        cr = int(round((k + 1) * sw * SS))
        cell_img = Image.new('RGB', (cr - cl, int(40 * SS)), paper)
        tone = (k + 1) / 11.0
        draw_flat_screen(cell_img, (0, 0, (cr - cl) / SS, 40), stops, pal['shape'], pal['cell'],
                         pal['angle'], paper, tone, pitch=4.4)
        img.paste(cell_img, (int(sx0 * SS) + cl, int(sy0 * SS)))
        if k:
            d.line([int(sx0 * SS) + cl, sy0 * SS,
                    int(sx0 * SS) + cl, (sy0 + 40) * SS], fill=faint, width=SS)
    d.rectangle([sx0 * SS, sy0 * SS, LEFT_X1 * SS - 1, (sy0 + 40) * SS - 1], outline=faint, width=SS)

    # ---- ink bar ----
    iy = 726
    tracked(d, (LEFT_X0 * SS, (iy - 22) * SS), 'INK BAR', f_lab, muted, 1.7)
    tracked(d, ((LEFT_X0 + 96) * SS, (iy - 22) * SS), 'HEX · OKLCH', f_lab, muted, 1.7)
    cw = ((LEFT_X1 - LEFT_X0) - 4 * 6) / 5.0
    edge = tuple(int(paper[i] + (ink[i] - paper[i]) * 0.42) for i in range(3))
    for k, st in enumerate(stops):
        x = LEFT_X0 + k * (cw + 6)
        col = hex2rgb(st['hex'])
        d.rectangle([x * SS, iy * SS, (x + cw) * SS - 1, (iy + 66) * SS], fill=col,
                    outline=edge, width=SS)
        name = 'PAPER' if k == 0 else 'INK %d' % k
        tracked(d, (x * SS, (iy + 74) * SS), name, f_name, muted, 1.2)
        d.text((x * SS, (iy + 88) * SS), st['hex'], font=f_hex, fill=ink)

    # ---- footer ----
    fy = H - M + 4
    d.text((LEFT_X0 * SS, fy * SS), pal['var'], font=f_foot, fill=muted)
    right = pal['credit']
    rw = sum(d.textlength(c, font=f_foot) + 1.4 * SS for c in right)
    tracked(d, ((W - M) * SS - rw, fy * SS), right, f_foot, muted, 1.4)

    out = img.resize((W, H), Image.LANCZOS).resize(OUT, Image.LANCZOS)
    out.save(out_path, 'WEBP', quality=90, method=6)
    return out_path


def draw_flat_screen(img, box, stops, shape, cell, angle_deg, bg, tone, pitch=None):
    lut = ramp_lut(stops)
    x0, y0, x1, y1 = [v * SS for v in box]
    w, h = x1 - x0, y1 - y0
    p = (pitch if pitch else cell * (box[2] - box[0]) / 520.0) * SS
    ang = math.radians(angle_deg)
    d = ImageDraw.Draw(img)
    ca, sa = math.cos(ang), math.sin(ang)
    ux, uy = ca * p, sa * p
    vx, vy = -sa * p, ca * p
    diag = math.hypot(w, h)
    n = int(diag / p) + 3
    cx0, cy0 = (x0 + x1) / 2, (y0 + y1) / 2
    ink = lut[int(tone * (len(lut) - 1))]
    a = tone
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            cx = cx0 + i * ux + j * vx
            cy = cy0 + i * uy + j * vy
            if not (x0 - p <= cx <= x1 + p and y0 - p <= cy <= y1 + p):
                continue
            if shape == 'Bayer 4x4':
                bx = int((cx - x0) / (p * 0.999)) % 4
                by = int((cy - y0) / (p * 0.999)) % 4
                if a <= (BAYER[by][bx] + 0.5) / 16.0:
                    continue
                r = p * 0.46
                d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=ink)
            elif shape in ('Line screen', 'Diagonal hatch'):
                th = max(0.6 * SS, p * a * 1.25)
                L = p * 0.85
                d.polygon(poly(cx, cy, [(-th / 2, -L), (th / 2, -L), (th / 2, L), (-th / 2, L)],
                               ang + math.pi / 2), fill=ink)
            elif shape == 'Open ring':
                R = p * 0.5 * math.sqrt(max(a, 0.0))
                if R < 0.8 * SS:
                    continue
                d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=ink)
                Ri = R * 0.55
                d.ellipse([cx - Ri, cy - Ri, cx + Ri, cy + Ri], fill=bg)
            elif shape == 'Plus sign':
                s = p * 0.95 * math.sqrt(max(a, 0.0))
                b = s * 0.34
                pts = [(-b / 2, -s / 2), (b / 2, -s / 2), (b / 2, -b / 2), (s / 2, -b / 2),
                       (s / 2, b / 2), (b / 2, b / 2), (b / 2, s / 2), (-b / 2, s / 2),
                       (-b / 2, b / 2), (-s / 2, b / 2), (-s / 2, -b / 2), (-b / 2, -b / 2)]
                d.polygon(poly(cx, cy, pts, ang), fill=ink)
            elif shape == 'Triangle':
                a2 = a if a <= 0.5 else 1 - a
                s = p * 1.02 * math.sqrt(max(a2, 0.0) * 2)
                if s < 0.7 * SS:
                    continue
                hh = s * 0.866
                if a <= 0.5:
                    pts = [(0, -hh * 0.66), (s / 2, hh * 0.34), (-s / 2, hh * 0.34)]
                else:
                    pts = [(0, hh * 0.66), (-s / 2, -hh * 0.34), (s / 2, -hh * 0.34)]
                d.polygon(poly(cx, cy, pts, ang), fill=ink)
            elif shape == 'Diamond':
                s = p * 0.98 * math.sqrt(max(a, 0.0))
                pts = [(0, -s / 2), (s / 2, 0), (0, s / 2), (-s / 2, 0)]
                d.polygon(poly(cx, cy, pts, 0), fill=ink)
            elif shape == 'Square dot':
                s = p * 0.92 * math.sqrt(max(a, 0.0))
                pts = [(-s / 2, -s / 2), (s / 2, -s / 2), (s / 2, s / 2), (-s / 2, s / 2)]
                d.polygon(poly(cx, cy, pts, ang), fill=ink)
            else:
                R = p * 0.5 * math.sqrt(max(a, 0.0))
                if R < 0.5 * SS:
                    continue
                d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=ink)


if __name__ == '__main__':
    import sys
    src = next((a for a in sys.argv[1:] if a.endswith('.json')), None)
    data = json.loads((HERE / (src or 'halftone-inks.json')).read_text())
    args = sys.argv[1:]
    outdir = HERE / 'plates'
    only = None
    for a in args:
        if a.endswith('.json'):      # source data file
            continue
        if a.endswith('/') or pathlib.Path(a).is_absolute():
            outdir = pathlib.Path(a)
        else:
            only = a
    outdir.mkdir(parents=True, exist_ok=True)
    for pal in data['palettes']:
        if only and pal['slug'] != only:
            continue
        p = outdir / (pal['slug'] + '.webp')
        render(pal, p)
        print(p.name, p.stat().st_size, flush=True)

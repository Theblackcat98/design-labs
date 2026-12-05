#!/usr/bin/env python3
"""Render one horizontal set plate per palette set in palettes.json.

Where plates.py redraws the halftone cards, this draws every OTHER set as a
single landscape plate: the whole set's bands, in the way its own cards paint
them (continuous ramps, stepped 50-900 blocks, duotone slices), under a header
carrying the set's title, handle and shape.

    python3 setplates.py                  # every set except halftone -> ./setplates/
    python3 setplates.py yahyavision out  # one set
"""
import json, math, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
SS = 2
W, H = 1440, 900
OUT = (1440, 900)
M = 64

FONT_DIRS = [pathlib.Path.home() / 'hermes/repos/storytold/pdfcraft/assets/fonts',
             pathlib.Path('/usr/share/fonts/truetype/dejavu')]


def pick(*names):
    for d in FONT_DIRS:
        for n in names:
            if (d / n).exists():
                return str(d / n)
    raise SystemExit('no font for %s' % (names,))


SANS = pick('Inter-SemiBold.ttf', 'DejaVuSans-Bold.ttf')
SANS_MED = pick('Inter-Medium.ttf', 'DejaVuSans.ttf')
MONO = pick('JetBrainsMono-Regular.ttf', 'DejaVuSansMono.ttf')

SKIP = {'zahragr8r'}   # has per-palette plates of its own

THEMES = {
    'aecyydesign':     dict(paper='#0E0F12', text='#EFEFF2', muted='#A6AAB3', rule='#2B2D33', metal=True, dark=True),
    'yahyavision':     dict(paper='#09090F', text='#F3F1F7', muted='#A29CAE', rule='#24222C', dark=True),
    'volkanakielle':   dict(paper='#F7F6F2', text='#16181C', muted='#6C7076', rule='#DCDBD5'),
    'double_burger_2': dict(paper='#FFFCF0', text='#100F0F', muted='#6F6E69', rule='#E2DFD2'),
    'seanaiux':        dict(paper='#FBFBFD', text='#14161A', muted='#6F737B', rule='#E4E5E9'),
    'houssamdesigner': dict(paper='#FAF7F2', text='#171412', muted='#776F66', rule='#E6DFD4'),
    'heyyashd':        dict(paper='#FDF8F4', text='#1B1512', muted='#7A6C63', rule='#ECDFD5'),
}


def hex2rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def srgb2lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lin2srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055) * 255.0


def lut(stops, n=2048):
    """Colour ramp through the printed stops, interpolated in linear light."""
    pos = np.array([s['pos'] / 100.0 for s in stops])
    cols = np.array([[srgb2lin(c) for c in hex2rgb(s['hex'])] for s in stops])
    out = np.zeros((n, 3))
    for k in range(3):
        out[:, k] = np.interp(np.linspace(0, 1, n), pos, cols[:, k])
    return np.stack([lin2srgb(out[:, k]) for k in range(3)], axis=1).astype(np.uint8)


def ramp_img(width, height, stops):
    """Smooth horizontal ramp, width x height, as a PIL image."""
    row = lut(stops)[np.linspace(0, 2047, width).astype(int)].reshape(1, width, 3)
    arr = np.repeat(row, height, axis=0)
    return Image.fromarray(arr, 'RGB')


def blocks_img(width, height, stops, paper, seam_alpha=0.22):
    """Discrete blocks, one per step, with a seam."""
    n = len(stops)
    arr = np.zeros((height, width, 3), dtype=np.uint8)
    for k, st in enumerate(stops):
        a = int(round(k * width / n)); b = int(round((k + 1) * width / n))
        arr[:, a:b] = hex2rgb(st['hex'])
    im = Image.fromarray(arr, 'RGB')
    d = ImageDraw.Draw(im)
    for k in range(1, n):
        x = int(round(k * width / n))
        d.line([(x, 0), (x, height)], fill=(0, 0, 0), width=max(1, SS // 2))
    return im


def duotone_img(width, height, stops, paper):
    """One slice per step, each slice its own left->right gradient."""
    n = len(stops)
    arr = np.zeros((height, width, 3), dtype=np.uint8)
    for k, st in enumerate(stops):
        a = int(round(k * width / n)); b = int(round((k + 1) * width / n))
        w = max(1, b - a)
        c0 = np.array([srgb2lin(c) for c in hex2rgb(st['from'])])
        c1 = np.array([srgb2lin(c) for c in hex2rgb(st['to'])])
        t = np.linspace(0, 1, w)[:, None]
        seg = lin2srgb(c0 + (c1 - c0) * t).astype(np.uint8).reshape(1, w, 3)
        arr[:, a:b] = np.repeat(seg, height, axis=0)
    im = Image.fromarray(arr, 'RGB')
    d = ImageDraw.Draw(im)
    for k in range(1, n):
        x = int(round(k * width / n))
        d.line([(x, 0), (x, height)], fill=(0, 0, 0), width=max(1, SS // 2))
    return im


def tracked(d, xy, text, fnt, fill, tracking=0):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=fnt, fill=fill)
        x += d.textlength(ch, font=fnt) + tracking * SS
    return x


def tracked_w(d, text, fnt, tracking=0):
    return sum(d.textlength(c, font=fnt) + tracking * SS for c in text)


def shade(img, amount=0.16):
    """Vertical light falloff, for the metal plates."""
    w, h = img.size
    y = np.linspace(-1, 1, h)[:, None, None]
    arr = np.asarray(img).astype(np.float32)
    arr = arr * (1.0 - amount * y ** 2)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')


def render_set(st, index, total, out_path):
    th = THEMES.get(st['id'], dict(paper='#FAF7F0', text='#17150F', muted='#6E6759', rule='#E2DCD0'))
    paper, text, muted, rule = (hex2rgb(th['paper']), hex2rgb(th['text']),
                                hex2rgb(th['muted']), hex2rgb(th['rule']))
    palettes = st['palettes']
    n = len(palettes)
    kind = st['kind']
    cols = 2 if n <= 10 else 4
    rows = math.ceil(n / cols)

    img = Image.new('RGB', (W * SS, H * SS), paper)
    d = ImageDraw.Draw(img)

    f_kick = ImageFont.truetype(MONO, int(11.5 * SS))
    f_title = ImageFont.truetype(SANS, int(50 * SS))
    f_meta = ImageFont.truetype(MONO, int(13 * SS))
    f_name = ImageFont.truetype(SANS_MED, int(15 * SS))
    f_val = ImageFont.truetype(MONO, int(12 * SS))
    f_foot = ImageFont.truetype(MONO, int(11.5 * SS))

    # ---- header ----
    kick = 'SET %02d / %02d' % (index, total)
    tracked(d, (M * SS, 62 * SS), kick, f_kick, muted, 2.0)
    d.text((M * SS, 84 * SS), st['title'], font=f_title, fill=text)
    meta = '%d palettes · %d stops · %s' % (n, len(palettes[0]['stops']),
                                            '9-step ramps' if kind == 'ramp' else ('two-way gradients' if kind == 'duotone' else 'fixed stops'))
    d.text((M * SS, 152 * SS), meta, font=f_meta, fill=muted)
    # handle pill, top right
    pill = '@' + st['handle']
    pw = tracked_w(d, pill, f_kick, 1.6) + 24 * SS
    px1, py0 = (W - M) * SS, 62 * SS
    d.rounded_rectangle([px1 - pw, py0, px1, py0 + 28 * SS], radius=14 * SS,
                        outline=rule, width=int(1.3 * SS))
    tracked(d, (px1 - pw + 12 * SS, py0 + 7 * SS), pill, f_kick, muted, 1.6)
    d.line([M * SS, 190 * SS, (W - M) * SS, 190 * SS], fill=rule, width=SS)

    # ---- grid ----
    top, bottom = 214, H - 74
    gapx, gapy = 24, 22
    cw = ((W - 2 * M) - gapx * (cols - 1)) / cols
    rh = ((bottom - top) - gapy * (rows - 1)) / rows
    band_h = max(26, rh - 38)

    for i, pal in enumerate(palettes):
        c, r = i % cols, i // cols
        x = M + c * (cw + gapx)
        y = top + r * (rh + gapy)
        bw, bh = cw, band_h
        if kind == 'duotone':
            band = duotone_img(int(bw * SS), int(bh * SS), pal['stops'], paper)
        elif kind == 'ramp':
            band = blocks_img(int(bw * SS), int(bh * SS), pal['stops'], paper)
        else:
            band = ramp_img(int(bw * SS), int(bh * SS), pal['stops'])
            if th.get('metal'):
                band = shade(band, 0.20)
        img.paste(band, (int(x * SS), int(y * SS)))
        # a band's own edge colour decides its hairline: light on dark inks, dark on pale ones
        edge_cols = [hex2rgb(s0['hex']) for s0 in pal['stops'] if 'hex' in s0] or \
                    [hex2rgb(pal['stops'][0]['from']), hex2rgb(pal['stops'][-1]['to'])]
        mean_lum = sum(sum(c) for c in edge_cols) / (3.0 * len(edge_cols))
        if mean_lum < 96:                      # dark band: lift its edge off a dark page
            outline = tuple(int(paper[k] + (255 - paper[k]) * 0.24) for k in range(3))
        else:                                  # light band: shave the edge darker
            base = edge_cols[0]
            outline = tuple(int(base[k] * 0.82) for k in range(3))
        d.rectangle([x * SS, y * SS, (x + bw) * SS - 1, (y + bh) * SS - 1],
                    outline=outline, width=SS)

        # caption
        cy = y + bh + 9
        tag = pal.get('tag')
        name = pal['name']
        d.text((x * SS, cy * SS), name, font=f_name, fill=text)
        if tag:
            nx = x + d.textlength(name, font=f_name) / SS + 7
            tracked(d, (nx * SS, (cy + 2) * SS), str(tag).upper(), f_val, muted, 1.4)
        stops = pal['stops']
        if 'pos' in stops[0]:
            val = '%s → %s' % (stops[0]['hex'], stops[-1]['hex'])
        elif 'from' in stops[0]:
            val = '%s → %s' % (stops[0]['step'], stops[-1]['step'])
        else:
            val = '%s → %s' % (stops[0]['step'], stops[-1]['step'])
        d.text((x * SS, (cy + 18) * SS), val, font=f_val, fill=muted)

    # ---- footer ----
    fy = H - 44
    d.text((M * SS, fy * SS), 'theblackcat98.github.io/TheBlackCat/collections/palette-shelf',
           font=f_foot, fill=muted)
    right = st['tweet'].replace('https://', '')
    rw = tracked_w(d, right, f_foot, 0)
    tracked(d, ((W - M) * SS - rw, fy * SS), right, f_foot, muted, 0)

    out = img.resize((W, H), Image.LANCZOS).resize(OUT, Image.LANCZOS)
    out.save(out_path, 'WEBP', quality=88, method=6)
    return out_path


if __name__ == '__main__':
    doc = json.loads((HERE / 'palettes.json').read_text())
    sets = [s for s in doc['sets'] if s['id'] not in SKIP]
    outdir = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else HERE / 'setplates'
    outdir.mkdir(parents=True, exist_ok=True)
    only = sys.argv[1] if len(sys.argv) > 1 else None
    for i, st in enumerate(sets, 1):
        if only and st['id'] != only and st['series'] != only:
            continue
        p = outdir / (st['series'] + '.webp')
        render_set(st, i, len(sets), p)
        print(p.name, p.stat().st_size, flush=True)

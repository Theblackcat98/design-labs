#!/usr/bin/env python3
"""Render one landscape plate per palette, in that set's own card idiom.

Each post's cards were studied and rebuilt here rather than reused: the metal
library paints the ramp as the page and specs it in hex/RGB/CMYK; yahyavision
runs a dark sidebar with the gradient beside it; volkanakielle lets the token
colour be the page; the Flexoki cards are a spec sheet with a rotated footer;
the OKLCH and hue-family cards put a vertical ramp beside a big name with a dot
texture; the duotone cards stack two-way rows.

    python3 plate_sets.py                 # every palette of every set -> ./plates/<series>/
    python3 plate_sets.py gradients 3     # first 3 of one set (for review)
"""
import json, math, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
SS = 2
W, H = 1440, 900
M = 64

FONT_DIRS = [pathlib.Path.home() / 'hermes/repos/storytold/pdfcraft/assets/fonts',
             pathlib.Path('/usr/share/fonts/truetype/dejavu'),
             pathlib.Path('/usr/share/fonts/truetype/liberation')]


def pick(*names):
    for d in FONT_DIRS:
        for n in names:
            if (d / n).exists():
                return str(d / n)
    raise SystemExit('no font for %s' % (names,))


SANS = pick('Inter-SemiBold.ttf', 'DejaVuSans-Bold.ttf')
SANS_MED = pick('Inter-Medium.ttf', 'DejaVuSans.ttf')
SANS_REG = pick('Inter-Regular.ttf', 'DejaVuSans.ttf')
SERIF = pick('LiberationSerif-Bold.ttf', 'DejaVuSerif-Bold.ttf')
MONO = pick('JetBrainsMono-Regular.ttf', 'DejaVuSansMono.ttf')


def F(path, size):
    return ImageFont.truetype(path, int(size * SS))


def hex2rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def srgb2lin(c):
    c = np.asarray(c, dtype=np.float64) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lin2srgb(c):
    c = np.clip(np.asarray(c, dtype=np.float64), 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055) * 255.0


def lum(rgb):
    r, g, b = srgb2lin(rgb)
    return float(0.2126 * r + 0.7152 * g + 0.0722 * b)


def ink_on(bg, dark=(18, 17, 15), light=(250, 248, 243)):
    return light if lum(bg) < 0.42 else dark


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def cmyk(rgb):
    r, g, b = [v / 255.0 for v in rgb]
    k = 1 - max(r, g, b)
    if k >= 0.999:
        return (0, 0, 0, 100)
    c = (1 - r - k) / (1 - k)
    m = (1 - g - k) / (1 - k)
    y = (1 - b - k) / (1 - k)
    return tuple(int(round(v * 100)) for v in (c, m, y, k))


def ramp(stops, n=1024):
    """RGB ramp through the printed stops, interpolated in linear light."""
    pos = np.array([s['pos'] / 100.0 for s in stops])
    cols = np.array([srgb2lin(hex2rgb(s['hex'])) for s in stops])
    out = np.zeros((n, 3))
    t = np.linspace(0, 1, n)
    for k in range(3):
        out[:, k] = np.interp(t, pos, cols[:, k])
    return np.stack([lin2srgb(out[:, k]) for k in range(3)], axis=1).astype(np.uint8)


def vgrad(w, h, stops):
    """Per-row vertical ramp, interpolated in linear light - no repeat banding."""
    pos = np.array([s['pos'] / 100.0 for s in stops])
    cols = np.array([srgb2lin(hex2rgb(s['hex'])) for s in stops])
    t = np.linspace(0, 1, int(h))
    out = np.zeros((int(h), 3))
    for k in range(3):
        out[:, k] = np.interp(t, pos, cols[:, k])
    row = np.stack([lin2srgb(out[:, k]) for k in range(3)], axis=1).astype(np.uint8)
    arr = np.repeat(row[:, None, :], int(w), axis=1)
    return Image.fromarray(arr, 'RGB')


def grad_img(w, h, cols_arr, vertical=True):
    """Width x height image from an Nx3 uint8 array."""
    if vertical:
        arr = np.repeat(cols_arr.reshape(-1, 1, 3), w, axis=1)
        arr = np.repeat(arr, 1, axis=0)
        arr = np.repeat(arr, h // arr.shape[0] + 1, axis=0)[:h]
    else:
        row = cols_arr[np.linspace(0, len(cols_arr) - 1, w).astype(int)].reshape(1, w, 3)
        arr = np.repeat(row, h, axis=0)
    return Image.fromarray(arr, 'RGB')


def dot_texture(w, h, colour, pitch=9, alpha=26):
    """Low-contrast halftone dot field, as the OKLCH/hue cards paint it."""
    img = Image.new('L', (int(w), int(h)), 0)
    d = ImageDraw.Draw(img)
    for y in range(0, int(h), pitch):
        for x in range(0, int(w), pitch):
            t = 1.0 - (y / float(h))
            r = pitch * 0.30 * math.sqrt(max(0.0, t))
            if r < 0.6:
                continue
            d.ellipse([x - r, y - r, x + r, y + r], fill=alpha)
    return img


def words(d, xy, text, font, fill, tracking=0.0):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill)
        x += d.textlength(ch, font=font) + tracking * SS
    return x


def words_w(d, text, font, tracking=0.0):
    return sum(d.textlength(c, font=font) + tracking * SS for c in text)


def fit(d, text, font, maxw):
    out, cur = [], ''
    for wd in text.split():
        t = (cur + ' ' + wd).strip()
        if d.textlength(t, font=font) <= maxw:
            cur = t
        else:
            if cur:
                out.append(cur)
            cur = wd
    if cur:
        out.append(cur)
    return out


def slugify(s):
    import re
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def source_line(set_meta):
    return set_meta['tweet'].replace('https://', '')


# ---------------------------------------------------------------- template 1: metal
def plate_metal(pal, st):
    """The card paints the ramp as the whole page and specs it in hex/RGB/CMYK."""
    stops = pal['stops']
    img = Image.new('RGB', (W * SS, H * SS), (14, 15, 18))
    # ramp panel on the left two-thirds, vertical
    pw = int(W * 0.63)
    panel = vgrad(pw * SS, H * SS, stops)
    img.paste(panel, (0, 0))
    d = ImageDraw.Draw(img)

    f_big = F(SANS, 64)
    f_var = F(MONO, 15)
    f_idx = F(MONO, 13)
    f_lab = F(MONO, 11)
    f_hex = F(SANS, 26)
    f_row = F(MONO, 12)
    f_pill = F(MONO, 11)

    # what the page is showing decides the text colour at each end
    top = hex2rgb(stops[0]['hex'])
    bottom = hex2rgb(stops[-1]['hex'])

    # right-hand spec column
    x0 = pw + 48
    d.rectangle([pw * SS, 0, W * SS, H * SS], fill=(14, 15, 18))
    d.line([pw * SS, 0, pw * SS, H * SS], fill=(58, 60, 66), width=SS)

    words(d, (x0 * SS, 56 * SS), pal['index'], f_idx, (140, 143, 150), 1.8)
    y = 92
    for ln in fit(d, pal['name'], f_big, (W - x0 - M) * SS)[:2]:
        d.text((x0 * SS, y * SS), ln, font=f_big, fill=(240, 240, 244))
        y += 68
    d.text((x0 * SS, (y + 4) * SS), pal.get('slug') and ('--' + pal['slug']) or '', font=f_var, fill=(140, 143, 150))
    y += 40
    d.line([x0 * SS, y * SS, (W - M) * SS, y * SS], fill=(52, 54, 60), width=SS)

    y += 26
    for stop in stops:
        rgb = hex2rgb(stop['hex'])
        d.rectangle([x0 * SS, y * SS, (x0 + 34) * SS, (y + 34) * SS], fill=rgb,
                    outline=mix(rgb, (255, 255, 255), 0.34), width=SS)
        d.text(((x0 + 46) * SS, (y + 2) * SS), stop['hex'], font=f_hex, fill=(238, 238, 242))
        d.text(((x0 + 46) * SS, (y + 34) * SS),
               'RGB %3d %3d %3d   CMYK %3d %3d %3d %3d' % (rgb + cmyk(rgb)),
               font=f_row, fill=(150, 153, 160))
        words(d, ((W - M - 44) * SS, (y + 12) * SS), '%d%%' % stop['pos'], f_pill, (150, 153, 160), 1.2)
        y += 58

    # spine on the ramp panel with the two end labels
    d.line([56 * SS, 0, 56 * SS, H * SS], fill=mix(top, (0, 0, 0), 0.35), width=SS)
    words(d, (78 * SS, 56 * SS), 'METAL GRADIENT LIBRARY', f_lab, ink_on(top), 2.2)
    words(d, (78 * SS, (H - 54) * SS), '@' + st['handle'], f_lab, ink_on(bottom), 2.0)
    return img


# ---------------------------------------------------------------- template 2: gradients
def plate_gradient(pal, st):
    """yahyavision: dark sidebar carrying the text, gradient beside it."""
    stops = pal['stops']
    img = Image.new('RGB', (W * SS, H * SS), hex2rgb(stops[0]['hex']))
    d = ImageDraw.Draw(img)
    sb = int(W * 0.30)
    img.paste(grad_img(W * SS - sb * SS, H * SS, ramp(stops, 512)), (sb * SS, 0))
    d.rectangle([0, 0, sb * SS, H * SS], fill=hex2rgb(stops[0]['hex']))
    d.line([sb * SS, 0, sb * SS, H * SS], fill=mix(hex2rgb(stops[0]['hex']), (255, 255, 255), 0.18), width=SS)

    tc = ink_on(hex2rgb(stops[0]['hex']))
    mut = mix(tc, hex2rgb(stops[0]['hex']), 0.42)

    f_big = F(SANS, 52)
    f_idx = F(MONO, 13)
    f_var = F(MONO, 13)
    f_pill = F(MONO, 10.5)
    f_small = F(MONO, 11)

    words(d, (40 * SS, 52 * SS), pal['index'], f_idx, mut, 1.8)
    pill = (pal.get('tag') or 'GRADIENT').upper()
    pw = words_w(d, pill, f_pill, 1.5) + 26 * SS
    d.rounded_rectangle([(sb - 40) * SS - pw, 48 * SS, (sb - 40) * SS, 76 * SS], radius=14 * SS,
                        outline=mut, width=int(1.2 * SS))
    words(d, ((sb - 40) * SS - pw + 12 * SS, 54 * SS), pill, f_pill, mut, 1.5)

    y = 150
    for ln in fit(d, pal['name'], f_big, (sb - 76) * SS)[:3]:
        d.text((40 * SS, y * SS), ln, font=f_big, fill=tc)
        y += 56
    d.text((40 * SS, (y + 8) * SS), '--' + slugify(pal['name']), font=f_var, fill=mut)

    # FROM / VIA / TO along the bottom of the sidebar
    y = H - 250
    d.line([40 * SS, y * SS, (sb - 40) * SS, y * SS], fill=mix(tc, hex2rgb(stops[0]['hex']), 0.75), width=SS)
    y += 16
    labels = ['FROM', 'VIA', 'TO'] if len(stops) >= 3 else ['FROM', 'TO']
    pick_idx = [0, len(stops) // 2, len(stops) - 1] if len(stops) >= 3 else [0, len(stops) - 1]
    for lab, i in zip(labels, pick_idx):
        words(d, (40 * SS, y * SS), lab, f_small, mut, 1.9)
        d.text((40 * SS, (y + 18) * SS), stops[i]['hex'], font=f_var, fill=tc)
        y += 52
    d.text((40 * SS, (H - 76) * SS), '@' + st['handle'], font=f_small, fill=mut)
    d.text((40 * SS, (H - 56) * SS), '%d° · %d stops' % (180, len(stops)), font=f_small, fill=mut)
    return img


# ---------------------------------------------------------------- template 3: tokens
def plate_token(pal, st):
    """volkanakielle: the token colour IS the page."""
    stops = pal['stops']
    bg = hex2rgb(stops[0]['hex'])
    img = Image.new('RGB', (W * SS, H * SS), bg)
    d = ImageDraw.Draw(img)
    tc = ink_on(bg)
    mut = mix(tc, bg, 0.45)

    f_big = F(SANS, 96)
    f_var = F(MONO, 16)
    f_idx = F(MONO, 13)
    f_pill = F(MONO, 11)
    f_small = F(MONO, 11)

    words(d, (M * SS, 60 * SS), pal['index'], f_idx, mut, 1.9)
    d.text((M * SS, 96 * SS), (('--' + slugify(pal['name'])).lower()), font=f_var, fill=mut)
    y = 150
    for ln in fit(d, pal['name'], f_big, (W - 2 * M) * SS)[:2]:
        d.text((M * SS, y * SS), ln, font=f_big, fill=tc)
        y += 100

    # role pill
    if pal.get('tag'):
        pill = str(pal['tag']).upper()
        pw = words_w(d, pill, f_pill, 1.6) + 28 * SS
        d.rounded_rectangle([(W - M) * SS - pw, 56 * SS, (W - M) * SS, 86 * SS], radius=15 * SS,
                            outline=mut, width=int(1.2 * SS))
        words(d, ((W - M) * SS - pw + 12 * SS, 63 * SS), pill, f_pill, mut, 1.6)

    # hex list on the right, filling the space under the pill
    f_hexrow = F(MONO, 12.5)
    lx = W - M - 300
    ly = 170
    for s_step in stops:
        d.text((lx * SS, ly * SS), str(s_step['step']).rjust(3), font=f_hexrow, fill=mut)
        d.text(((lx + 48) * SS, ly * SS), s_step['hex'], font=f_hexrow, fill=tc)
        ly += 27

    # the ramp itself: ten blocks along the bottom
    by, bh = H - 250, 150
    d.text((M * SS, (by - 34) * SS), '50 → 900', font=f_small, fill=mut)
    n = len(stops)
    bw = (W - 2 * M) / float(n)
    for i, s in enumerate(stops):
        x = M + i * bw
        d.rectangle([x * SS, by * SS, (x + bw) * SS - 1, (by + bh) * SS], fill=hex2rgb(s['hex']))
        words(d, ((x + 6) * SS, (by + bh + 8) * SS), str(s['step']), f_small, mut, 0.6)
    d.rectangle([M * SS, by * SS, (W - M) * SS, (by + bh) * SS], outline=mix(tc, bg, 0.7), width=SS)
    words(d, (M * SS, (by + bh + 30) * SS), '@' + st['handle'] + ' · ' + source_line(st), f_small, mut, 0.6)
    return img


# ---------------------------------------------------------------- template 4: flexoki
def plate_flexoki(pal, st):
    """double_burger_2: spec sheet, base colour page, rotated footer, swatch column."""
    base = hex2rgb(pal['stops'][0]['hex'])
    img = Image.new('RGB', (W * SS, H * SS), base)
    d = ImageDraw.Draw(img)
    tc = ink_on(base)
    mut = mix(tc, base, 0.42)

    f_big = F(SANS, 76)
    f_sub = F(SANS_REG, 21)
    f_var = F(MONO, 13)
    f_box = F(MONO, 11)
    f_small = F(MONO, 10.5)

    d.rectangle([M * SS, 58 * SS, (M + 11) * SS, 69 * SS], fill=tc)
    words(d, ((M + 22) * SS, 56 * SS), pal['index'].replace('/', ' / '), f_var, tc, 1.6)
    box = (pal.get('tag') or 'flexoki').upper()
    bw = words_w(d, box, f_box, 1.6) + 22 * SS
    d.rectangle([(W - M) * SS - bw, 52 * SS, (W - M) * SS, 82 * SS], outline=tc, width=SS)
    words(d, ((W - M) * SS - bw + 10 * SS, 60 * SS), box, f_box, tc, 1.6)

    d.text((M * SS, 118 * SS), pal['name'], font=f_big, fill=tc)

    # dashed divider
    y = 232
    x = M * SS
    while x < (W - M) * SS:
        d.line([x, y, min(x + 9 * SS, (W - M) * SS), y], fill=mix(tc, base, 0.55), width=SS)
        x += 16 * SS

    words(d, (M * SS, 248 * SS), '··flexoki·' + slugify(pal['name']), f_small, mut, 1.4)
    right = 'FLEXOKI'
    words(d, ((W - M) * SS - words_w(d, right, f_small, 1.6), 248 * SS), right, f_small, mut, 1.6)

    # swatch column on the left, values to the right
    stops = pal['stops']
    y = 300
    sw, sh = 300, 34
    for s in stops:
        rgb = hex2rgb(s['hex'])
        d.rectangle([M * SS, y * SS, (M + sw) * SS, (y + sh) * SS], fill=rgb, outline=mix(tc, base, 0.7), width=SS)
        d.text(((M + sw + 18) * SS, (y + 6) * SS), s['hex'], font=f_var, fill=tc)
        words(d, ((M + sw + 150) * SS, (y + 9) * SS), str(s['step']), f_small, mut, 1.2)
        y += sh + 12

    d.text((M * SS, (y + 18) * SS), 'flexoki paper · ink · the neutral spine of the set', font=f_small, fill=mut)

    # rotated footer down the right edge
    strip = Image.new('RGBA', (420 * SS, 26 * SS), (0, 0, 0, 0))
    sd = ImageDraw.Draw(strip)
    words(sd, (0, 0), '··FLEXOKI·' + slugify(pal['name']).upper(), f_small, mut + (255,), 1.8)
    strip = strip.rotate(90, expand=True)
    img.paste(strip, (int((W - 46) * SS), int((H - strip.height) - 40 * SS)), strip)
    return img


# ---------------------------------------------------------------- template 5/6: oklch + hue
def plate_scales(pal, st, serif=False, dot=True):
    """seanaiux / HoussamDesigner: gradient page, big name, vertical ramp at right."""
    stops = pal['stops']
    synth = [{'pos': i * 100.0 / max(1, len(stops) - 1), 'hex': s['hex']} for i, s in enumerate(stops)]
    img = vgrad(W * SS, H * SS, synth)
    d = ImageDraw.Draw(img)

    top = hex2rgb(stops[0]['hex'])
    tc = ink_on(top)
    mut = mix(tc, top, 0.26)

    if dot:
        th = int(H * SS * 0.52)
        tex = dot_texture(W * SS, th, tc, pitch=9 * SS // 2, alpha=20)
        layer = Image.new('RGB', (W * SS, th), tc)
        img.paste(layer, (0, H * SS - th), tex.point(lambda v: int(v * 0.5)))
        d = ImageDraw.Draw(img)

    f_big = F(SERIF if serif else SANS, 88 if not serif else 92)
    f_meta = F(MONO, 15)
    f_idx = F(MONO, 12.5)
    f_pill = F(MONO, 10.5)

    words(d, (M * SS, 56 * SS), pal['index'], f_idx, mut, 1.8)
    if pal.get('tag'):
        pill = str(pal['tag']).upper()
        pw = words_w(d, pill, f_pill, 1.6) + 26 * SS
        d.rounded_rectangle([(W - M) * SS - pw, 52 * SS, (W - M) * SS, 80 * SS], radius=14 * SS,
                            outline=mut, width=int(1.2 * SS))
        words(d, ((W - M) * SS - pw + 11 * SS, 58 * SS), pill, f_pill, mut, 1.6)

    y = 240
    for ln in fit(d, pal['name'], f_big, (W - 2 * M - 200) * SS)[:2]:
        d.text((M * SS, y * SS), ln, font=f_big, fill=tc)
        y += 100 if not serif else 104
    meta = '--' + slugify(pal['name'])
    if pal.get('hue') is not None:
        meta += ' · h %d' % pal['hue']
    if pal.get('chroma') is not None:
        meta += ' · c %.2f' % pal['chroma']
    d.text((M * SS, (y + 6) * SS), meta, font=f_meta, fill=mut)

    # vertical ramp, right side, with step labels
    rx, rw2 = W - M - 96, 96
    ry, rh2 = 150, H - 300
    n = len(stops)
    seg = rh2 / float(n)
    for i, s in enumerate(stops):
        y0 = ry + i * seg
        d.rectangle([rx * SS, y0 * SS, (rx + rw2) * SS, (y0 + seg) * SS], fill=hex2rgb(s['hex']))
        lab = str(s['step'])
        words(d, ((rx + 8) * SS, (y0 + seg / 2 - 7) * SS), lab, f_pill,
              mix(ink_on(hex2rgb(s['hex'])), hex2rgb(s['hex']), 0.25), 1.2)
    d.rectangle([rx * SS, ry * SS, (rx + rw2) * SS, (ry + rh2) * SS], outline=mix(tc, top, 0.65), width=SS)

    foot_y = H - 58
    words(d, (M * SS, foot_y * SS), '@' + st['handle'] + ' · ' + source_line(st), f_pill,
          ink_on(hex2rgb(stops[-1]['hex'])), 0.8)
    return img


# ---------------------------------------------------------------- template 7: duotone
def plate_duotone(pal, st):
    """heyyashd: gradient page, ten two-way rows stacked along the bottom."""
    stops = pal['stops']
    mid = hex2rgb(stops[len(stops) // 2]['from'])
    img = Image.new('RGB', (W * SS, H * SS), mix(mid, (255, 255, 255), 0.72))
    d = ImageDraw.Draw(img)
    bg = mix(mid, (255, 255, 255), 0.72)
    tc = ink_on(bg)
    mut = mix(tc, bg, 0.42)

    f_big = F(SANS, 64)
    f_var = F(MONO, 14)
    f_idx = F(MONO, 12.5)
    f_pill = F(MONO, 10.5)
    f_small = F(MONO, 10)

    words(d, (M * SS, 54 * SS), pal['index'], f_idx, mut, 1.8)
    if pal.get('tag'):
        pill = str(pal['tag']).upper()
        pw = words_w(d, pill, f_pill, 1.6) + 26 * SS
        d.rounded_rectangle([(W - M) * SS - pw, 50 * SS, (W - M) * SS, 78 * SS], radius=14 * SS,
                            outline=mut, width=int(1.2 * SS))
        words(d, ((W - M) * SS - pw + 11 * SS, 56 * SS), pill, f_pill, mut, 1.6)

    y = 96
    for ln in fit(d, pal['name'], f_big, (W - 2 * M) * SS)[:2]:
        d.text((M * SS, y * SS), ln, font=f_big, fill=tc)
        y += 68
    d.text((M * SS, (y + 6) * SS), '--' + slugify(pal['name']), font=f_var, fill=mut)

    # ten two-way rows
    top, bottom = 250, H - 90
    n = len(stops)
    rh = (bottom - top) / float(n)
    for i, s in enumerate(stops):
        y0 = top + i * rh
        seg = grad_img(W * SS - 2 * M * SS, int(rh * SS) - 2, ramp([{'pos': 0, 'hex': s['from']}, {'pos': 100, 'hex': s['to']}], 256), vertical=False)
        img.paste(seg, (M * SS, int(y0 * SS)))
        d.rectangle([M * SS, int(y0 * SS), (W - M) * SS, int(y0 * SS) + int(rh * SS) - 2],
                    outline=mix(tc, bg, 0.72), width=SS)
        words(d, ((M + 8) * SS, (y0 + 3) * SS), str(s['step']), f_small, ink_on(hex2rgb(s['from'])), 1.0)

    words(d, (M * SS, (H - 62) * SS), '@' + st['handle'] + ' · 10 two-way rows · ' + source_line(st), f_small, mut, 0.6)
    return img


PLATES = {
    'metal-ramps': plate_metal,
    'gradients': plate_gradient,
    'tokens': plate_token,
    'flexoki': plate_flexoki,
    'oklch-scales': lambda p, s: plate_scales(p, s, serif=False),
    'hue-families': lambda p, s: plate_scales(p, s, serif=True),
    'duotone-gradients': plate_duotone,
}


def render(st, pal, outdir):
    fn = PLATES[st['series']]
    img = fn(pal, st)
    out = outdir / (slugify(pal['name']) + '.webp')
    img.resize((W, H), Image.LANCZOS).save(out, 'WEBP', quality=86, method=6)
    return out


if __name__ == '__main__':
    doc = json.loads((HERE / 'palettes.json').read_text())
    args = [a for a in sys.argv[1:] if a != '']
    root = HERE / 'plates'
    only, limit = None, None
    for a in args:
        if a.isdigit():
            limit = int(a)
        elif a.endswith('/') or pathlib.Path(a).is_absolute():
            root = pathlib.Path(a)
        else:
            only = a
    for st in doc['sets']:
        if st['series'] not in PLATES:
            continue
        if only and st['series'] != only:
            continue
        outdir = root / st['series']
        outdir.mkdir(parents=True, exist_ok=True)
        for pal in st['palettes'][:limit] if limit else st['palettes']:
            p = render(st, pal, outdir)
            print(p, flush=True)

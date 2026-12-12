#!/usr/bin/env python3
"""Hips and legs of the simple hero against the original's (Round 712).

The simple hero (assets/characters/protagonist-walk9-simple.png, ChatGPT's Round 696 sheet) keeps the original hero's poses,
but its hips and trousers were redrawn as a shapeless bulge (owner: "that's not clean, it's screwed up"). The original
(unused assets/characters/protagonist-walk9-r695.png) has clean hips and legs. This measures, frame by frame, how well the
simple hero's trousers follow the original's legs below the waist, and draws the guides ChatGPT fixes them against.

    python3 tools/hero_hips_check.py [sheet] [--guides out_dir] [--strict]

For each frame: overlap (intersection over union of the trouser areas below y=YMIN) and the pixels of trouser more than 2px
outside the original's legs. A frame passes at overlap >= MIN_IOU and at most MAX_EXTRA such pixels. The original's belt,
pouch and cable hide parts of its trousers; those parts are given to the sheet being checked (never counted against it).
--guides writes <dir>/<front|left|right|back>-guide.png: the sheet's nine frames in the reference-grid layout
(tools/gear-sheets/ref/, 3x3 on magenta, 1024x1024) with the original's leg outline drawn over them in red.
--strict exits 1 if any frame fails.
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGINAL = os.path.join(ROOT, 'unused assets/characters/protagonist-walk9-r695.png')
SIMPLE = os.path.join(ROOT, 'assets/characters/protagonist-walk9-simple.png')
DIRS = ['front', 'left', 'right', 'back']
CELL, YMIN = 256, 110
MIN_IOU, MAX_EXTRA = 0.9, 80


def rgba(path):
    return np.asarray(Image.open(path).convert('RGBA')).astype(int)


def khaki(a):
    r, g, b, al = (a[..., i] for i in range(4))
    m = (al > 100) & (r > 70) & (g > 52) & (b > 30) & (r - b > 25) & (r - g >= 5) & (r - g <= 46) & (g - b > 10)
    return ndimage.binary_fill_holes(ndimage.binary_closing(m, np.ones((5, 5))))


def hidden(a):
    """The original's belt, pouch and gauntlet: leather browns and cyan that sit over its trousers."""
    r, g, b, al = (a[..., i] for i in range(4))
    leather = (al > 100) & (r > g + 18) & (r - b > 40) & (r < 170) & ~khaki(a)
    cyan = (al > 100) & (b > r + 40) & (g > r + 20)
    m = ndimage.binary_opening(leather | cyan, np.ones((3, 3)))   # whole pieces, not the trousers' own dark outline
    return ndimage.binary_dilation(m, iterations=2)


def frames(sheet):
    o, s = rgba(ORIGINAL), rgba(sheet)
    ko, ks, hid = khaki(o), khaki(s), hidden(o)
    out = []
    for r in range(4):
        for c in range(9):
            sl = (slice(r * CELL, (r + 1) * CELL), slice(c * CELL, (c + 1) * CELL))
            O, S, H = ko[sl].copy(), ks[sl].copy(), hid[sl]
            O[:YMIN] = S[:YMIN] = False
            S_counted = S & ~H                      # what the original's belt and pouch hide is not judged
            O_full = O | (S & H)
            iou = (O_full & S).sum() / max(1, (O_full | S).sum())
            extra = int((S_counted & ~ndimage.binary_dilation(O, iterations=2)).sum())
            out.append(dict(dir=DIRS[r], frame=c, iou=float(iou), extra=extra, ok=iou >= MIN_IOU and extra <= MAX_EXTRA,
                            outline=O ^ ndimage.binary_erosion(O)))
    return out


def guides(sheet, res, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    s = Image.open(sheet).convert('RGBA')
    for r, d in enumerate(DIRS):
        g = Image.new('RGBA', (768, 768), (255, 0, 255, 255))
        for c in range(9):
            cell = s.crop((c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL))
            g.alpha_composite(cell, ((c % 3) * CELL, (c // 3) * CELL))
        g = g.resize((1024, 1024), Image.LANCZOS)
        dr = ImageDraw.Draw(g)
        k = 1024 / 768
        for c in range(9):
            f = res[r * 9 + c]
            ys, xs = np.where(f['outline'])
            x0, y0 = (c % 3) * CELL, (c // 3) * CELL
            for y, x in zip(ys, xs):
                X, Y = (x0 + x) * k, (y0 + y) * k
                dr.rectangle((X, Y, X + 1, Y + 1), fill=(255, 30, 30, 255))
            dr.text((x0 * k + 6, y0 * k + 4), f"{d} {c}: {'ok' if f['ok'] else 'FIX'}",
                    fill=(40, 255, 120, 255) if f['ok'] else (255, 255, 255, 255))
        g.convert('RGB').save(os.path.join(out_dir, d + '-guide.png'))


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    sheet = args[0] if args and not args[0].endswith('guides') else SIMPLE
    res = frames(sheet)
    for f in res:
        print(f"{f['dir']:5} {f['frame']}: overlap {f['iou']:.2f}, {f['extra']:4d} px outside the legs  {'ok' if f['ok'] else 'FIX'}")
    bad = sum(not f['ok'] for f in res)
    print(f'{36 - bad} of 36 frames follow the original legs')
    if '--guides' in sys.argv:
        guides(sheet, res, sys.argv[sys.argv.index('--guides') + 1])
    if '--strict' in sys.argv and bad:
        sys.exit(1)


if __name__ == '__main__':
    main()

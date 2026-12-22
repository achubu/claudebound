#!/usr/bin/env python3
"""Round 844: cut the owner's overgrowth sheet (a 4x4 dual-grid moss sheet on magenta, tools/art-refresh/elaris-v2/prompts.md,
prompt 9) into 16 tiles, assets/environment/wilds-gen/props/moss/m01..m16.webp.

The generator darkened every tile toward its border (a vignette about 25px deep), which would draw a dark grid when tiles meet:
its falloff is measured on the two all-moss tiles (15 and 16) by distance from the nearest border, and every moss pixel is
lifted by the inverse. Magenta is keyed out (soft edge, fringe pulled toward the moss colour).
  python3 tools/cut_overgrowth_tiles.py [sheet] [out dir] [size]
"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage

SRC = sys.argv[1] if len(sys.argv) > 1 else 'assets/environment/wilds-gen/src/v2/overgrowth.jpg'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'assets/environment/wilds-gen/props/moss'
SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 220
TRIM = 3  # the tile's own outermost pixels (a hairline)

a = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
H, W = a.shape[:2]
mag = (a[..., 0] > 170) & (a[..., 2] > 170) & (a[..., 1] < 110)
def runs(v, th):
    r, s = [], None
    for i, x in enumerate(v > th):
        if x and s is None: s = i
        if not x and s is not None: r.append((s, i)); s = None
    if s is not None: r.append((s, len(v)))
    return r
cols = [r for r in runs((~mag).sum(0), H * 0.12) if r[1] - r[0] > W / 8]
rows_all = runs((~mag).sum(1), W * 0.06)
assert len(cols) == 4, cols
# rows: the tile bands are as tall as the columns are wide (a band can be split where a row's tiles are mostly magenta)
tw = int(np.median([c[1] - c[0] for c in cols]))
starts = []
for s, e in rows_all:
    if not starts or s > starts[-1] + tw * 0.8: starts.append(s)
assert len(starts) == 4, (rows_all, starts)
boxes = [(x0, y0, x0 + tw, y0 + tw) for y0 in starts for (x0, _) in cols]

def tile(i):
    x0, y0, x1, y1 = boxes[i]
    return a[y0 + TRIM:y1 - TRIM, x0 + TRIM:x1 - TRIM]
n = tw - 2 * TRIM
yy, xx = np.mgrid[0:n, 0:n]
dist = np.minimum(np.minimum(xx, yy), np.minimum(n - 1 - xx, n - 1 - yy))
# brightness against distance from the border, on the all-moss tiles
prof = np.zeros(n // 2 + 1); cnt = np.zeros(n // 2 + 1)
for i in (14, 15):
    L = tile(i).mean(-1)
    np.add.at(prof, dist.ravel(), L.ravel()); np.add.at(cnt, dist.ravel(), 1)
prof = prof / np.maximum(cnt, 1)
prof = ndimage.uniform_filter1d(prof, 9, mode='nearest')
mid = prof[int(n * 0.25):].mean()
gain = np.clip(mid / np.maximum(prof, 1), 1, 1.6)
gain[dist.max() // 3:] = 1  # (only the border band)
G = gain[dist]

os.makedirs(OUT, exist_ok=True)
for i in range(16):
    t = tile(i).copy()
    r, g, b = t[..., 0], t[..., 1], t[..., 2]
    # magenta-ness: 1 on the key, 0 on the art
    m = np.clip((np.minimum(r, b) - g - 40) / 80, 0, 1)
    alpha = 1 - m
    alpha = ndimage.binary_opening(alpha > 0.5, iterations=1) * 1.0 * alpha
    # fringe: take the magenta out of half-keyed pixels
    k = (alpha > 0) & (alpha < 1)
    sub = np.minimum(r, b) - g
    t[k, 0] -= np.clip(sub[k], 0, None) * 0.8; t[k, 2] -= np.clip(sub[k], 0, None) * 0.8
    t = t * G[..., None]
    out = np.dstack([np.clip(t, 0, 255), alpha * 255]).astype(np.uint8)
    im = Image.fromarray(out, 'RGBA').resize((SIZE, SIZE), Image.LANCZOS)
    im.save(os.path.join(OUT, 'm%02d.webp' % (i + 1)), quality=90)
print('cut 16 tiles at', SIZE, 'px from', SRC, 'tile', tw, 'gain at border', round(float(gain[2]), 2))

#!/usr/bin/env python3
"""Round 667: cut a sheet of seamless ground textures (a grid of tiles with flat green gaps, e.g. from Canva) into 512px tiles.

  python3 tools/cut_texture_sheet.py sheet.png out_dir name1,name2,...     (names in reading order; '-' skips a tile)

The tiles are found from the green gaps (rows and columns that are mostly green), cut INSET px inside them, and their
edges cross-faded (FADE share of the tile on each side) so that each one wraps without a seam even where the generator's
tile did not quite; then scaled by one factor to SIZE px (512) and saved as <out_dir>/<name>.webp.
Check the result with python3 tools/tile_check.py.
"""
import os, sys
import numpy as np
from PIL import Image

src, out, names = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
INSET, FADE, SIZE = int(os.environ.get('INSET', 6)), float(os.environ.get('FADE', .12)), int(os.environ.get('SIZE', 512))
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(np.float32)
green = (a[..., 1] - np.maximum(a[..., 0], a[..., 2])) > 40
if os.environ.get('KEY') == 'magenta':  # (Round 843) magenta gaps, for sheets whose tiles are green (Elaris's forest floor)
    green = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) > 60

def runs(flags):
    out, s = [], None
    for i, f in enumerate(flags):
        if not f and s is None: s = i
        if f and s is not None: out.append((s, i)); s = None
    if s is not None: out.append((s, len(flags)))
    return [r for r in out if r[1] - r[0] > 40]

cols, rows = runs(green.mean(0) > .6), runs(green.mean(1) > .6)
if len(cols) * len(rows) < len(names):  # no gaps (an export that cropped the sheet's border): an equal GRID x GRID split
    G = int(os.environ.get('GRID', 3)); H, W = green.shape
    cols = [(c * W // G, (c + 1) * W // G) for c in range(G)]; rows = [(r * H // G, (r + 1) * H // G) for r in range(G)]
print('tiles: %d columns x %d rows' % (len(cols), len(rows)))

def wrap(t):
    # cross-fade each edge band with the band beyond the opposite edge, so the tile repeats without a seam
    h, w, _ = t.shape; fy, fx = int(h * FADE), int(w * FADE)
    out = t.copy()
    for i in range(fx):
        k = (i + .5) / fx  # 0 at the very edge (half each), 1 at the band's inner end (the tile's own)
        k = .5 + .5 * k
        l, r = t[:, i].copy(), t[:, w - 1 - i].copy()
        out[:, i] = k * l + (1 - k) * r; out[:, w - 1 - i] = k * r + (1 - k) * l
    t = out.copy()
    for i in range(fy):
        k = .5 + .5 * (i + .5) / fy
        u, d = t[i].copy(), t[h - 1 - i].copy()
        out[i] = k * u + (1 - k) * d; out[h - 1 - i] = k * d + (1 - k) * u
    return out

os.makedirs(out, exist_ok=True)
for i, name in enumerate(names):
    if name == '-': continue
    r, c = divmod(i, len(cols))
    (y0, y1), (x0, x1) = rows[r], cols[c]
    t = a[y0 + INSET:y1 - INSET, x0 + INSET:x1 - INSET]
    s = min(t.shape[0], t.shape[1]); t = t[:s, :s]  # a square tile (never stretched)
    t = wrap(t)
    img = Image.fromarray(t.clip(0, 255).astype(np.uint8)).resize((SIZE, SIZE), Image.LANCZOS)
    img.save(os.path.join(out, name + '.webp'), quality=92)
    print(name, '%dx%d -> %d' % (s, s, SIZE))

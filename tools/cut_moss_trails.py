#!/usr/bin/env python3
"""Round 847: cut the owner's moss-trail sheet (4x4 cells on magenta, a darker frame between them) into 16 edge tiles.

  python3 tools/cut_moss_trails.py [sheet] [outdir]

Each tile joins its neighbours at the middle of its sides; it is saved as t<mask>.webp, mask = the sides it joins
(N 1, E 2, S 4, W 8), so the game picks a cell's tile from which neighbours are trail too (GEN.trails in chrono-gen.js).
The sheet's layout (row by row): E+W, N+S, all, none / N, E, S, W / E+S, S+W, N+E, N+W / N+E+W, N+E+S, E+S+W, N+S+W.
"""
import os, sys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/environment/wilds-gen/src/v2/moss-trails.jpg')
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'assets/environment/wilds-gen/props/trail')
os.makedirs(out, exist_ok=True)
MASKS = [10, 5, 15, 0, 1, 2, 4, 8, 6, 12, 3, 9, 11, 7, 14, 13]
SIZE, INSET = 220, 3
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
# the cells: the runs between the frame's darker purple bands
r, g, b = a[..., 0], a[..., 1], a[..., 2]
frame = (r < 225) & (g < 60) & (b > 150)
def cells(v):
    edges, s = [], None
    for i, x in enumerate(v < 0.6):
        if x and s is None: s = i
        if not x and s is not None: edges.append((s, i)); s = None
    if s is not None: edges.append((s, len(v)))
    return [e for e in edges if e[1] - e[0] > 100]
cols, rows = cells(frame.mean(0)), cells(frame.mean(1))
assert len(cols) == 4 and len(rows) == 4, (cols, rows)
for t, m in enumerate(MASKS):
    (y0, y1), (x0, x1) = rows[t // 4], cols[t % 4]
    c = a[y0 + INSET:y1 - INSET, x0 + INSET:x1 - INSET]
    cr, cg, cb = c[..., 0], c[..., 1], c[..., 2]
    k = np.minimum(cr, cb) - cg
    alpha = np.clip((90 - k) / 50, 0, 1)
    # pull the magenta out of the fringe: cap red and blue near green where it was keyed partly
    cap = cg + 40
    c2 = c.copy(); part = alpha < .99
    c2[..., 0] = np.where(part, np.minimum(cr, cap), cr); c2[..., 2] = np.where(part, np.minimum(cb, cap), cb)
    im = Image.fromarray(np.dstack([c2, alpha * 255]).clip(0, 255).astype(np.uint8), 'RGBA').resize((SIZE, SIZE), Image.LANCZOS)
    im.save(os.path.join(out, 't%02d.webp' % m), lossless=True)
    al = np.asarray(im)[..., 3]
    side = lambda v: (v > 200).nonzero()[0]
    st = {'N': side(al[0]), 'E': side(al[:, -1]), 'S': side(al[-1]), 'W': side(al[:, 0])}
    print('t%02d' % m, ' '.join(f'{s}:{v.min()}-{v.max()}' if len(v) else f'{s}:-' for s, v in st.items()))

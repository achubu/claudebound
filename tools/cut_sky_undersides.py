#!/usr/bin/env python3
"""Round 841: cut the Sky Isles' island undersides and islets (owner's sheet for prompt 6, src/v2/undersides-islets.jpg, 6 x 6 on
magenta) into props/underside/ and props/islet/.

  Row 1: six middle sections of an island's rocky underside (laid side by side under a straight south edge): mid-1..6
  Row 2: three left ends (flat on their right) and three right ends (flat on their left): left-1..3, right-1..3
  Row 3: six whole undersides for small islands: whole-1..6
  Rows 4-5: twelve distant islets (scenery over the open sky): islet-1..12
  Row 6: six loose rocks: rock-1..6
Each piece is found by the magenta round it, keyed (magenta's own measure; the islets' soft blue glow stays as see-through glow) and
saved trimmed, at most 320px on its longer side. Prints each piece's size."""
import os, sys, json
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'assets', 'environment', 'sky-gen', 'src', 'v2', 'undersides-islets.jpg')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets', 'environment', 'sky-gen', 'props')
NAMES = [['mid-%d' % i for i in range(1, 7)], ['left-1', 'left-2', 'left-3', 'right-1', 'right-2', 'right-3'], ['whole-%d' % i for i in range(1, 7)],
         ['islet-%d' % i for i in range(1, 7)], ['islet-%d' % i for i in range(7, 13)], ['rock-%d' % i for i in range(1, 7)]]
a = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
m = np.minimum(r, b) - g
alpha = np.clip((70 - m) / 40, 0, 1)
cap = np.maximum(g, np.minimum(r, b) - 30) + 40
rgba = np.dstack([np.where(alpha < .99, np.minimum(r, cap), r), g, np.where(alpha < .99, np.minimum(b, cap), b), alpha * 255]).clip(0, 255).astype(np.uint8)
fg = m < 70

def bands(v, thr=.003):
    out, s = [], None
    for i, x in enumerate(v > thr):
        if x and s is None: s = i
        if not x and s is not None: out.append((s, i)); s = None
    if s is not None: out.append((s, len(v)))
    return out

rows = [x for x in bands(fg.mean(1)) if x[1] - x[0] > 30]
assert len(rows) == 6, rows
sizes = {}
for ri, (y0, y1) in enumerate(rows):
    cols = [x for x in bands(fg[y0:y1].mean(0)) if x[1] - x[0] > 30]
    assert len(cols) == 6, (ri, cols)
    for ci, (x0, x1) in enumerate(cols):
        n = NAMES[ri][ci]; slot = 'islet' if ri >= 3 else 'underside'
        P = rgba[max(0, y0 - 4):y1 + 4, max(0, x0 - 4):x1 + 4]; ys, xs = np.nonzero(P[..., 3] > 8); P = P[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        im = Image.fromarray(P, 'RGBA'); k = min(1, 320 / max(im.size)); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        d = os.path.join(OUT, slot); os.makedirs(d, exist_ok=True); im.save(os.path.join(d, n + '.webp'), quality=92, method=6)
        sizes[n] = list(im.size)
print(json.dumps(sizes))

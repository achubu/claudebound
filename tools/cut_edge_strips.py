#!/usr/bin/env python3
"""Round 672: cut a sheet of seamless edge strips (long horizontal strips stacked on flat green, e.g. from Canva) into one
strip each, scaled by one factor to H px tall (128), keyed (the background, and the gaps of a railing, see-through).

  python3 tools/cut_edge_strips.py sheet.png out_root slot/name,slot/name,...   ('-' skips a strip)

A generator rarely makes a strip whose ends truly meet, and a cross-fade leaves ghosted doubles (a post drawn twice). So the
strip's own repeat is measured (the shift at which its columns match best) and the strip cut to a whole number of repeats,
which then joins end to end exactly. Saved as <out_root>/<slot>/<name>.webp."""
import os, sys
import numpy as np
from PIL import Image

src, root, names = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
H = int(os.environ.get('H', 128))
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
# keyed by distance from the background's own colour (Canva's greens are often mint), and the background's share taken back
# out of the see-through edge pixels, so no green or teal fringe is left
bd = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)]); bg = np.median(bd, axis=0)
alpha = np.clip((np.sqrt(((a - bg) ** 2).sum(-1)) - 45) / 45, 0, 1)
sa = np.maximum(alpha, .15)[..., None]; un = np.clip((a - (1 - sa) * bg) / sa, 0, 255); r, g2, b = un[..., 0], un[..., 1], un[..., 2]

def runs(flags, minlen=12):
    out, s = [], None
    for i, f in enumerate(flags):
        if f and s is None: s = i
        if not f and s is not None: out.append((s, i)); s = None
    if s is not None: out.append((s, len(flags)))
    return [q for q in out if q[1] - q[0] >= minlen]

rows = runs((alpha > .5).mean(1) > .03)
print('strips:', len(rows))
for (y0, y1), name in zip(rows, names):
    if name == '-': continue
    al = alpha[y0:y1]; cols = runs(al.mean(0) > .05, 40); x0, x1 = cols[0][0] + 2, cols[-1][1] - 2
    t = np.dstack([r[y0:y1, x0:x1], g2[y0:y1, x0:x1], b[y0:y1, x0:x1], al[:, x0:x1] * 255])
    w = t.shape[1]; prof = t[..., :3].mean(0)  # each column's mean colour
    best = None
    for lag in range(48, w // 2):
        d = np.abs(prof[lag:] - prof[:-lag]).mean()
        if best is None or d < best[1] - .5: best = (lag, d)
    lag = best[0]; k = max(1, (w - 24) // lag); s0 = (w - k * lag) // 2; t = t[:, s0:s0 + k * lag]  # whole repeats from the strip's middle, clear of its worn ends
    img = Image.fromarray(t.clip(0, 255).astype(np.uint8), 'RGBA'); f = H / img.height
    img = img.resize((max(1, round(img.width * f)), H), Image.LANCZOS)
    slot, n = name.split('/'); os.makedirs(os.path.join(root, slot), exist_ok=True)
    img.save(os.path.join(root, slot, n + '.webp'), lossless=True); print(name, img.size, 'repeat %dpx x %d' % (lag, k))

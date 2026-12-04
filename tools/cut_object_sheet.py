#!/usr/bin/env python3
"""Round 667: cut a sheet of map objects (a grid on flat green, or KEY=magenta) into one picture per object.

  python3 tools/cut_object_sheet.py sheet.png name1,name2,...   [COLS=2 ROWS=2 MAX=256 OUT=assets/items/poi]

Cells are read left to right, top to bottom, cut a few px inside their edges; in a cell every piece of the object is kept and
specks are dropped (pieces under SHARE of the largest, 0.02 by default). Background shut inside an object (under a table, between
crate legs) is see-through when it is the background's colour. Keying is cut_npc_sheet.py's (green, or KEY=magenta for green art); KEY=auto keys any flat colour (the border's).
Saved as <OUT>/<name>.webp, MAX px on its longer side at most (the game's object pictures are 256), trimmed to the art.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, names = sys.argv[1], sys.argv[2].split(',')
COLS, ROWS, MAX = int(os.environ.get('COLS', 2)), int(os.environ.get('ROWS', 2)), int(os.environ.get('MAX', 256))
out = os.path.join(ROOT, os.environ.get('OUT', 'assets/items/poi')); os.makedirs(out, exist_ok=True)
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
if os.environ.get('KEY') == 'magenta':
    k = np.minimum(r, b) - g; alpha = np.clip((70 - k) / 40, 0, 1); cap = np.maximum(g, np.minimum(r, b) - 30) + 40
    r2, g2, b2 = np.where(alpha < .99, np.minimum(r, cap), r), g, np.where(alpha < .99, np.minimum(b, cap), b)
elif os.environ.get('KEY') == 'auto':
    # any flat background (teal, mint, ...): the border's median colour, alpha by distance from it, the background's share
    # taken back out of the semi-transparent edge pixels so no tint is left round the art
    bd = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(bd, axis=0); d = np.sqrt(((a - bg) ** 2).sum(-1)); alpha = np.clip((d - 45) / 45, 0, 1)
    sa = np.maximum(alpha, .15)[..., None]; un = np.clip((a - (1 - sa) * bg) / sa, 0, 255)
    r2, g2, b2 = un[..., 0], un[..., 1], un[..., 2]
else:
    k = g - np.maximum(r, b); alpha = np.clip((70 - k) / 40, 0, 1)
    r2, g2, b2 = r, np.where(alpha < .99, np.minimum(g, np.maximum(r, b) + 12), g), b
H, W = alpha.shape
for i, name in enumerate(names):
    row, col = divmod(i, COLS)
    y0, y1, x0, x1 = row * H // ROWS + 8, (row + 1) * H // ROWS - 8, col * W // COLS + 8, (col + 1) * W // COLS - 8
    al = alpha[y0:y1, x0:x1].copy(); solid = al > .5
    lab, n = ndimage.label(ndimage.binary_closing(solid, iterations=2)); sizes = ndimage.sum(np.ones_like(al), lab, range(1, n + 1))
    keep = np.isin(lab, [j + 1 for j, s in enumerate(sizes) if s >= max(200, sizes.max() * float(os.environ.get('SHARE', .02)))])
    al = np.where(ndimage.binary_dilation(keep, iterations=1), al, 0)
    ys, xs = np.nonzero(al > .05); t, bt, l, rt = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    edge = [t <= 1, bt >= al.shape[0] - 1, l <= 1, rt >= al.shape[1] - 1]
    rgba = np.dstack([r2[y0:y1, x0:x1], g2[y0:y1, x0:x1], b2[y0:y1, x0:x1], al * 255]).clip(0, 255).astype(np.uint8)[t:bt, l:rt]
    im = Image.fromarray(rgba, 'RGBA'); f = min(1, MAX / max(im.size)); im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
    im.save(os.path.join(out, name + '.webp'), quality=92)
    print(name, im.size, 'TOUCHES ITS CELL EDGE (cut off?)' if any(edge) else '')

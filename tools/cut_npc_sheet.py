#!/usr/bin/env python3
"""Round 612: cut a quest-NPC sheet (3 columns x 2 rows on flat green, or KEY=magenta) into one picture per character.

  python3 tools/cut_npc_sheet.py sheet.jpeg <world> name1,name2,...,name6

Cells are read left to right, top to bottom. Thin grid lines Gemini draws between cells are ignored (each cell is cut on its
own, a few px inside its edges); labels Gemini writes over a character (despite the prompt) are skipped with TOP=<px>, the
band at the top of each cell left out; in a cell, every piece of the character is kept (a hovering drone, a falcon) and specks are
dropped (pieces under SHARE of the largest, 0.01 by default: lower it to keep small floating parts). Green shut inside a character (between an arm and the body) is see-through. Saved as
assets/characters/npcs/<world>/<name>.webp, 300px tall at most, bottom-centred on the feet.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, world, names = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
if os.environ.get('KEY') == 'magenta':
    k = np.minimum(r, b) - g; alpha = np.clip((70 - k) / 40, 0, 1); cap = np.maximum(g, np.minimum(r, b) - 30) + 40
    r2, g2, b2 = np.where(alpha < .99, np.minimum(r, cap), r), g, np.where(alpha < .99, np.minimum(b, cap), b)
else:
    k = g - np.maximum(r, b); alpha = np.clip((70 - k) / 40, 0, 1)
    r2, g2, b2 = r, np.where(alpha < .99, np.minimum(g, np.maximum(r, b) + 12), g), b
H, W = alpha.shape; out = os.path.join(ROOT, 'assets/characters/npcs', world); os.makedirs(out, exist_ok=True)
for i, name in enumerate(names):
    row, col = divmod(i, 3); top = int(os.environ.get('TOP', 0)); y0, y1, x0, x1 = row * H // 2 + 12 + top, (row + 1) * H // 2 - 12, col * W // 3 + 12, (col + 1) * W // 3 - 12
    al = alpha[y0:y1, x0:x1].copy(); solid = al > .5
    lab, n = ndimage.label(ndimage.binary_closing(solid, iterations=2)); sizes = ndimage.sum(np.ones_like(al), lab, range(1, n + 1))
    keep = np.isin(lab, [j + 1 for j, s in enumerate(sizes) if s >= max(300, sizes.max() * float(os.environ.get('SHARE', .01)))])
    al = np.where(ndimage.binary_dilation(keep, iterations=1), al, 0)
    ys, xs = np.nonzero(al > .05); t, bt, l, rt = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.dstack([r2[y0:y1, x0:x1], g2[y0:y1, x0:x1], b2[y0:y1, x0:x1], al * 255]).clip(0, 255).astype(np.uint8)[t:bt, l:rt]
    im = Image.fromarray(rgba, 'RGBA'); f = min(1, 300 / im.height); im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
    im.save(os.path.join(out, name + '.webp'), quality=92); print(world, name, im.size)

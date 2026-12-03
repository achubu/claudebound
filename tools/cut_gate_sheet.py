#!/usr/bin/env python3
"""Round 647: cut the owner's sealed-gate sheet (6 world rows x 4 columns on magenta, tools/art-refresh/door-prompts.md) into
assets/items/poi/<world>-gate-<front-sealed|front-open|side-sealed>.webp. Columns: front sealed, front open, side sealed (the
narrow side-on gate, owner: "that's the look im going for"); the fourth column (front-style open doors) is not used.
Usage: python3 tools/cut_gate_sheet.py sheet.jpg [out_dir]"""
import sys, os
import numpy as np
from PIL import Image

WORLDS = ['city', 'elaris', 'sky', 'wilds', 'vespera', 'chronospire']
COLS = {'front-sealed': (0, 513), 'front-open': (514, 1155), 'side-sealed': (1157, 1568)}
ROWS = [(0, 186), (187, 366), (368, 543), (544, 718), (720, 893), (895, 1091)]

def key(cell):
    """Unmix the magenta: a pixel of magenta hue (red close to blue) is art blended with the background; its alpha comes from how
    magenta it is and its colour is the art's own (observed - (1 - a) * magenta) / a. Other hues (Vespera's violet seal, cyan
    sparks) stay opaque."""
    a = cell.astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g
    hue = np.abs(r - b) < 55
    alpha = np.where(hue, np.clip((225 - m) / 200, 0, 1), 1.0)
    al = np.maximum(alpha, 1e-3)[..., None]
    mag = np.array([255.0, 0.0, 255.0])
    rgb = np.clip((a - (1 - al) * mag) / al, 0, 255)
    out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    out[alpha < .1] = 0
    return out

def main():
    src, out_dir = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else 'assets/items/poi')
    im = np.asarray(Image.open(src).convert('RGB'))
    sx, sy = im.shape[1] / 2000, im.shape[0] / 1091
    for wi, (y0, y1) in enumerate(ROWS):
        for name, (x0, x1) in COLS.items():
            cell = im[int(y0 * sy) + 3:int(y1 * sy) - 3, int(x0 * sx) + 3:int(x1 * sx) - 3]
            rgba = key(cell); ys, xs = np.nonzero(rgba[..., 3] > 200)  # (solid pixels: the sheet's faint grid lines key half see-through)
            if not len(xs): print('empty', WORLDS[wi], name); continue
            crop = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            path = os.path.join(out_dir, '%s-gate-%s.webp' % (WORLDS[wi], name))
            Image.fromarray(crop, 'RGBA').save(path, quality=92, method=6)
            print(path, crop.shape[1], 'x', crop.shape[0])

if __name__ == '__main__':
    main()

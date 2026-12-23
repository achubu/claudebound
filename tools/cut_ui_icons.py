#!/usr/bin/env python3
"""Round 851: cut a sheet of interface icons (Canva, a flat green background, every icon outlined) into WebP icons.

python3 tools/cut_ui_icons.py <sheet.png> <cols> <rows> <out-dir> name1 name2 ...

The background is filled in from each cell's edges (stopping at the icon's dark outline, so greens and cyans inside
an icon stay); the edge pixels that are still part background are made part see-through; each icon is cropped to what
is left, padded square, and saved at SIZE px (twice the size it is shown at, and a little over).
"""
import sys
from collections import deque
from pathlib import Path
from PIL import Image

SIZE = 64
TOL, SOFT = 70, 120  # colour distance from the background: under TOL is background; TOL..SOFT fades


def cut(sheet, cols, rows, out, names):
    im = Image.open(sheet).convert('RGBA')
    W, H = im.size
    out.mkdir(parents=True, exist_ok=True)
    for i, name in enumerate(names):
        cx, cy = i % cols, i // cols
        box = (cx * W // cols, cy * H // rows, (cx + 1) * W // cols, (cy + 1) * H // rows)
        c = im.crop(box)
        w, h = c.size
        px = c.load()
        # the background colour: the median of the cell's border
        border = [px[x, 0] for x in range(w)] + [px[x, h - 1] for x in range(w)] + [px[0, y] for y in range(h)] + [px[w - 1, y] for y in range(h)]
        bg = tuple(sorted(p[k] for p in border)[len(border) // 2] for k in range(3))
        dist = lambda p: sum((p[k] - bg[k]) ** 2 for k in range(3)) ** 0.5
        seen = bytearray(w * h)
        q = deque((x, y) for x in range(w) for y in (0, h - 1)) + deque((x, y) for y in range(h) for x in (0, w - 1))
        while q:
            x, y = q.popleft()
            if x < 0 or y < 0 or x >= w or y >= h or seen[y * w + x]:
                continue
            d = dist(px[x, y])
            if d >= SOFT:
                continue
            seen[y * w + x] = 1
            r, g, b, a = px[x, y]
            if d < TOL:
                px[x, y] = (0, 0, 0, 0)
                q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
            else:  # an edge pixel: part background
                t = (d - TOL) / (SOFT - TOL)
                # take the background out of its colour
                fix = lambda v, k: max(0, min(255, round((v - bg[k] * (1 - t)) / max(t, 0.05))))
                px[x, y] = (fix(r, 0), fix(g, 1), fix(b, 2), round(255 * t))
        bb = c.getbbox()
        c = c.crop(bb)
        s = max(c.size) + 8
        sq = Image.new('RGBA', (s, s), (0, 0, 0, 0))
        sq.paste(c, ((s - c.size[0]) // 2, (s - c.size[1]) // 2))
        sq.resize((SIZE, SIZE), Image.LANCZOS).save(out / (name + '.webp'), 'WEBP', quality=92, method=6)
        print(name, bb, '->', out / (name + '.webp'))


if __name__ == '__main__':
    a = sys.argv[1:]
    cut(a[0], int(a[1]), int(a[2]), Path(a[3]), a[4:])

#!/usr/bin/env python3
"""Round 719: cut a Canva card sheet (four paintings in a 2x2 grid, thin dark lines between) into the cards' level-0 art.

python3 tools/cut_card_sheet.py sheet.png id1 id2 id3 id4   (top-left, top-right, bottom-left, bottom-right)
Each quarter is cut at the dividing line (the darkest row/column near the middle), trimmed of the line, made square and
saved as a 512px WebP in assets/cards/level0/<id>.webp."""
import sys, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def divider(lum, axis):
    prof = lum.mean(axis=axis)
    n = len(prof)
    lo, hi = int(n * 0.42), int(n * 0.58)
    # Round 724: some sheets draw the divider white; a near-white row/column in the middle is the line.
    w = lo + int(np.argmax(prof[lo:hi]))
    if prof[w] >= 235:
        near = [i for i in range(max(lo, w - 8), min(hi, w + 9)) if prof[i] >= 180]
        return min(near), max(near) + 1
    c = lo + int(np.argmin(prof[lo:hi]))
    dark = prof[c] + 6  # the line is near black; the paintings beside it can be dark too
    # Some sheets draw the divider as a pale band between two black lines: take everything between the dark
    # rows/columns that lie within 16px of the darkest one.
    near = [i for i in range(max(lo, c - 16), min(hi, c + 17)) if prof[i] <= dark]
    a, b = min(near), max(near)
    return a, b + 1


def main():
    sheet, ids = sys.argv[1], sys.argv[2:]
    assert len(ids) == 4, 'four card ids: top-left, top-right, bottom-left, bottom-right'
    im = Image.open(sheet).convert('RGB')
    lum = np.asarray(im.convert('L')).astype(float)
    x0, x1 = divider(lum, 0)
    y0, y1 = divider(lum, 1)
    W, H = im.size
    boxes = [(0, 0, x0, y0), (x1, 0, W, y0), (0, y1, x0, H), (x1, y1, W, H)]
    for cid, (l, t, r, b) in zip(ids, boxes):
        l, t, r, b = l + 3, t + 3, r - 3, b - 3  # clear of the line's soft edge
        s = min(r - l, b - t)
        cx, cy = (l + r) // 2, (t + b) // 2
        q = im.crop((cx - s // 2, cy - s // 2, cx - s // 2 + s, cy - s // 2 + s)).resize((512, 512), Image.LANCZOS)
        out = os.path.join(ROOT, 'assets/cards/level0', cid + '.webp')
        q.save(out, 'WEBP', quality=88, method=6)
        print(cid, (l, t, r, b), os.path.getsize(out))


if __name__ == '__main__':
    main()

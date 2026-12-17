#!/usr/bin/env python3
"""Build the game's hero sheet from ChatGPT's new base hero (Round 734).

    python3 tools/build_new_base_hero.py [out.png]

Reads tools/hero-sheets/r712/out-<task>.png (six 512px frames each, 3x2 on magenta, drawn over the guides in-<task>.png,
which are the original hero's cells at 2x) and writes assets/characters/protagonist-walk9.png (2304x1024: 9 columns, idle +
an 8-step walk; rows front, left, right, back), each frame keyed off magenta and halved back to its 256px cell, in place.

A task with no out-<task>.png is stood in for (since Round 735 all six are drawn): task 6 (back frames 4-9) repeats the drawn back walk frames 2 and 3
(task 5's bottom row) in the order that best matches the original's silhouettes (BACK_STANDIN), until ChatGPT draws it.
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, 'tools', 'hero-sheets', 'r712')
OUT = os.path.join(ROOT, 'assets', 'characters', 'protagonist-walk9.png')
CELL, COLS, ROWS = 256, 9, 4
# Task -> the six (row, column) cells it draws, in reading order.
TASKS = {
    1: [(0, c) for c in range(6)],
    2: [(0, 6), (0, 7), (0, 8), (1, 0), (1, 1), (1, 2)],
    3: [(1, c) for c in range(3, 9)],
    4: [(2, c) for c in range(6)],
    5: [(2, 6), (2, 7), (2, 8), (3, 0), (3, 1), (3, 2)],
    6: [(3, c) for c in range(3, 9)],
}
# Back walk frames 4-9 (columns 3-8) while task 6 is missing: the drawn column (1 or 2) whose silhouette is closest in the
# original hero (overlap 0.81-0.88).
ARM_REDRAW = {'arm-a-out.png': [(3, c) for c in range(3, 9)], 'arm-b-out.png': [(3, 1), (3, 2)]}
BACK_STANDIN = {3: 2, 4: 2, 5: 1, 6: 2, 7: 2, 8: 1}
MAGENTA = np.array([255, 0, 255], float)
LO, HI = 20.0, 60.0      # distance from magenta: below LO is background, above HI solid (Round 758, owner: keep every pixel ChatGPT drew)
EDGE = 4                 # despill this many pixels (at 512px) in from the edge
TRAPPED = 25             # inside the figure, despill only pixels whose red and blue stand this far above green
SPECK = 8                # connected bits smaller than this (in 512px pixels) are stray paint, dropped


def key(frame):
    """A 512px RGB frame on magenta -> RGBA with the background clear and the magenta fringe taken out."""
    rgb = np.asarray(frame.convert('RGB'), float)
    dist = np.sqrt(((rgb - MAGENTA) ** 2).sum(-1))
    # Magenta is red and blue with no green: how far a pixel is from it is mostly how much green it has against the others.
    a = np.clip((dist - LO) / (HI - LO), 0, 1)
    lab, n = ndimage.label(a > 0.5)
    if n:
        sizes = ndimage.sum(np.ones_like(a), lab, range(1, n + 1))
        keep = np.isin(lab, 1 + np.where(sizes >= SPECK)[0])
        keep = ndimage.binary_dilation(keep, iterations=2)
        a = np.where(keep, a, 0)
    safe = np.maximum(a, 1e-3)[..., None]
    col = np.clip((rgb - (1 - a[..., None]) * MAGENTA) / safe, 0, 255)
    # Despill: near the edge, a pixel whose red and blue both stand above its green still carries magenta; bring the two down
    # to the green (the outline is a dark neutral, skin is red without blue, the tee blue without red, so none is touched).
    edge = ndimage.binary_dilation(a < 0.98, iterations=EDGE) & (a > 0)
    m = np.minimum(col[..., 0], col[..., 2])
    spill = np.clip(m - col[..., 1], 0, None)
    # Away from the edge only clearly purple pixels (magenta trapped in a fist or between fingers) are touched.
    spill = np.where(edge | (spill > TRAPPED), spill, 0)
    col[..., 0] -= spill
    col[..., 2] -= spill
    return np.dstack([col, a * 255])


def halve(rgba):
    """512 -> 256, averaging colour by coverage so no magenta or black creeps into the edge."""
    a = rgba[..., 3:] / 255.0
    pre = np.dstack([rgba[..., :3] * a, a])
    small = pre.reshape(256, 2, 256, 2, 4).mean((1, 3))
    al = small[..., 3:]
    col = np.where(al > 0, small[..., :3] / np.maximum(al, 1e-6), 0)
    return Image.fromarray(np.dstack([col, al * 255]).round().clip(0, 255).astype(np.uint8), 'RGBA')


def frames(task):
    path = os.path.join(DIR, f'out-{task}.png')
    if not os.path.exists(path):
        return None
    im = Image.open(path)
    if im.size != (1536, 1024):
        sys.exit(f'{path}: size {im.size}, expected 1536x1024')
    return [im.crop(((i % 3) * 512, (i // 3) * 512, (i % 3) * 512 + 512, (i // 3) * 512 + 512)) for i in range(6)]


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else OUT
    sheet = Image.new('RGBA', (COLS * CELL, ROWS * CELL), (0, 0, 0, 0))
    cells, missing = {}, []
    for task, where in TASKS.items():
        fr = frames(task)
        if fr is None:
            missing.append(task)
            continue
        for (r, c), f in zip(where, fr):
            cells[(r, c)] = halve(key(f))
    for task in missing:
        for (r, c) in TASKS[task]:
            if r == 3 and c in BACK_STANDIN and (3, BACK_STANDIN[c]) in cells:
                cells[(r, c)] = cells[(3, BACK_STANDIN[c])]
            else:
                sys.exit(f'task {task}: no out-{task}.png and no stand-in for row {r} column {c}')
    # Round 737 (owner: walking up, his left arm doesn't move): redrawn back frames with both arms swinging replace the task
    # frames once they exist: arm-a-out.png (3x2, back frames 4-9) and arm-b-out.png (2x1, back frames 2-3).
    for name, where in ARM_REDRAW.items():
        path = os.path.join(DIR, name)
        if os.path.exists(path):
            im = Image.open(path)
            for i, (r, c) in enumerate(where):
                cells[(r, c)] = halve(key(im.crop(((i % 3) * 512, (i // 3) * 512, (i % 3) * 512 + 512, (i // 3) * 512 + 512))))
    # Round 753 (owner: arms and legs must alternate as a person's do): a view's eight walk frames redrawn by ChatGPT
    # (tools/hero-sheets/walk753/out-<view>.png) replace them; a redrawn left row is mirrored into the right row.
    from build_walk_redo import redrawn
    for (r, c), f in redrawn().items():
        cells[(r, c)] = halve(key(f))
        if r == 1:
            cells[(2, c)] = cells[(r, c)].transpose(Image.FLIP_LEFT_RIGHT)
    for (r, c), im in cells.items():
        sheet.paste(im, (c * CELL, r * CELL))
    sheet.save(out, optimize=True)
    print('wrote', out, '(stand-ins for tasks ' + ', '.join(map(str, missing)) + ')' if missing else '')


if __name__ == '__main__':
    main()

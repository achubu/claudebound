#!/usr/bin/env python3
"""The hero's walk, redrawn by ChatGPT one view at a time (Round 753, owner: arms and legs must alternate as a person's do).

    python3 tools/build_walk_redo.py --inputs       # writes tools/hero-sheets/walk753/in-<view>.png
    python3 tools/build_new_base_hero.py            # uses out-<view>.png wherever it exists

Each sheet is the eight walk frames (game columns 1-8) of one view, 4x2 on magenta, 384x512 cells (the 512px frames ChatGPT
drew, cropped to their middle 384 columns; the hero is at most 290px wide there). Views: front (row 0), left (row 1; the
right row is it mirrored), back (row 3).
"""
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_new_base_hero import DIR as R712, TASKS, ARM_REDRAW  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, 'tools', 'hero-sheets', 'walk753')
VIEWS = {'front': 0, 'left': 1, 'back': 3}
CW, CH, X0 = 384, 512, 64           # cell size, and where it sits in a 512px frame


def source_frame(r, c):
    """The 512px frame on magenta the game's cell (r, c) is built from today."""
    for name, where in ARM_REDRAW.items():
        if (r, c) in where:
            i = where.index((r, c))
            im = Image.open(os.path.join(R712, name)).convert('RGB')
            return im.crop(((i % 3) * 512, (i // 3) * 512, (i % 3) * 512 + 512, (i // 3) * 512 + 512))
    for task, where in TASKS.items():
        if (r, c) in where:
            i = where.index((r, c))
            im = Image.open(os.path.join(R712, f'out-{task}.png')).convert('RGB')
            return im.crop(((i % 3) * 512, (i // 3) * 512, (i % 3) * 512 + 512, (i // 3) * 512 + 512))
    raise KeyError((r, c))


def inputs():
    os.makedirs(DIR, exist_ok=True)
    for view, r in VIEWS.items():
        sheet = Image.new('RGB', (4 * CW, 2 * CH), (255, 0, 255))
        for i, c in enumerate(range(1, 9)):
            sheet.paste(source_frame(r, c).crop((X0, 0, X0 + CW, CH)), ((i % 4) * CW, (i // 4) * CH))
        path = os.path.join(DIR, f'in-{view}.png')
        sheet.save(path, optimize=True)
        print('wrote', path)


def redrawn():
    """{(row, column): 512px RGB frame on magenta} for every view ChatGPT has redrawn (out-<view>.png)."""
    cells = {}
    for view, r in VIEWS.items():
        path = os.path.join(DIR, f'out-{view}.png')
        if not os.path.exists(path):
            continue
        im = Image.open(path).convert('RGB')
        if im.size != (4 * CW, 2 * CH):
            sys.exit(f'{path}: size {im.size}, expected {4 * CW}x{2 * CH}')
        for i, c in enumerate(range(1, 9)):
            f = Image.new('RGB', (512, 512), (255, 0, 255))
            f.paste(im.crop(((i % 4) * CW, (i // 4) * CH, (i % 4) * CW + CW, (i // 4) * CH + CH)), (X0, 0))
            cells[(r, c)] = f
        # Round 765 (owner: the hero looks very different from the front and the back): a view's idle frame redrawn to match
        # the others (out-<view>-idle.png, one 384x512 cell) replaces column 0.
        idle = os.path.join(DIR, f'out-{view}-idle.png')
        if os.path.exists(idle):
            im = Image.open(idle).convert('RGB')
            if im.size != (CW, CH):
                sys.exit(f'{idle}: size {im.size}, expected {CW}x{CH}')
            f = Image.new('RGB', (512, 512), (255, 0, 255))
            f.paste(im, (X0, 0))
            cells[(r, 0)] = f
    return cells


if __name__ == '__main__':
    if '--inputs' in sys.argv:
        inputs()
    else:
        print(__doc__)

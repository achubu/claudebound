#!/usr/bin/env python3
"""Check a beltless hero sheet against today's hero (Round 693).

    python3 tools/beltless_check.py candidate.png [review.png]

The candidate must be the hero sheet (assets/characters/protagonist-walk9.png, 2304x1024, 9x4 cells of 256px) with only the
belt, its buckle, the holster pouch and the cable hanging from it taken away, the shirt hem and trousers drawn in where they
were. Everything else stays byte for byte: outside each cell's belt band (rows BAND) no pixel may change. The review picture
puts today's hero and the candidate side by side at 3x for every frame, the belt band marked, for checking by eye.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw

HERO = 'assets/characters/protagonist-walk9.png'
CELL, COLS, ROWS = 256, 9, 4
BAND = (112, 206)   # cell rows that may change: shirt hem, belt, holster, cable; hands inside it must still match


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    hero = Image.open(HERO).convert('RGBA')
    cand = Image.open(sys.argv[1]).convert('RGBA')
    if cand.size != hero.size:
        sys.exit(f'FAIL: size {cand.size}, expected {hero.size}')
    a, b = np.asarray(hero).astype(int), np.asarray(cand).astype(int)
    diff = np.abs(a - b).max(2) > 0
    bad = 0
    for r in range(ROWS):
        for c in range(COLS):
            d = diff[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL].copy()
            d[BAND[0]:BAND[1]] = False
            n = int(d.sum())
            if n:
                bad += 1
                ys, xs = np.where(d)
                print(f'frame {r * COLS + c + 1}: {n} pixels changed outside the belt band '
                      f'(x {xs.min()}-{xs.max()}, y {ys.min()}-{ys.max()})')
    if len(sys.argv) > 2:
        z, crop = 3, (40, BAND[0] - 14, 216, BAND[1] + 14)
        w, h = (crop[2] - crop[0]) * z, (crop[3] - crop[1]) * z
        out = Image.new('RGB', (COLS * (2 * w + 12), ROWS * (h + 30)), (140, 145, 150))
        dr = ImageDraw.Draw(out)
        for r in range(ROWS):
            for c in range(COLS):
                box = (c * CELL + crop[0], r * CELL + crop[1], c * CELL + crop[2], r * CELL + crop[3])
                for k, im in enumerate((hero, cand)):
                    bg = Image.new('RGBA', (box[2] - box[0], box[3] - box[1]), (140, 145, 150, 255))
                    bg.alpha_composite(im.crop(box))
                    x, y = c * (2 * w + 12) + k * w, r * (h + 30) + 26
                    out.paste(bg.resize((w, h), Image.NEAREST).convert('RGB'), (x, y))
                    for yy in (14 * z, (BAND[1] - BAND[0] + 14) * z):
                        dr.line((x, y + yy, x + w, y + yy), fill=(255, 220, 0))
                dr.text((c * (2 * w + 12) + 4, r * (h + 30) + 6), f'{r * COLS + c + 1}: now | beltless',
                        fill=(0, 0, 0))
        out.save(sys.argv[2])
    print('FAIL' if bad else 'OK: nothing changed outside the belt band', f'({bad} frames)' if bad else '')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()

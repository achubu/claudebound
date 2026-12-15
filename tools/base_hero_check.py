#!/usr/bin/env python3
"""Check a new overlay-friendly base hero against today's hero's poses (Round 696).

    python3 tools/base_hero_check.py candidate.png [review.png]

The new base hero is redrawn in simpler clothes but keeps today's animation: the same 2304x1024 sheet, 9 columns x 4 rows of
256px cells, and in every cell the head, hands and feet where today's hero has them, so helmets, gloves and boots fitted to
today's hero still sit right. Per frame this fails when the top of the head or the lowest foot moves more than 2px, the
figure's centre moves more than 3px, or the silhouettes overlap less than MIN_IOU (simpler clothes are a little slimmer).
The review puts today's hero and the candidate side by side for every frame, with the candidate's outline over today's hero.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw

HERO = 'unused assets/characters/protagonist-walk9-r695.png'  # Round 734: the original hero, now that the game draws the new base hero
CELL, COLS, ROWS = 256, 9, 4
MIN_IOU, EDGE_PX, CENTRE_PX = 0.85, 2, 3


def cell(arr, n):
    r, c = divmod(n - 1, COLS)
    return arr[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL]


def measure(mask):
    ys, xs = np.where(mask)
    return ys.min(), ys.max(), xs.mean(), ys.mean()


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    hero, cand = (Image.open(p).convert('RGBA') for p in (HERO, sys.argv[1]))
    if cand.size != hero.size:
        sys.exit(f'FAIL: size {cand.size}, expected {hero.size}')
    a, b = np.asarray(hero)[..., 3] > 127, np.asarray(cand)[..., 3] > 127
    bad = 0
    for n in range(1, ROWS * COLS + 1):
        ma, mb = cell(a, n), cell(b, n)
        if not mb.any():
            print(f'frame {n}: empty'); bad += 1; continue
        ta, fa, xa, ya = measure(ma)
        tb, fb, xb, yb = measure(mb)
        iou = (ma & mb).sum() / max(1, (ma | mb).sum())
        why = []
        if abs(int(ta) - int(tb)) > EDGE_PX: why.append(f'head top {tb} vs {ta}')
        if abs(int(fa) - int(fb)) > EDGE_PX: why.append(f'feet {fb} vs {fa}')
        if np.hypot(xa - xb, ya - yb) > CENTRE_PX: why.append(f'centre moved {np.hypot(xa - xb, ya - yb):.1f}px')
        if iou < MIN_IOU: why.append(f'silhouette overlap {iou:.2f} < {MIN_IOU}')
        if why:
            bad += 1
            print(f'frame {n}: ' + '; '.join(why))
    if len(sys.argv) > 2:
        z = 2
        out = Image.new('RGB', (COLS * (2 * CELL * z + 8), ROWS * (CELL * z + 24)), (140, 145, 150))
        dr = ImageDraw.Draw(out)
        edge = b & ~np.pad(b, 1)[2:, 1:-1] | b & ~np.pad(b, 1)[:-2, 1:-1] | b & ~np.pad(b, 1)[1:-1, 2:] | b & ~np.pad(b, 1)[1:-1, :-2]
        for n in range(1, ROWS * COLS + 1):
            r, c = divmod(n - 1, COLS)
            box = (c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL)
            for k, im in enumerate((hero, cand)):
                bg = Image.new('RGBA', (CELL, CELL), (140, 145, 150, 255))
                bg.alpha_composite(im.crop(box))
                px = np.asarray(bg).copy()
                if k == 0:
                    px[cell(edge, n)] = (255, 0, 255, 255)
                x, y = c * (2 * CELL * z + 8) + k * CELL * z, r * (CELL * z + 24) + 20
                out.paste(Image.fromarray(px).resize((CELL * z, CELL * z), Image.NEAREST).convert('RGB'), (x, y))
            dr.text((c * (2 * CELL * z + 8) + 4, r * (CELL * z + 24) + 4), f'{n}: now (new outline) | new', fill=(0, 0, 0))
        out.save(sys.argv[2])
    print(f'FAIL ({bad} frames)' if bad else 'OK: every frame keeps today\'s pose')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()

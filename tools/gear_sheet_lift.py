#!/usr/bin/env python3
"""Lift one gear piece from ChatGPT's 36-frame gear sheets onto the game's hero (Round 709).

ChatGPT draws the hero wearing the piece over the reference grids in tools/gear-sheets/ref/ (Round 707: each direction's
nine frames in a 3x3 grid, 256px cells pasted into 768x768 on magenta, scaled to 1024x1024). Everything but the piece stays
as it was, so the piece is exactly what changed:

  1. Rebuild each reference grid from the hero sheet on disk (the same layout), so the comparison is against today's hero.
  2. A pixel is the piece where ChatGPT's picture differs from the reference by more than --tol, below --ymin in the frame
     (never the head, unless --head for a helmet). Small specks are dropped, holes inside the piece filled.
  3. Both pictures go back to 768x768 (the cells' own scale) and the piece's pixels are taken from ChatGPT's picture there,
     each cell back to its frame: the overlay is 2304x1024 like every look.

Usage: python3 tools/gear_sheet_lift.py <look> [--out assets/characters/looks/<look>/overlay.png] [--ymin 140] [--head]
       [--tol 40] [--cover foot] [--report]
  --cover: the hero's part the piece replaces (gear_place.py's targets); ChatGPT's pixels there are taken even where they
  are close to the old colour, and --report counts what of it is left showing (where ChatGPT drew the piece smaller).
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERO = os.path.join(ROOT, 'unused assets/characters/protagonist-walk9-r709.png')  # Round 731: the gear is drawn and lifted on the simple hero (the game draws the original again)
GAUNTLET = os.path.join(ROOT, 'assets/characters/looks/aetherlink/overlay.png')  # never painted over
DIRS = ['front', 'left', 'right', 'back']
CELL, COLS, GRID, BIG = 256, 9, 768, 1024
FILL = 3  # px: how far a sliver of the covered part may be filled from the piece


def ref_grid(hero, row):
    g = Image.new('RGBA', (GRID, GRID), (255, 0, 255, 255))
    for c in range(COLS):
        g.alpha_composite(hero.crop((c * CELL, row * CELL, c * CELL + CELL, row * CELL + CELL)), ((c % 3) * CELL, (c // 3) * CELL))
    return g.convert('RGB')


def arg(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


def cover_mask(name, ymin):
    """What the piece must cover on the hero (tools/gear_place.py's targets: 'foot' is the shoe and the bare ankle)."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import gear_place
    return gear_place.cover_target(name, ymin)


def despill(px, near_bg):
    """Take the magenta out of the piece's edge: where both red and blue stand above green beside the background."""
    p = px.astype(int)
    s = np.minimum(p[..., 0] - p[..., 1], p[..., 2] - p[..., 1]) - 15
    fix = near_bg & (s > 0)
    p[..., 0][fix] -= s[fix]
    p[..., 2][fix] -= s[fix]
    return np.clip(p, 0, 255).astype(np.uint8), near_bg & (s > 70)


def lift(look, ymin=140, tol=40, head=False, cover=None):
    hero = Image.open(HERO).convert('RGBA')
    cov = cover_mask(cover, ymin) if cover else None
    gauntlet = np.asarray(Image.open(GAUNTLET).convert('RGBA').getchannel('A')) > 0
    out = np.zeros((hero.height, hero.width, 4), np.uint8)
    stats = []
    for row, d in enumerate(DIRS):
        src = Image.open(os.path.join(ROOT, 'tools/gear-sheets', look, d + '.png')).convert('RGB')
        if src.size != (BIG, BIG):
            raise SystemExit(f'{d}.png is {src.size}, expected {BIG}x{BIG}')
        ref = ref_grid(hero, row)
        big_ref = np.array(ref.resize((BIG, BIG), Image.LANCZOS)).astype(int)
        diff = np.abs(np.array(src).astype(int) - big_ref).max(2) > tol
        # back to the cells' own scale: a pixel is the piece when most of what it covers changed
        m = np.array(Image.fromarray((diff * 255).astype(np.uint8)).resize((GRID, GRID), Image.BOX)) > 127
        small = np.array(src.resize((GRID, GRID), Image.LANCZOS))
        refs = np.array(ref).astype(int)
        for c in range(COLS):
            x0, y0 = (c % 3) * CELL, (c // 3) * CELL
            cm = m[y0:y0 + CELL, x0:x0 + CELL].copy()
            if not head:
                cm[:ymin] = False
            cm = ndimage.binary_fill_holes(ndimage.binary_closing(cm, np.ones((3, 3)), border_value=0))
            lab, n = ndimage.label(cm)
            if n:
                sizes = ndimage.sum(cm, lab, range(1, n + 1))
                cm = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= 20])
            px = small[y0:y0 + CELL, x0:x0 + CELL]
            # never paint the magenta background: where ChatGPT left background, the piece isn't there
            bg = (px[..., 0] > 200) & (px[..., 1] < 80) & (px[..., 2] > 200)
            fx, fy = c * CELL, row * CELL
            # the part of the hero the piece replaces is the piece wherever ChatGPT drew anything there, even in a
            # colour close to the old one (a dark boot over a dark sole)
            cc = None
            if cov is not None:
                cc = cov[fy:fy + CELL, fx:fx + CELL]
                # and round it, any pixel ChatGPT changed even a little (the old shoe's dark sole is not in the target)
                near = ndimage.binary_dilation(cc, iterations=12)
                fine = np.abs(px.astype(int) - refs[y0:y0 + CELL, x0:x0 + CELL]).max(2) > 12
                cm |= cc | (near & fine)
            px, gone = despill(px, ndimage.binary_dilation(bg, iterations=2))
            cm &= ~bg & ~gone
            # a pixel ChatGPT left as it was is not the piece (the trousers over a boot top), unless it is the part replaced
            same = np.abs(px.astype(int) - refs[y0:y0 + CELL, x0:x0 + CELL]).max(2) <= 12
            cm &= ~same | (cc if cov is not None else False)
            if not head:
                cm[:ymin] = False
            cm &= ~gauntlet[fy:fy + CELL, fx:fx + CELL]
            # magenta left between the piece and the hero (ChatGPT's background showing in a gap) is taken out too
            px, gone = despill(px, cm)
            cm &= ~gone
            if cov is not None and cm.any():
                # a sliver of the old part's outline where ChatGPT drew the piece a pixel or two narrower: filled with the
                # nearest pixel of the piece
                gap = cov[fy:fy + CELL, fx:fx + CELL] & ~cm
                dist, (iy, ix) = ndimage.distance_transform_edt(~cm, return_indices=True)
                fill = gap & (dist <= FILL)
                px[fill] = px[iy[fill], ix[fill]]
                cm = cm | fill
            out[fy:fy + CELL, fx:fx + CELL, :3][cm] = px[cm]
            out[fy:fy + CELL, fx:fx + CELL, 3][cm] = 255
            bare = (cov[fy:fy + CELL, fx:fx + CELL] & ~cm) if cov is not None else np.zeros_like(cm)
            stats.append((d, c, int(cm.sum()), int(bare.sum())))
    return Image.fromarray(out, 'RGBA'), stats


def main():
    if len(sys.argv) < 2 or sys.argv[1].startswith('-'):
        raise SystemExit(__doc__)
    look = sys.argv[1]
    img, stats = lift(look, arg('--ymin', 140), arg('--tol', 40), '--head' in sys.argv, arg('--cover', ''))
    dest = arg('--out', os.path.join(ROOT, 'assets/characters/looks', look, 'overlay.png'))
    img.save(dest, optimize=True)
    print('wrote', dest)
    if '--report' in sys.argv:
        for d, c, n, holes in stats:
            print(f'{d} {c}: {n} px, {holes} px of the covered part left showing')


if __name__ == '__main__':
    main()

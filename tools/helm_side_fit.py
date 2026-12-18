#!/usr/bin/env python3
"""Round 771 (owner: "only the black helmet is good in the side view, the rest are too long or off"); Round 772 (owner: "make sure
they cover the chin", "front view of other helmets needs to be similar to the black one"): front and side rows, each fitted to
cover what the Neon Helm covers in that frame, chin included, at the smallest size that does (one size per row).

Measured on the hero sheet (256px cells): seen from the side, the older helmet looks were about 1.43 x as wide as the hero's
head and reached 8-13px further down than the Neon Helm (ChatGPT's, drawn on the hero, about 1.05 x), while from the front
they are about 1.15 x. This fits each older helmet's side rows (facing left, and facing right, its mirror) to the front's
proportion, as tools/helm_back_fit.py does for the back: every side frame is scaled by ONE factor (both sides alike, never
distorted, owner rule) about the top middle of the hero's head, so it stays on the crown and shrinks toward it. The factor
is raised frame by frame, if needed, until no skin or clothing of the head (its top 42 rows) under the old helmet is left
uncovered (hair outside is hidden by tools/helm_hair_erase.py, which this runs afterwards).

  python3 tools/helm_side_fit.py            fit every older helmet (from its kept original side row, so it can be run again)
  python3 tools/helm_side_fit.py --check    exit 1 if a helmet's side is wider over the head than its front could allow

The original side rows are kept in tools/art-refresh/helm-side-fit/<look>.png. A helmet ChatGPT drew on every frame
("drawn": true, the Neon Helm) stays as drawn. The side rows of each look's erase.png are cleared first (they were made for
the old, larger helmet) and the hair erase is rebuilt.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from helm_back_fit import helmets, ratio, box, head_w, HERO, LOOKS, CELL, COLS, FRONT  # noqa: E402

KEEP = os.path.join(ROOT, 'tools/art-refresh/helm-side-fit')
LEFT, RIGHT = 1, 2
ROWS_FIT = {FRONT: '-front', LEFT: ''}  # the rows fitted, and the suffix of their kept originals (facing right is facing left mirrored)
SHIFT = 6        # how far (px) a frame's helmet may move to cover the head
START = 0.85     # the search starts with the helmet this wide, x the head's width, and grows by 1% steps
NEON = 'neon-helm'  # the model (owner): ChatGPT drew it on the hero, and it fits from every side
LOOSE = 1.3      # --check: at most this much wider over the head than the Neon Helm (the older side drawings, wide front to back and open below, need up to 1.26 x to cover the chin)

heroim = np.asarray(Image.open(HERO).convert('RGBA'))
neon = np.asarray(Image.open(os.path.join(LOOKS, NEON, 'overlay.png')).convert('RGBA'))[..., 3]


def head(row, col):  # (left, top, right) of the hero's head in a cell: its widest span in the 42 rows below the figure's top
    f = heroim[row * CELL:(row + 1) * CELL, col * CELL:(col + 1) * CELL, 3] > 0
    top = np.where(f.any(1))[0][0]; xs = np.where(f[top:top + 42].any(0))[0]
    return xs[0], top, xs[-1] + 1


def placed(cell, k, cx, ty):  # the cell's helmet scaled by k about (cx, ty)
    x0, y0, x1, y1 = box(np.asarray(cell)[..., 3] > 0); piece = cell.crop((x0, y0, x1, y1))
    nw, nh = max(1, round((x1 - x0) * k)), max(1, round((y1 - y0) * k)); out = Image.new('RGBA', (CELL, CELL))
    out.alpha_composite(piece.resize((nw, nh), Image.LANCZOS), (round(cx + (x0 - cx) * k), round(ty + (y0 - ty) * k))); return out


def need(row, c):
    """what a helmet must cover in a cell: the hero's skin and clothing that the Neon Helm covers there, the chin included
    (Round 772, owner: "make sure they cover the chin"); only the dark outline is left out"""
    hx0, top, hx1 = head(row, c); sl = (slice(row * CELL, (row + 1) * CELL), slice(c * CELL, (c + 1) * CELL)); hc = heroim[sl]
    dark = hc[..., :3].astype(int).sum(2) < 270
    return (hc[..., 3] > 200) & (neon[sl] > 128) & ~dark, (hx0 + hx1) / 2, top  # hair included: shaded skin reads as hair


def best_shift(cell, k, must, cx, top):  # the smallest move (within SHIFT px) that leaves at most 2 of those pixels uncovered
    a = np.asarray(placed(cell, k, cx, top))[..., 3] >= 30; best = None
    for dy in range(-SHIFT, SHIFT + 1):
        for dx in range(-SHIFT, SHIFT + 1):
            m = np.roll(np.roll(a, dy, 0), dx, 1)
            if int((must & ~m).sum()) <= 2 and (best is None or dx * dx + dy * dy < best[0] ** 2 + best[1] ** 2): best = (dx, dy)
    return best


def fitted(name, im, row):
    keep = os.path.join(KEEP, name + ROWS_FIT[row] + '.png')
    if not os.path.exists(keep): os.makedirs(KEEP, exist_ok=True); im.crop((0, row * CELL, COLS * CELL, (row + 1) * CELL)).save(keep)
    orig = Image.open(keep).convert('RGBA')
    cells = [orig.crop((c * CELL, 0, (c + 1) * CELL, CELL)) for c in range(COLS)]; heads = [need(row, c) for c in range(COLS)]
    # ONE size for the whole row (a size per frame flickers, Round 704): the smallest that, moved by at most SHIFT px in each
    # frame, covers what the Neon Helm covers there.
    w0 = float(np.median([(lambda b: b[2] - b[0])(box(np.asarray(cl)[..., 3] > 40)) / head_w(row, c) for c, cl in enumerate(cells)]))
    k = START / w0
    while k < 1.3:
        shifts = [best_shift(cells[c], k, *heads[c]) for c in range(COLS)]
        if all(shifts): break
        k += 0.01
    else:
        sys.exit(f'{name}: row {row} cannot cover what the Neon Helm covers')
    for c in range(COLS):
        dx, dy = shifts[c]  # the move found for the scaled helmet, applied after scaling (as the search tried it)
        p = Image.fromarray(np.roll(np.roll(np.asarray(placed(cells[c], k, heads[c][1], heads[c][2])), dy, 0), dx, 1)); im.paste(p, (c * CELL, row * CELL))
        if row == LEFT: im.paste(p.transpose(Image.FLIP_LEFT_RIGHT), (c * CELL, RIGHT * CELL))
    return round(k, 3)


def fit(name):
    path = os.path.join(LOOKS, name, 'overlay.png'); im = Image.open(path).convert('RGBA')
    ks = {row: fitted(name, im, row) for row in ROWS_FIT}; im.save(path)
    ep = os.path.join(LOOKS, name, 'erase.png')
    if os.path.exists(ep): os.remove(ep)  # made for the old, larger helmet; helm_hair_erase.py rebuilds it
    meta_p = os.path.join(LOOKS, name, 'look.json'); meta = json.load(open(meta_p)); meta['v'] = meta.get('v', 1) + 1
    json.dump(meta, open(meta_p, 'w'), indent=1); open(meta_p, 'a').write('\n')
    a = np.asarray(im)[..., 3]
    print(f'{name}: front scaled by {ks[FRONT]} ({ratio(a, FRONT):.3f} x the head, Neon Helm {ratio(neon, FRONT):.3f}), '
          f'side by {ks[LEFT]} ({ratio(a, LEFT):.3f}, Neon Helm {ratio(neon, LEFT):.3f})')


def problems(n):
    over = np.asarray(Image.open(os.path.join(LOOKS, n, 'overlay.png')).convert('RGBA'))[..., 3]; bad = []
    for row in ROWS_FIT:
        if ratio(over, row) > ratio(neon, row) * LOOSE: bad.append(f'{n}: row {row} {ratio(over, row):.3f} x the head, Neon Helm {ratio(neon, row):.3f}')
        miss = [c for c in range(COLS) if int((need(row, c)[0] & ~(over[row * CELL:(row + 1) * CELL, c * CELL:(c + 1) * CELL] >= 30)).sum()) > 2]
        if miss: bad.append(f'{n}: row {row} leaves the face or chin uncovered in frames {miss}')
    return bad


if __name__ == '__main__':
    if '--check' in sys.argv:
        bad = sum((problems(n) for n in helmets()), [])
        print('\n'.join(bad) or 'every helmet covers the head as the Neon Helm does, at its size'); sys.exit(1 if bad else 0)
    for n in helmets(): fit(n)
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools/helm_back_fit.py')], check=True)  # backs to the new fronts (rebuilds, erases)

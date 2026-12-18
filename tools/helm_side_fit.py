#!/usr/bin/env python3
"""Round 771 (owner: "only the black helmet is good in the side view, the rest are too long or off").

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
from helm_hair_erase import hair  # noqa: E402

KEEP = os.path.join(ROOT, 'tools/art-refresh/helm-side-fit')
LEFT, RIGHT = 1, 2
SLACK = 1.08
SHIFT = 6       # how far (px) a frame's helmet may move to cover the head
MIN_RATIO = 1.05  # the smallest a side may be, x the head's width (the Neon Helm's side, drawn by ChatGPT, is about 1.05)  # a side may be this much wider (relative to the head) than the front before --check complains

heroim = np.asarray(Image.open(HERO).convert('RGBA'))


def head(row, col):  # (left, top, right) of the hero's head in a cell: its widest span in the 42 rows below the figure's top
    f = heroim[row * CELL:(row + 1) * CELL, col * CELL:(col + 1) * CELL, 3] > 0
    top = np.where(f.any(1))[0][0]; xs = np.where(f[top:top + 42].any(0))[0]
    return xs[0], top, xs[-1] + 1


def placed(cell, k, cx, ty):  # the cell's helmet scaled by k about (cx, ty)
    x0, y0, x1, y1 = box(np.asarray(cell)[..., 3] > 0); piece = cell.crop((x0, y0, x1, y1))
    nw, nh = max(1, round((x1 - x0) * k)), max(1, round((y1 - y0) * k)); out = Image.new('RGBA', (CELL, CELL))
    out.alpha_composite(piece.resize((nw, nh), Image.LANCZOS), (round(cx + (x0 - cx) * k), round(ty + (y0 - ty) * k))); return out


def need(c):  # the head's skin and clothing in a side cell (its top 42 rows; hair and outline outside are erased, so they needn't be covered)
    hx0, top, hx1 = head(LEFT, c); hc = heroim[LEFT * CELL:(LEFT + 1) * CELL, c * CELL:(c + 1) * CELL]
    band = np.zeros((CELL, CELL), bool); band[top:top + 42] = True
    dark = hc[..., :3].astype(int).sum(2) < 270  # the outline: hidden with the hair (helm_hair_erase.py) where it shows
    return (hc[..., 3] > 200) & band & ~dark & ~hair(hc[..., :3].astype(int), hc[..., 3]), (hx0 + hx1) / 2, top


def best_shift(cell, k, c, must, cx, top):  # the smallest move (within SHIFT px) that leaves at most 2 head pixels uncovered
    a = np.asarray(placed(cell, k, cx, top))[..., 3] >= 30; best = None
    for dy in range(-SHIFT, SHIFT + 1):
        for dx in range(-SHIFT, SHIFT + 1):
            m = np.roll(np.roll(a, dy, 0), dx, 1)
            if int((must & ~m).sum()) <= 2 and (best is None or dx * dx + dy * dy < best[0] ** 2 + best[1] ** 2): best = (dx, dy)
    return best


def fitted(name, im):
    keep = os.path.join(KEEP, name + '.png')
    if not os.path.exists(keep): os.makedirs(KEEP, exist_ok=True); im.crop((0, LEFT * CELL, COLS * CELL, (LEFT + 1) * CELL)).save(keep)
    orig = Image.open(keep).convert('RGBA'); target = ratio(np.asarray(im)[..., 3], FRONT)
    cells = [orig.crop((c * CELL, 0, (c + 1) * CELL, CELL)) for c in range(COLS)]; heads = [need(c) for c in range(COLS)]
    # Round 771: ONE size for the whole side row (a size per frame flickers, Round 704), the smallest that, moved by at most
    # SHIFT px in each frame, covers that frame's head; it starts from the Neon Helm's proportion (MIN_RATIO x the head).
    w0 = float(np.median([(lambda b: b[2] - b[0])(box(np.asarray(cl)[..., 3] > 40)) / head_w(LEFT, c) for c, cl in enumerate(cells)]))
    k = MIN_RATIO / w0
    while k < 1:
        shifts = [best_shift(cells[c], k, c, *heads[c]) for c in range(COLS)]
        if all(shifts): break
        k = min(1.0, k + 0.01)
    if k >= 1: shifts = [(0, 0)] * COLS
    for c in range(COLS):
        p = placed(cells[c], k, heads[c][1] + shifts[c][0], heads[c][2] + shifts[c][1])
        im.paste(p, (c * CELL, LEFT * CELL)); im.paste(p.transpose(Image.FLIP_LEFT_RIGHT), (c * CELL, RIGHT * CELL))
    return [round(k, 3)], target


def clear_side_erase(name):
    p = os.path.join(LOOKS, name, 'erase.png')
    if os.path.exists(p):
        e = Image.open(p).convert('RGBA'); e.paste(Image.new('RGBA', (COLS * CELL, 2 * CELL)), (0, LEFT * CELL)); e.save(p)


def fit(name):
    path = os.path.join(LOOKS, name, 'overlay.png'); im = Image.open(path).convert('RGBA')
    ks, target = fitted(name, im); im.save(path); clear_side_erase(name)
    meta_p = os.path.join(LOOKS, name, 'look.json'); meta = json.load(open(meta_p)); meta['v'] = meta.get('v', 1) + 1
    json.dump(meta, open(meta_p, 'w'), indent=1); open(meta_p, 'a').write('\n')
    print(f'{name}: side rows scaled by {min(ks)}-{max(ks)} (front {target:.3f} x the head, side now {ratio(np.asarray(im)[..., 3], LEFT):.3f})')


if __name__ == '__main__':
    if '--check' in sys.argv:
        bad = []
        for n in helmets():
            a = np.asarray(Image.open(os.path.join(LOOKS, n, 'overlay.png')).convert('RGBA'))[..., 3]; f, s = ratio(a, FRONT), ratio(a, LEFT)
            if s > f * SLACK: bad.append(f'{n}: side {s:.3f} x the head, front {f:.3f}')
        print('\n'.join(bad) or 'every helmet\'s side fits the head as its front does'); sys.exit(1 if bad else 0)
    for n in helmets(): fit(n)
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools/hero_look_add.py'), '--rebuild'], check=True)
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools/helm_hair_erase.py')], check=True)

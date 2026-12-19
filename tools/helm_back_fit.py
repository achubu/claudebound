#!/usr/bin/env python3
"""Round 676 (owner: "the back view of the helmet makes it look too wide on the character can you check that?").

Measured on the hero sheet (rows down, left, right, up; 256px cells): seen from the front a helmet is about 7% wider than the
hero's head, seen from behind about 16% wider, so from behind it reads as a wide dome. This fits each helmet look's back row
(the fourth) to the front's proportion: every back frame is scaled by ONE factor (both sides alike, never distorted, owner
rule), so its width over the head matches the front's, kept on its neck rim and centred where it was. The factor is raised
frame by frame, if needed, until no pixel of the head under the old helmet is left fully uncovered.

  python3 tools/helm_back_fit.py            fit every helmet look (from its original back row, so it can be run again)
  python3 tools/helm_back_fit.py --check    exit 1 if a helmet's back is wider over the head than its front

The original back rows are kept in tools/art-refresh/helm-back-fit/<look>.png; a look added later is fitted from its own
overlay the first time. Each fitted look's art version (look.json "v") goes up, then the registry is rebuilt.
"""
import glob, json, os, subprocess, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERO = os.path.join(ROOT, 'assets/characters/protagonist-walk9.png')
LOOKS = os.path.join(ROOT, 'assets/characters/looks')
KEEP = os.path.join(ROOT, 'tools/art-refresh/helm-back-fit')
CELL, COLS, FRONT, BACK = 256, 9, 0, 3
SLACK = 1.03  # a back may be this much wider (relative to the head) than the front before --check complains

hero = np.asarray(Image.open(HERO).convert('RGBA'))[..., 3]


def head_w(row, col):  # the hero's head (hair included): its widest span in the 42 rows below the top of the figure
    f = hero[row * CELL:(row + 1) * CELL, col * CELL:(col + 1) * CELL] > 0
    top = np.where(f.any(1))[0][0]; xs = np.where(f[top:top + 42].any(0))[0]
    return xs[-1] - xs[0] + 1


def box(a):
    ys = np.where(a.any(1))[0]; xs = np.where(a.any(0))[0]
    return xs[0], ys[0], xs[-1] + 1, ys[-1] + 1


def ratio(over, row):  # the helmet's width over the head's, the median over the row's frames
    return float(np.median([(lambda b: b[2] - b[0])(box(over[row * CELL:(row + 1) * CELL, c * CELL:(c + 1) * CELL] > 40)) / head_w(row, c) for c in range(COLS)]))


def placed(cell, k):  # the cell's helmet scaled by k, on its own neck rim, centred where it was
    x0, y0, x1, y1 = box(np.asarray(cell)[..., 3] > 40); piece = cell.crop((x0, y0, x1, y1))
    nw, nh = round((x1 - x0) * k), round((y1 - y0) * k); out = Image.new('RGBA', (CELL, CELL))
    out.alpha_composite(piece.resize((nw, nh), Image.LANCZOS), (round((x0 + x1) / 2 - nw / 2), y1 - nh)); return out


def fitted(name, im):  # the helmet's back row fitted from its kept original; im is changed in place, the factors returned
    keep = os.path.join(KEEP, name + '.png')
    if not os.path.exists(keep): os.makedirs(KEEP, exist_ok=True); im.crop((0, BACK * CELL, COLS * CELL, (BACK + 1) * CELL)).save(keep)
    orig = Image.open(keep).convert('RGBA'); a = np.asarray(im)[..., 3]
    target = ratio(a, FRONT); ks = []; cells = []
    for c in range(COLS):
        cell = orig.crop((c * CELL, 0, (c + 1) * CELL, CELL)); oa = np.asarray(cell)[..., 3]; hb = hero[BACK * CELL:(BACK + 1) * CELL, c * CELL:(c + 1) * CELL]
        x0, _, x1, _ = box(oa > 40); k = min(1.0, target * head_w(BACK, c) / (x1 - x0))
        while k < 1 and int(((oa > 200) & (np.asarray(placed(cell, k))[..., 3] < 30) & (hb > 200)).sum()): k = min(1.0, k + 0.005)
        cells.append(cell); ks.append(round(k, 3))
    # Round 791 (owner: "the helmet seems to pulse or change size when walking north"): one factor for the whole back row,
    # the largest any frame needs to cover its head, so the helmet keeps one size while he walks
    k = max(ks)
    for c, cell in enumerate(cells): im.paste(placed(cell, k), (c * CELL, BACK * CELL))
    return [k] * COLS, target


def fit(name):
    path = os.path.join(LOOKS, name, 'overlay.png'); im = Image.open(path).convert('RGBA')
    ks, target = fitted(name, im)
    im.save(path)
    meta_p = os.path.join(LOOKS, name, 'look.json'); meta = json.load(open(meta_p)); meta['v'] = meta.get('v', 1) + 1
    json.dump(meta, open(meta_p, 'w'), indent=1); open(meta_p, 'a').write('\n')
    print(f'{name}: back row scaled by {min(ks)}-{max(ks)} (front {target:.3f} x the head, back now {ratio(np.asarray(im)[..., 3], BACK):.3f})')


def helmets():
    # (Round 752: a helmet ChatGPT drew on every frame, "drawn": true, stays as drawn)
    return sorted(n for n in os.listdir(LOOKS) if os.path.exists(os.path.join(LOOKS, n, 'look.json')) and (lambda m: m['slot'] == 'helmet' and not m.get('drawn'))(json.load(open(os.path.join(LOOKS, n, 'look.json')))))


if __name__ == '__main__':
    if '--check' in sys.argv:
        bad = []
        for n in helmets():
            a = np.asarray(Image.open(os.path.join(LOOKS, n, 'overlay.png')).convert('RGBA'))[..., 3]; f, b = ratio(a, FRONT), ratio(a, BACK)
            if b > f * SLACK:
                # Round 735: a back the fit could make no narrower without uncovering the head (the new base hero's head is
                # narrower from behind than the original's, its hair less bushy) passes; one it could make narrower fails.
                best = Image.open(os.path.join(LOOKS, n, 'overlay.png')).convert('RGBA'); fitted(n, best)
                if b > ratio(np.asarray(best)[..., 3], BACK) + 0.005: bad.append(f'{n}: back {b:.3f} x the head, front {f:.3f}')
        print('\n'.join(bad) or 'every helmet\'s back fits the head as its front does'); sys.exit(1 if bad else 0)
    for n in helmets(): fit(n)
    # Round 779: the helmets were just fitted to today's hero sheet, so they are stamped as fitted to it (this rebuilds the registry)
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools/hero_look_add.py'), '--stamp'] + list(helmets()), check=True)
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools/helm_hair_erase.py')], check=True)  # Round 770: hair outside the refitted backs hidden

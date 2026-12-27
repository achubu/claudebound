#!/usr/bin/env python3
"""Round 770: hair that shows outside a worn helmet is hidden (each helmet look's erase.png).

The back view was redrawn with the front's fuller hair, and it poked out above the older helmets (fitted to the old, smaller
head). A helmet hides the hair under it, so in every frame the hero's hair outside the helmet's picture, from the top of the
figure down to 80% of the helmet's height, is erased before the helmet is drawn (the game draws erase.png destination-out),
with the dark outline right round that hair, and anything of the hero above the helmet's top (pale highlights too). Only background lies behind it there, so nothing is left as a hole; hair below
that line (the nape under the rim) and skin are kept. No drawing is changed.

    python3 tools/helm_hair_erase.py           write erase.png for every helmet look (a drawn look's own erase is kept and added to)
    python3 tools/helm_hair_erase.py --check   exit 1 if any helmet shows hair outside it

Run it after tools/build_drawn_look.py or tools/helm_back_fit.py, and after the hero sheet changes.
"""
import glob, json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import hero_look_add as hla  # noqa: E402
HERO = os.path.join(ROOT, 'assets/characters/protagonist-walk9.png')
LOOKS = os.path.join(ROOT, 'assets/characters/looks')
CELL, COLS, ROWS = 256, 9, 4
REACH = 0.8  # down to this share of the helmet's height
SCRAP = 25   # a piece of the hero smaller than this (px), cut off beside a helmet, is hidden too


def hair(rgb, a):
    """the hero's hair: warm blond and brown, darker and less pink than skin"""
    r, g, b = (rgb[..., i].astype(int) for i in range(3))
    return (a > 0) & (r > 80) & (r > g) & (g > b) & (b < 0.5 * r)


def shown(look_dir, hero):
    """per cell, the hero's hair pixels (and their outline) left showing outside this helmet"""
    over = np.asarray(Image.open(os.path.join(look_dir, 'overlay.png')).convert('RGBA'))[..., 3] > 128
    rgb, a = hero[..., :3], hero[..., 3]
    out = np.zeros(a.shape, bool)
    for r in range(ROWS):
        for c in range(COLS):
            sl = (slice(r * CELL, (r + 1) * CELL), slice(c * CELL, (c + 1) * CELL))
            o = over[sl]
            ys = np.where(o.any(1))[0]
            if not len(ys):
                continue
            low = int(ys[0] + REACH * (ys[-1] - ys[0]))
            band = np.zeros(o.shape, bool); band[:low] = True
            h = hair(rgb[sl], a[sl]) & ~o & band
            h[:ys[0]] |= a[sl][:ys[0]] > 0  # above the helmet's top only hair can be, pale highlights too
            lum = rgb[sl].astype(int).sum(2) / 3
            edge = ndimage.binary_dilation(h, iterations=2) & (a[sl] > 0) & (lum < 90) & ~o & band
            # Round 771: scraps of the hero (bits of outline) cut off from the body by the helmet and the hair hidden round it
            left = (a[sl] > 0) & ~o & ~(h | edge)
            lab, n = ndimage.label(left, structure=np.ones((3, 3)))
            if n:
                size = ndimage.sum(left, lab, range(1, n + 1)); low_lab = np.unique(lab[:low][lab[:low] > 0])
                edge |= np.isin(lab, [i for i in low_lab if size[i - 1] < SCRAP])
            out[sl] = h | edge
    return out


def main():
    hero = np.asarray(Image.open(HERO).convert('RGBA'))
    bad = []
    restamp = []  # Round 882: helmets that were fitted before their erase grew, stamped again after it (see below)
    for d in sorted(glob.glob(os.path.join(LOOKS, '*'))):
        jp = os.path.join(d, 'look.json')
        if not os.path.isfile(jp) or json.load(open(jp)).get('slot') != 'helmet':
            continue
        name = os.path.basename(d)
        ep = os.path.join(d, 'erase.png')
        old = np.asarray(Image.open(ep).convert('RGBA'))[..., 3] > 0 if os.path.isfile(ep) else np.zeros(hero.shape[:2], bool)
        show = shown(d, hero) & ~old
        if '--check' in sys.argv:
            if show.sum():
                bad.append(f'{name}: {int(show.sum())} hair pixels outside the helmet')
            continue
        if not show.any():
            continue  # (nothing new to hide: the look and its version stay as they are)
        meta = json.load(open(jp))
        # Round 882: the stamp covers what the look erases, so hiding more hair changes it. A helmet that was fitted before is
        # stamped again here, or every tool that stamps and then runs this (build_drawn_look, helm_side_fit) leaves it out.
        if 'heroArea' in meta and hla.fitted(meta, name):
            restamp.append(name)
        e = np.zeros(hero.shape, np.uint8); e[old | show] = (0, 0, 0, 255)
        Image.fromarray(e).save(ep, optimize=True)
        meta['v'] = meta.get('v', 1) + 1
        json.dump(meta, open(jp, 'w'), indent=1); open(jp, 'a').write('\n')
        print(f'{name}: {int(show.sum())} hair pixels hidden, v{meta["v"]}')
    if '--check' in sys.argv:
        print('\n'.join(bad) or 'no hair shows outside any helmet')
        sys.exit(1 if bad else 0)
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'hero_look_add.py')] + (['--stamp'] + restamp if restamp else ['--rebuild']),
                   check=True)


if __name__ == '__main__':
    main()

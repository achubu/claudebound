#!/usr/bin/env python3
"""Build a worn look from ChatGPT's drawn gear sheets (Round 752; the Neon Helm first).

    python3 tools/build_drawn_look.py neon-helm [--review out.png]

ChatGPT draws the piece on the base hero six frames at a time (tools/gear-sheets/<look>/out-<task>.png, each laid over the frames it
was given). The piece is what changed: in each 512px frame, the largest connected part that differs from the input and isn't
magenta, its holes filled. It is keyed off magenta as the hero is (tools/build_new_base_hero.py) and halved into the hero's 256px
cell. The right-facing row is the left row mirrored, as the hero's is.

Two pictures go to assets/characters/looks/<look>/:
  overlay.png  the piece, drawn over the hero
  erase.png    what the piece hides: base pixels ChatGPT turned to magenta (hair outside a helmet), cleared from the hero
               before the overlay (the game draws it destination-out)
Round 769: each frame's piece follows the head. When the game's hero frame has since been redrawn (the walk, Round 753 on), the
piece and its erase are moved, in whole pixels, by how far the head moved between the frame ChatGPT drew on and the frame the
game draws (its top and the middle of its top 30 rows); the piece's own pixels are never changed.
look.json gets "drawn": true (tools/helm_back_fit.py leaves a drawn helmet as ChatGPT drew it) and its art version goes up.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from build_new_base_hero import key, halve, TASKS  # noqa: E402

HERO = os.path.join(ROOT, 'tools', 'hero-sheets', 'r712')
CELL, COLS, ROWS = 256, 9, 4
# Task -> (the input it was drawn over, the cells it draws). Tasks 1-3 were drawn on the hero's own task sheets; 4 and 5 on the
# back frames the game draws (the Round 743 arm redraw), built into tools/gear-sheets/<look>/in-<task>.png.
SOURCES = {
    1: ('hero', TASKS[1]),
    2: ('hero', TASKS[2]),
    3: ('hero', TASKS[3]),
    4: ('in', [(3, c) for c in range(6)]),
    5: ('in', [(3, 6), (3, 7), (3, 8)]),
}


def mag(a):
    return (a[..., 0] > 200) & (a[..., 1] < 80) & (a[..., 2] > 200)


def frames(path):
    im = Image.open(path).convert('RGB')
    return [np.asarray(im.crop(((i % 3) * 512, (i // 3) * 512, (i % 3) * 512 + 512, (i // 3) * 512 + 512))).astype(int) for i in range(6)]


def piece(out, base):
    """mask of the drawn piece in one 512px frame"""
    ch = (np.abs(out - base).sum(2) > 30) & ~mag(out)
    lab, n = ndimage.label(ndimage.binary_closing(ch, iterations=2))
    if not n:
        return np.zeros(ch.shape, bool)
    sz = np.bincount(lab.ravel()); sz[0] = 0
    return ndimage.binary_fill_holes(lab == sz.argmax()) & ~mag(out)


def head(alpha):
    """(top row, centre x of the top 30 rows) of a figure's alpha in one cell"""
    rows = np.where((alpha > 0).sum(1) > 2)[0]
    if not len(rows):
        return None
    t = rows[0]; ys, xs = np.nonzero(alpha[t:t + 30] > 0)
    return t, xs.mean()


def shifted(a, dy, dx):
    out = np.zeros_like(a)
    h, w = a.shape[:2]
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    out[yd, xd] = a[ys, xs]
    return out


def build(look):
    d = os.path.join(ROOT, 'tools', 'gear-sheets', look)
    over = np.zeros((ROWS * CELL, COLS * CELL, 4), np.uint8)
    erase = np.zeros((ROWS * CELL, COLS * CELL, 4), np.uint8)
    done = {}
    for task, (src, cells) in SOURCES.items():
        out_p = os.path.join(d, f'out-{task}.png')
        in_p = os.path.join(HERO, f'out-{task}.png') if src == 'hero' else os.path.join(d, f'in-{task}.png')
        outs, ins = frames(out_p), frames(in_p)
        for i, (r, c) in enumerate(cells):
            o, b = outs[i], ins[i]
            m = piece(o, b)
            rgba = np.asarray(key(Image.fromarray(o.astype(np.uint8)))).copy()
            rgba[..., 3] = (rgba[..., 3] * ndimage.binary_dilation(m)).astype(np.uint8)
            cell = np.asarray(halve(rgba))
            gone = mag(o) & ~mag(b)  # what ChatGPT cleared: hair the piece hides
            e = np.zeros((512, 512, 4), np.uint8); e[gone] = (0, 0, 0, 255)
            ecell = np.asarray(Image.fromarray(e).resize((CELL, CELL), Image.BOX))
            ecell = np.where(ecell[..., 3:] >= 64, np.array([0, 0, 0, 255], np.uint8), 0).astype(np.uint8)
            drawn_on = head(np.asarray(halve(np.dstack([b, (~mag(b)) * 255]).astype(np.uint8)))[..., 3])
            done[(r, c)] = (cell, ecell, drawn_on)
    game = np.asarray(Image.open(os.path.join(ROOT, 'assets', 'characters', 'protagonist-walk9.png')).convert('RGBA'))[..., 3]
    for c in range(COLS):  # right-facing row: the left row mirrored
        if (1, c) in done:
            cell, ecell, h = done[(1, c)]
            done[(2, c)] = (np.ascontiguousarray(cell[:, ::-1]), np.ascontiguousarray(ecell[:, ::-1]), h and (h[0], CELL - 1 - h[1]))
    missing = [(r, c) for r in range(ROWS) for c in range(COLS) if (r, c) not in done]
    if missing:
        sys.exit(f'{look}: no drawing for cells {missing}')
    moved = []
    for (r, c), (cell, ecell, was) in done.items():
        now = head(game[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL])
        if was and now:
            dy, dx = int(now[0] - was[0]), int(round(now[1] - was[1]))
            if abs(dy) >= 2 or abs(dx) >= 2:  # (a 1px difference is the two measures' soft edges, not a move)
                cell, ecell = shifted(cell, dy, dx), shifted(ecell, dy, dx); moved.append(f'{r * COLS + c + 1}:{dx:+d},{dy:+d}')
        # (the erase only clears the hero: where the game's frame was redrawn since, what lay under the old hair can be empty now)
        ecell = ecell * (game[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL, None] > 0)
        over[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = cell
        erase[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = ecell
    ld = os.path.join(ROOT, 'assets', 'characters', 'looks', look)
    Image.fromarray(over).save(os.path.join(ld, 'overlay.png'), optimize=True)
    Image.fromarray(erase).save(os.path.join(ld, 'erase.png'), optimize=True)
    mp = os.path.join(ld, 'look.json'); meta = json.load(open(mp))
    meta['drawn'] = True; meta['v'] = meta.get('v', 1) + 1
    json.dump(meta, open(mp, 'w'), indent=1); open(mp, 'a').write('\n')
    # Round 779: built on (and moved to follow) today's hero frames, so stamped as fitted to today's sheet; rebuilds the registry
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'hero_look_add.py'), '--stamp', look], check=True)
    if meta.get('slot') == 'helmet':  # Round 770: hair outside the helmet hidden again (this rewrote erase.png)
        subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'helm_hair_erase.py')], check=True)
    print(f'{look}: overlay and erase written, v{meta["v"]}' + (f'; moved to follow the head (frame:dx,dy) {" ".join(moved)}' if moved else ''))
    return over, erase


def review(over, erase, path):
    hero = np.asarray(Image.open(os.path.join(ROOT, 'assets', 'characters', 'protagonist-walk9.png')).convert('RGBA')).copy()
    hero[erase[..., 3] > 0] = 0
    base = Image.fromarray(hero); base.alpha_composite(Image.fromarray(over))
    bg = Image.new('RGBA', base.size, (70, 70, 90, 255)); bg.alpha_composite(base)
    bg.convert('RGB').save(path)


if __name__ == '__main__':
    look = sys.argv[1]
    o, e = build(look)
    if '--review' in sys.argv:
        review(o, e, sys.argv[sys.argv.index('--review') + 1])

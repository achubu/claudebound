#!/usr/bin/env python3
"""Anchor-point gear (prototype, Round 595).

Rigid gear (helms, chest plates) is one still picture per direction. The game would place that still on every walk frame
at the body part's anchor, instead of anyone drawing the item on every frame.

  python3 tools/gear_anchors.py anchors            measure the anchors: writes assets/characters/wearable/anchors.json
  python3 tools/gear_anchors.py preview OUT_DIR    places the Neon Helm and the cyber chest plate on every frame and
                                                   writes sheet.png, strips and walk GIFs for review

Anchors are measured, not guessed: for each direction the idle frame's head (the helmet template) and torso (the middle
of the shirt template) are matched against every walk frame, and the best whole-pixel shift is that part's anchor.
The prototype's stills are the idle frame of each existing look (already drawn at the hero's size).
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
HERO = ROOT / 'assets/characters/protagonist-walk9.png'
OUT = ROOT / 'assets/characters/wearable/anchors.json'
CELL, ROWS, COLS, VIEWS = 256, 4, 9, ('down', 'left', 'right', 'up')
SEARCH = 24
TORSO_REACH = 5
FRONT_DIFF = 70
CLEAN_SIGMA = 2.0   # how much an outline is smoothed (px)
ARM_SIGMA = 1.5
MIN_PIECE = 40      # pieces smaller than this (px) are specks


def rgba(p):
    return np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)


def cell(a, r, c):
    return a[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL]


def part_masks(r):
    """The head and torso regions in the idle frame of row r."""
    helm = cell(rgba(ROOT / 'gear/templates/helmet-mask.png'), r, 0)[:, :, 0] > 128
    shirt = cell(rgba(ROOT / 'gear/templates/shirt-mask.png'), r, 0)[:, :, 0] > 128
    y, x = np.where(shirt)
    # torso core: the middle half of the shirt's width, top 70% of its height (arms swing outside it)
    x0, x1 = np.quantile(x, [.3, .7]); y1 = y.min() + (y.max() - y.min()) * .7
    yy, xx = np.indices(shirt.shape)
    torso = shirt & (xx >= x0) & (xx <= x1) & (yy <= y1)
    return {'head': helm, 'torso': torso}


def best_shift(ref, frame, mask, near=(0, 0), reach=SEARCH):
    """Whole-pixel (dx, dy) that best puts the idle pixels under mask onto this frame."""
    ys, xs = np.where(mask); src = ref[ys, xs]; best = (1e18, 0, 0)
    for dy in range(near[1] - reach, near[1] + reach + 1):
        for dx in range(near[0] - reach, near[0] + reach + 1):
            ty, tx = ys + dy, xs + dx
            ok = (ty >= 0) & (ty < CELL) & (tx >= 0) & (tx < CELL)
            if ok.mean() < .9: continue
            d = np.abs(frame[ty[ok], tx[ok]] - src[ok]).mean()
            if d < best[0]: best = (d, dx, dy)
    return best[1], best[2]


def measure():
    hero = rgba(HERO); out = {}
    for r, view in enumerate(VIEWS):
        ref = cell(hero, r, 0); masks = part_masks(r); out[view] = {}
        out[view]['head'] = [list(best_shift(ref, cell(hero, r, c), masks['head'])) for c in range(COLS)]
        # the torso moves with the head (the neck is short): searched only near the head's shift, so a swinging arm
        # over the chest can't pull it away
        out[view]['torso'] = [list(best_shift(ref, cell(hero, r, c), masks['torso'], out[view]['head'][c], TORSO_REACH)) for c in range(COLS)]
    return out


def place(still, dx, dy):
    """A 256px still moved by whole pixels."""
    o = np.zeros_like(still)
    ys, xs = slice(max(0, dy), CELL + min(0, dy)), slice(max(0, dx), CELL + min(0, dx))
    yt, xt = slice(max(0, -dy), CELL + min(0, -dy)), slice(max(0, -dx), CELL + min(0, -dx))
    o[ys, xs] = still[yt, xt]
    return o


def over(dst, src):
    a = src[:, :, 3:4] / 255.0
    out = dst.copy(); out[:, :, :3] = src[:, :, :3] * a + dst[:, :, :3] * (1 - a)
    out[:, :, 3:4] = np.maximum(dst[:, :, 3:4], src[:, :, 3:4]); return out


def still_from_look(look, r, shifts):
    """A full still from an existing look: every frame moved back by its anchor, the idle frame first, gaps filled from
    the frames where the arm hides less of it."""
    frames = [place(cell(look, r, c), -shifts[c][0], -shifts[c][1]) for c in range(COLS)]
    order = [0] + sorted(range(1, COLS), key=lambda c: -frames[c][:, :, 3].sum())
    still = np.zeros_like(frames[0])
    for c in order:
        gap = (still[:, :, 3] < 8) & (frames[c][:, :, 3] >= 8); still[gap] = frames[c][gap]
    return still


def clean_alpha(mask, sigma=CLEAN_SIGMA):
    """A clean cut: holes filled, specks dropped, the outline smoothed into straight runs and soft curves, a 1px
    anti-aliased edge. Never a pixel-by-pixel cut."""
    from scipy.ndimage import binary_fill_holes, gaussian_filter, label
    m = binary_fill_holes(mask)
    lab, n = label(m)
    if n > 1:  # (only the pieces that matter: specks go)
        sizes = np.bincount(lab.ravel())[1:]; m = np.isin(lab, 1 + np.where(sizes >= max(MIN_PIECE, sizes.max() * .15))[0])
    f = gaussian_filter(m.astype(np.float32), sigma)
    return binary_fill_holes(f > .5), np.clip((f - .5) * 4 + .5, 0, 1)


def solid_still(still):
    """A still as one clean opaque piece: its outline cleaned, the colour inside filled from the nearest drawn pixel (no
    see-through spots), the edge anti-aliased once, and a crisp dark outline."""
    from scipy.ndimage import distance_transform_edt, binary_erosion
    drawn = still[:, :, 3] > 128
    inside, soft = clean_alpha(drawn)
    _, (iy, ix) = distance_transform_edt(~drawn, return_indices=True)
    out = still[iy, ix].copy()
    rim = inside & ~binary_erosion(inside)
    out[rim, :3] = out[rim, :3] * .35  # (the outline)
    out[:, :, 3] = soft * 255
    return out


def front_mask(hero, r, c, shift):
    """The hero's arm in front of a chest piece in this frame, as one clean shape: where the frame differs from the idle
    torso moved by its anchor, only the big pieces (a forearm and hand), holes filled, the outline smoothed."""
    f, ref = cell(hero, r, c), place(cell(hero, r, 0), *shift)
    diff = np.abs(f[:, :, :3] - ref[:, :, :3]).max(2)
    m, soft = clean_alpha((diff > FRONT_DIFF) & (f[:, :, 3] > 128), ARM_SIGMA)
    return soft * (f[:, :, 3] / 255.0)


# The hero's head in each idle frame, read by eye over a ruler (cell pixels): eye line, and the hair's left and right.
# A helm is fitted once per direction from these: as wide as the hair (HELM_WIDEN), its eye slit on the eye line.
# (x0/x1: the head's outline above the eyes, measured from its pixels)
HEAD = {'down': {'eye': 52, 'x0': 101, 'x1': 153}, 'left': {'eye': 43, 'x0': 95, 'x1': 151},
        'right': {'eye': 47, 'x0': 108, 'x1': 155}, 'up': {'eye': 52, 'x0': 104, 'x1': 154}}
HELM_WIDEN = 1.1


def helm_stills(atlas_path):
    """A helm's four stills (a 2x2 atlas: down, left, right, up), each scaled by one factor and placed on the idle frame.
    The eye slit is the glowing band (cyan); a view without one (the back) puts it where the front view has it."""
    a = Image.open(atlas_path).convert('RGBA'); W, H = a.size; out = {}; front_frac = None
    for i, view in enumerate(VIEWS):
        q = a.crop(((i % 2) * W // 2, (i // 2) * H // 2, (i % 2 + 1) * W // 2, (i // 2 + 1) * H // 2))
        q = q.crop(q.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()); n = np.asarray(q).astype(int)  # (faint halo ignored)
        glow = (n[:, :, 3] > 40) & (n[:, :, 2] > 200) & (n[:, :, 1] > 180) & (n[:, :, 0] < 120)
        frac = np.median(np.where(glow)[0]) / q.height if view != 'up' and glow.sum() > 100 else front_frac
        if view == 'down': front_frac = frac
        h = HEAD[view]; f = (h['x1'] - h['x0']) * HELM_WIDEN / q.width
        sw, sh = max(1, round(q.width * f)), max(1, round(q.height * f))
        q = q.resize((sw, sh), Image.LANCZOS)
        # (front and back: centred on the head; side views: the helm's back on the back of the head, its visor reaching
        # forward past the face as a helm's does, never set by the middle)
        x = {'left': h['x1'] + 1 - sw, 'right': h['x0'] - 1}.get(view, round((h['x0'] + h['x1']) / 2 - sw / 2))
        y = round(h['eye'] - frac * sh)
        c = Image.new('RGBA', (CELL, CELL)); c.alpha_composite(q, (x, y)); out[view] = np.asarray(c).astype(np.float32)
    return out


def preview(outdir):
    from scipy.ndimage import binary_dilation
    outdir = Path(outdir); outdir.mkdir(parents=True, exist_ok=True)
    anchors = json.loads(OUT.read_text()) if OUT.exists() else measure()
    hero = rgba(HERO)
    chest = rgba(ROOT / 'tools/art-refresh/wearable/cyber-chest/overlay.png')
    helms = helm_stills(ROOT / 'tools/art-refresh/wearable/neon-visor/source-atlas.png')
    sheet = hero.copy()
    for r, view in enumerate(VIEWS):
        plate = solid_still(still_from_look(chest, r, anchors[view]['torso']))
        hat = helms[view]
        Image.fromarray(plate.astype(np.uint8)).save(outdir / f'still-chest-{view}.png')
        for c in range(COLS):
            f = cell(hero, r, c).copy()
            front = front_mask(hero, r, c, anchors[view]['torso'][c])
            f2 = over(f, place(plate, *anchors[view]['torso'][c]))
            k = front[:, :, None]; f2[:, :, :3] = f[:, :, :3] * k + f2[:, :, :3] * (1 - k)  # (the arm, drawn back over)
            f2 = over(f2, place(hat, *anchors[view]['head'][c]))
            sheet[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = f2
    img = Image.fromarray(sheet.clip(0, 255).astype(np.uint8)); img.save(outdir / 'sheet.png')
    for r, view in enumerate(VIEWS):
        frames = [img.crop((c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL)) for c in range(COLS)]
        def bg(f, s):
            b = Image.new('RGBA', f.size, (52, 56, 70, 255)); b.alpha_composite(f); return b.resize((s, s), Image.LANCZOS)
        strip = Image.new('RGBA', (COLS * 128, 128)); [strip.paste(bg(f, 128), (i * 128, 0)) for i, f in enumerate(frames)]
        strip.save(outdir / f'{view}-strip.png')
        walk = [bg(f, 168).convert('P', palette=Image.ADAPTIVE) for f in frames[1:]]
        walk[0].save(outdir / f'{view}-walk.gif', save_all=True, append_images=walk[1:], duration=85, loop=0)


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'anchors'
    if cmd == 'anchors':
        a = measure(); OUT.write_text(json.dumps(a, indent=1)); print('wrote', OUT.relative_to(ROOT))
        for v in VIEWS: print(v, 'head', a[v]['head'], '\n     torso', a[v]['torso'])
    elif cmd == 'preview':
        preview(sys.argv[2])
    else:
        sys.exit(__doc__)

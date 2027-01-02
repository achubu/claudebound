#!/usr/bin/env python3
"""Build a worn look from ChatGPT's gear sheets drawn on the walk frames (Round 779; the cyber boots first).

    python3 tools/build_sheet_look.py cyber-boots [--review out.png]

Round 786: ChatGPT uploads the picture he generated exactly as it is, as gen-<n>.png (any size, shaded background); each frame
is lined up with its input frame by tools/sheet_register.py (one scale and a shift, fitted on the head and shirt) and the piece is
what he drew within the look's band (sheets.json "_band": [top, bottom] rows of a 512px frame). An out-<n>.png on the input grid is
still read (the boots and the pants' front came that way), but is no longer asked for: fitting a generated picture onto the grid
made him paste it over the input, which let the old clothes show through (Round 785).

ChatGPT draws the piece on the hero's own frames, 384x512 cells (tools/hero-sheets/walk753 cells: the frame the game builds each cell
from, without its 64px side margins), laid out in tools/gear-sheets/<look>/in-<n>.png -> out-<n>.png. Which game cell each frame is
lives in tools/gear-sheets/<look>/sheets.json: {"out-1": [[row, col], ...], ...} in reading order; a later sheet replaces an
earlier one's frame. Only rows 0 (front), 1 (left) and 3 (back) are drawn; row 2 (right) is the left row mirrored, as the hero's is.

The rule that keeps a look on today's hero (owner, Round 779: old boots cut for an earlier hero were drawn on the new one): every
input frame must be exactly the frame the game's cell is built from today. If the hero has been redrawn since, the build stops and
names the frames: send them to ChatGPT again instead of building a look that no longer fits. The look is stamped with the hero sheet
it was built for (tools/hero_look_add.py: a look built for another sheet is left out of the game).

The piece is what ChatGPT changed: every part that differs from the input and isn't magenta (two boots are two parts), keyed off
magenta and halved into the 256px cell exactly as the hero is (tools/build_new_base_hero.py). Pixels he turned to magenta (an old
shoe the boot no longer covers) go into erase.png, cleared from the hero before the overlay. Rows he hasn't drawn yet stay empty
and are listed in look.json "rows" (the rows the look has), so nothing half-fitted is drawn.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from build_new_base_hero import key, halve  # noqa: E402
from build_walk_redo import source_frame, redrawn, CW, CH, X0  # noqa: E402
from sheet_register import register, split  # noqa: E402

CELL, COLS, ROWS = 256, 9, 4
MIN_PART = 40  # changed parts smaller than this (512px pixels) are stray paint, not the piece


def mag(a):
    return (a[..., 0] > 200) & (a[..., 1] < 80) & (a[..., 2] > 200)


def game_frame(r, c, cache={}):
    """the 384x512 frame the game's cell (r, c) is built from today"""
    if 'redrawn' not in cache:
        cache['redrawn'] = redrawn()
    f = cache['redrawn'].get((r, c)) or source_frame(r, c)
    return np.asarray(f.convert('RGB').crop((X0, 0, X0 + CW, CH))).astype(int)


def cells(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int)
    if a.shape[0] % CH or a.shape[1] % CW:
        sys.exit(f'{path}: {a.shape[1]}x{a.shape[0]} is not a grid of {CW}x{CH} frames')
    return [a[r * CH:(r + 1) * CH, c * CW:(c + 1) * CW] for r in range(a.shape[0] // CH) for c in range(a.shape[1] // CW)]


def piece(out, base):
    ch = (np.abs(out - base).sum(2) > 30) & ~mag(out)
    lab, n = ndimage.label(ndimage.binary_closing(ch, iterations=2))
    if not n:
        return np.zeros(ch.shape, bool)
    sz = np.bincount(lab.ravel()); sz[0] = 0
    keep = np.isin(lab, np.where(sz >= MIN_PART)[0])
    return ndimage.binary_fill_holes(keep) & ~mag(out)


REG_MAX = 12  # mean colour error outside the piece's band (Round 787; the head and shirt for the pants) above which a generated frame is not the game's pose


def near_diff(out, base, r):
    """each pixel's colour distance to the closest-coloured pixel of the game's frame within r px (Round 787)"""
    best = np.full(out.shape[:2], 10 ** 6)
    pb = np.pad(base, ((r, r), (r, r), (0, 0)), mode='edge')
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            sb = pb[r + dy:r + dy + out.shape[0], r + dx:r + dx + out.shape[1]]
            best = np.minimum(best, np.abs(out - sb).sum(2))
    return best


def piece_lined(out, base, band, near=0, part_warm=0.6, solid=0, no_warm=False):
    """the piece in a generated frame lined up with the game's: within the band, every part of his drawing that clearly differs
    from the game's frame (resampling softens every pixel a little, so the threshold is higher than for a frame drawn in place),
    holes filled: the far leg is taken whole, so nothing of the old clothes can show through. near > 0 (sheets.json "_near",
    Round 787): a warm pixel (skin, khaki, the brown belt) whose colour the game's frame has within that many px is his
    redrawing of the hero, not the piece, and so is a loose part more than part_warm (sheets.json "_partWarm", default 0.6) warm (a chest piece's frames carry the belt, the trousers' top and arm edges a pixel or two
    off, which would cover other gear); the piece's own greys and blues are never judged this way"""
    ch = (np.abs(out - base).sum(2) > 80) & ~mag(out)
    if near:  # (only warm colours, skin, khaki and the brown belt: the piece's own greys and navy stay whole)
        warm = (out[..., 0] - out[..., 2]) > 30
        ch &= ~(warm & (near_diff(out, base, near) <= 80))
    ch[:band[0]] = False; ch[band[1]:] = False
    lab, n = ndimage.label(ndimage.binary_closing(ch, iterations=3))
    if not n:
        return np.zeros(ch.shape, bool)
    sz = ndimage.sum(ch, lab, range(1, n + 1))
    keep = np.isin(lab, 1 + np.where(sz >= 200)[0])
    keep = ndimage.binary_fill_holes(keep) & ~mag(out)
    keep[:band[0]] = False; keep[band[1]:] = False
    if near:  # (a loose part that is mostly skin or khaki is his redrawn hero, not the piece)
        warm = (out[..., 0] - out[..., 2]) > 30
        lab, n = ndimage.label(keep)
        for i in range(1, n + 1):
            part = lab == i
            if warm[part].mean() > part_warm:
                keep[part] = False
    if no_warm:  # Round 904 (sheets.json "_noWarm"): a piece with no skin or khaki of its own (a closed helmet) keeps none
        keep &= ~((out[..., 0] - out[..., 2]) > 30)
    if solid and keep.any():  # Round 904 (sheets.json "_solid"): only the piece's solid body; lines up to 2*solid px thick that
        # hang off it (a helmet's frames carry his shirt's neckline and shoulder outlines redrawn a pixel off) are dropped
        core = ndimage.binary_opening(keep, iterations=solid)
        lab, n = ndimage.label(core)
        if n:
            sz = ndimage.sum(core, lab, range(1, n + 1))
            big = lab == (1 + int(np.argmax(sz)))
            keep &= ndimage.binary_dilation(big, iterations=solid + 1)
    return keep


def sheet_outs(d, name, ins, n, band):
    """a sheet's frames as drawn: the generated picture lined up with its input frames (gen-<n>.png, Round 786), else the out
    sheet on the input grid; None if he hasn't drawn it yet. Returns (frames, lined_up)"""
    gen = os.path.join(d, name.replace('out-', 'gen-') + '.png')
    if os.path.exists(gen):
        ga = np.asarray(Image.open(gen).convert('RGB'))
        outs = []
        for gcell, b in zip(split(ga, n) if n > 1 else [ga], ins):
            o, err, sc, dy, dx = register(gcell, b, band=band)
            if err > REG_MAX:
                sys.exit(f'{os.path.basename(d)}/{os.path.basename(gen)}: frame {len(outs) + 1} does not line up with the game frame '
                         f'(error {err:.1f} over the head and shirt): is it the same pose?')
            outs.append(o)
        return outs, True
    if os.path.exists(os.path.join(d, name + '.png')):
        return cells(os.path.join(d, name + '.png')), False
    return None, False


def build(look):
    d = os.path.join(ROOT, 'tools', 'gear-sheets', look)
    plan = json.load(open(os.path.join(d, 'sheets.json')))
    # Round 784: "_on": <look> means the input frames are the hero already wearing that look, as ChatGPT drew it (its own
    # out sheets, cells rearranged, never edited); the piece is what changed on top of it, and the game draws this look
    # after that one when both are worn (look.json "with")
    on = plan.pop('_on', None)
    near = plan.pop('_near', 0)
    solid = plan.pop('_solid', 0)
    no_warm = plan.pop('_noWarm', False)
    part_warm = plan.pop('_partWarm', 0.6)  # Round 879: the share of warm pixels above which a loose part is his redrawn hero (the gloves: 0.3)
    erase_near = plan.pop('_eraseNear', 0)  # (Round 917: what he cleared counts only this close to the piece (512px); a helmet's
    # sheet repaints the hero's shoulder outline, which erased strips of him the helmet doesn't cover)
    band = plan.pop('_band', None)  # (Round 786: rows of a 512px frame where the piece is; a lined-up frame's piece is taken only there)
    rband = band  # (no band: a lined-up frame is fitted on the head and shirt)
    band = band or [0, 512]
    ref = {}
    if on:
        od = os.path.join(ROOT, 'tools', 'gear-sheets', on); omap = json.load(open(os.path.join(od, 'sheets.json')))
        oband = omap.get('_band')
        for oname, owhere in omap.items():
            if oname.startswith('_'): continue
            obase = cells(os.path.join(od, oname.replace('out-', 'in-') + '.png'))
            oouts, _ = sheet_outs(od, oname, obase, len(owhere), oband)
            if oouts is None: continue
            for (r, c), cell, base in zip(owhere, oouts, obase):
                if np.abs(game_frame(r, c) - base).mean() <= 0.5: ref[(r, c)] = cell.astype(int)
    done, stale = {}, []
    # Round 864: a later sheet replaces an earlier one's frame (a single frame redrawn, out-left-4 for walk column 4), so the
    # earlier sheet's frame for that cell is neither checked against today's hero nor used
    names = [k for k in plan if not k.startswith('_')]
    later = {n: {tuple(x) for m in names[i + 1:] for x in plan[m]} for i, n in enumerate(names)}
    for name, where in plan.items():
        ins = cells(os.path.join(d, name.replace('out-', 'in-') + '.png'))
        outs, regd = sheet_outs(d, name, ins, len(where), rband)
        if outs is None:
            continue  # (Round 784: a sheet ChatGPT hasn't drawn yet; its rows wait)
        if len(outs) != len(ins) or len(where) > len(outs):
            sys.exit(f'{look}/{name}: {len(outs)} frames drawn, {len(ins)} given, {len(where)} listed')
        for (r, c), o, b in zip(where, outs, ins):
            if (r, c) in later[name]:
                continue
            want = ref.get((r, c)) if on else game_frame(r, c)
            if want is None or np.abs(want - b).mean() > 0.5:
                stale.append(f'{name}: row {r} column {c}')
                continue
            m = piece_lined(o, b, band, near, part_warm, solid, no_warm) if regd else piece(o, b)
            frame = np.full((512, 512, 3), (255, 0, 255), np.uint8); frame[:, X0:X0 + CW] = o
            rgba = np.asarray(key(Image.fromarray(frame))).copy()
            pm = np.zeros((512, 512), bool); pm[:, X0:X0 + CW] = ndimage.binary_dilation(m)
            rgba[..., 3] = rgba[..., 3] * pm
            gone = np.zeros((512, 512), bool); gone[:, X0:X0 + CW] = mag(o) & ~mag(b)
            if regd:  # (a lined-up frame: only what he cleared within the piece's band, never a pixel's misfit elsewhere)
                gone[:band[0]] = False
                if near:  # (nothing below the band either, and no sliver of the hero's outline where his drawing is a pixel off)
                    gone[band[1]:] = False
                    gone = ndimage.binary_opening(gone, iterations=near)
            if erase_near:
                gone &= ndimage.binary_dilation(pm, iterations=erase_near)
            e = np.zeros((512, 512, 4), np.uint8); e[gone] = (0, 0, 0, 255)
            ecell = np.asarray(Image.fromarray(e).resize((CELL, CELL), Image.BOX))
            ecell = np.where(ecell[..., 3:] >= 64, np.array([0, 0, 0, 255], np.uint8), 0).astype(np.uint8)
            done[(r, c)] = (np.asarray(halve(rgba)), ecell)
    if stale:
        sys.exit(f'{look}: these frames were drawn on a hero the game no longer draws; send them to ChatGPT again:\n  '
                 + '\n  '.join(stale))
    for c in range(COLS):
        if (1, c) in done:
            done[(2, c)] = tuple(np.ascontiguousarray(x[:, ::-1]) for x in done[(1, c)])
    rows = sorted({r for r in range(ROWS) if all((r, c) in done for c in range(COLS))})
    part = sorted({r for (r, c) in done} - set(rows))
    if part:  # (Round 787: left out, not refused, so a frame sent back holds only its own row)
        print(f'{look}: rows {part} are only partly drawn and are left out; a row goes in when all nine of its frames are drawn')
        done = {k: v for k, v in done.items() if k[0] in rows}
    over = np.zeros((ROWS * CELL, COLS * CELL, 4), np.uint8); erase = over.copy()
    for (r, c), (cell, ecell) in done.items():
        over[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = cell
        erase[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = ecell
    ld = os.path.join(ROOT, 'assets', 'characters', 'looks', look)
    Image.fromarray(over).save(os.path.join(ld, 'overlay.png'), optimize=True)
    ep = os.path.join(ld, 'erase.png')
    if erase[..., 3].any():
        Image.fromarray(erase).save(ep, optimize=True)
    elif os.path.exists(ep):
        os.remove(ep)
    mp = os.path.join(ld, 'look.json'); meta = json.load(open(mp))
    meta['drawn'] = True; meta['v'] = meta.get('v', 1) + 1
    if on: meta['with'] = on
    if rows == list(range(ROWS)):
        meta.pop('rows', None)
    else:
        meta['rows'] = rows
    json.dump(meta, open(mp, 'w'), indent=1); open(mp, 'a').write('\n')
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'hero_look_add.py'), '--stamp', look], check=True)
    print(f'{look}: overlay written, v{meta["v"]}, rows {rows}')
    return over, erase


def review(over, erase, path):
    hero = np.asarray(Image.open(os.path.join(ROOT, 'assets', 'characters', 'protagonist-walk9.png')).convert('RGBA')).copy()
    hero[erase[..., 3] > 0] = 0
    base = Image.fromarray(hero); base.alpha_composite(Image.fromarray(over))
    bg = Image.new('RGBA', base.size, (70, 70, 90, 255)); bg.alpha_composite(base)
    bg.convert('RGB').save(path)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    o, e = build(sys.argv[1])
    if '--review' in sys.argv:
        review(o, e, sys.argv[sys.argv.index('--review') + 1])

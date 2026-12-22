#!/usr/bin/env python3
"""Round 651: cut the owner's gate sheet (tools/art-refresh/door-prompts.md, Round 650 prompt) into
assets/items/poi/<world>-gate-<front-sealed|front-open|side-sealed|side-open>.webp.

The sheet came back with six world rows of seven pieces each on magenta: the closed front gate; the open front gate as two
halves (left pillar with its door swung open, right pillar with its door); a side-view pillar (with its seal); the closed doors
seen edge-on (a thin bar); two plain side-view pillars. The pieces are found by the magenta between them.
- front-sealed: the closed gate as drawn.
- front-open: the two halves on a canvas the closed gate's width, their pillars where the closed gate's outer pillars stand.
- side-sealed: a door across a road that runs left and right, seen from above: one pillar standing on the road's upper kerb,
  one on its lower kerb SPAN below, the edge-on doors (copies of the bar) behind both, showing in the gap between them.
  Nothing is scaled.
- side-open: the same two pillars (the plain ones) with nothing between them.
Prints GATE_PICS / GATE_OPEN / GATE_SIDE for assets/boss-doors.js.
Usage: python3 tools/cut_gate_sheet.py sheet.jpg [out_dir]
Round 821: python3 tools/cut_gate_sheet.py sheet.jpg out_dir --row <world> cuts one world's gate from a one-row sheet of five
pieces (tools/art-refresh/solaris-future/texture-prompts.md, section 13): the closed front gate; the open front gate as two
halves; the side view closed, drawn whole (two pillars joined by the edge-on doors), used as drawn; the side view open (the same
two pillars alone), used as drawn. Prints that world's entries for the GATE_* tables.
Round 841: --row4 <world> takes a one-row sheet of four pieces (the Sky Isles' white and gold gate, tools/art-refresh/sky-v2/prompts.md,
prompt 8, its last four cells cut out first): the closed front gate; the open front gate drawn whole; a third piece (not used: it came
back seen from the front); the two pillars standing apart, each with a door leaf seen edge-on beside it. The side gates are built from
the last: the pillars stacked one above the other SPAN apart (side-open), and with the two leaves between them (side-sealed).
Round 843: OPEN_HALVES=1 for Elaris's sheet, whose open front gate is two pieces standing apart (the halves the side gates are built from)."""
import sys, os, json
import numpy as np
from PIL import Image

WORLDS = ['city', 'elaris', 'sky', 'wilds', 'vespera', 'chronospire']
# Round 652: their edge-on doors have end caps, which repeat when stacked (owner: city, desert and sky look right as they are)
ONE_LEAF = {'wilds', 'vespera', 'chronospire'}
# Round 654: the owner's one-picture edge-on doors for those three (tools/art-refresh/door-prompts.md, Round 653), keyed and trimmed
# into tools/art-refresh/gates/<world>-door-edge.png; they replace the sheet's capped bars.
GATES_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'art-refresh', 'gates')
DOORS = {w: np.asarray(Image.open(os.path.join(GATES_DIR, w + '-door-edge.png')).convert('RGBA')) for w in ONE_LEAF
         if os.path.exists(os.path.join(GATES_DIR, w + '-door-edge.png'))}
SPAN = 1.8  # the distance between the two side pillars' feet, in pillar heights (so the doors show between them)

def key(cell):
    """Unmix the magenta: a pixel of magenta hue (red close to blue) is art blended with the background; its alpha comes from how
    magenta it is and its colour is the art's own. Other hues (violet seals, cyan glows) stay opaque."""
    a = cell.astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g
    hue = np.abs(r - b) < 55
    alpha = np.where(hue, np.clip((225 - m) / 200, 0, 1), 1.0)
    al = np.maximum(alpha, 1e-3)[..., None]
    rgb = np.clip((a - (1 - al) * np.array([255.0, 0.0, 255.0])) / al, 0, 255)
    out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    out[alpha < .1] = 0
    return out

def segs(a, gap):
    out, s, last = [], None, None
    for i, v in enumerate(a):
        if v:
            if s is None: s = i
            last = i
        elif s is not None and i - last > gap: out.append((s, last)); s = None
    if s is not None: out.append((s, last))
    return out

def trim(rgba):
    ys, xs = np.nonzero(rgba[..., 3] > 200)
    return rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def paste(canvas, piece, x, y):
    im = Image.fromarray(canvas, 'RGBA'); im.alpha_composite(Image.fromarray(piece, 'RGBA'), (int(x), int(y))); return np.asarray(im).copy()

def pillars(rgba):
    """The (top, bottom) rows of each upright pillar in a side piece, from its solid rows."""
    return segs((rgba[..., 3] > 200).sum(1) > rgba.shape[1] * .5, 4)

def one_row(src, out_dir, w):
    im = np.asarray(Image.open(src).convert('RGB')); a = im.astype(int)
    solid = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) < 120
    cols = segs(solid.sum(0) > 2, 10)
    assert len(cols) == 5, cols
    p = []
    for x0, x1 in cols:
        ys = segs(solid[:, x0:x1 + 1].sum(1) > 2, 10); y0, y1 = ys[0][0], ys[-1][1]
        p.append(trim(key(im[max(0, y0 - 6):y1 + 7, max(0, x0 - 6):x1 + 7])))
    closed, left, right, sealed, plain = p
    W, H = closed.shape[1], max(closed.shape[0], left.shape[0], right.shape[0])
    out = {'front-sealed': paste(np.zeros((H, W, 4), np.uint8), closed, 0, H - closed.shape[0])}
    c = np.zeros((H, W, 4), np.uint8)
    c = paste(c, left, 0, H - left.shape[0]); c = paste(c, right, W - right.shape[1], H - right.shape[0])
    out['front-open'] = c
    # the side pieces as drawn, on one canvas: the open piece's pillars give the pillar height and the span between their feet
    pl = pillars(plain); assert len(pl) == 2, pl
    P = pl[0][1] - pl[0][0] + 1; span = pl[1][1] - pl[0][1]
    SW = max(sealed.shape[1], plain.shape[1]); SH = max(sealed.shape[0], plain.shape[0])
    cx = lambda q: (SW - q.shape[1]) // 2
    out['side-sealed'] = paste(np.zeros((SH, SW, 4), np.uint8), sealed, cx(sealed), SH - sealed.shape[0])
    out['side-open'] = paste(np.zeros((SH, SW, 4), np.uint8), plain, cx(plain), SH - plain.shape[0])  # feet on the canvas's foot
    res = {'pics': {}}
    for name, rgba in out.items():
        Image.fromarray(rgba, 'RGBA').save(os.path.join(out_dir, '%s-gate-%s.webp' % (w, name)), quality=92, method=6)
        res['pics'][name] = [rgba.shape[1], rgba.shape[0]]
    lp = np.nonzero((left[..., 3] > 200).sum(0) > left.shape[0] * .6)[0]
    pw = (lp[np.argmax(np.diff(np.r_[lp, 10**6]) > 1)] + 1) if len(lp) else 60
    res['open'] = round(1 - 2 * pw / W, 3)
    al = out['front-sealed'][..., 3] >= 128
    firsts = [int(np.argmax(al[:, x])) for x in range(int(pw), W - int(pw)) if al[:, x].sum() >= .4 * H]
    res['top'] = round(max(firsts) / H, 3) if firsts else 0
    res['side'] = [int(P), int(span)]
    print('sealed pillars', pillars(out['side-sealed']), 'open pillars', pillars(out['side-open']))
    print(w, json.dumps(res))

def row4(src, out_dir, w):
    im = np.asarray(Image.open(src).convert('RGB')); a = im.astype(int)
    solid = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) < 120
    cols = segs(solid.sum(0) > 2, 10)
    assert len(cols) == 5, cols  # (the open side piece's two pillars stand apart: four pieces, five runs)
    p = []
    for x0, x1 in cols:
        ys = segs(solid[:, x0:x1 + 1].sum(1) > 2, 10); y0, y1 = ys[0][0], ys[-1][1]
        p.append(trim(key(im[max(0, y0 - 6):y1 + 7, max(0, x0 - 6):x1 + 7])))
    closed, opened, _, halfL, halfR = p
    if os.environ.get('OPEN_HALVES'):  # Round 843 (Elaris): the open front gate's two pillars stand apart (two runs), each with its door
        # leaf swung open beside it: those are the halves the side gates are built from; the side cells after them are not used
        closed, halfL, halfR = p[0], p[1], p[2]; (x0, _), (_, x1) = cols[1], cols[2]
        ys = segs(solid[:, x0:x1 + 1].sum(1) > 2, 10); opened = trim(key(im[max(0, ys[0][0] - 6):ys[-1][1] + 7, max(0, x0 - 6):x1 + 7]))
    W, H = max(closed.shape[1], opened.shape[1]), max(closed.shape[0], opened.shape[0])
    cx = lambda q, w_: (w_ - q.shape[1]) // 2
    out = {'front-sealed': paste(np.zeros((H, W, 4), np.uint8), closed, cx(closed, W), H - closed.shape[0]),
           'front-open': paste(np.zeros((H, W, 4), np.uint8), opened, cx(opened, W), H - opened.shape[0])}
    def split(half, leaf_right):  # the pillar is symmetric about its spire: each row's width is its clear side's mirrored; the leaf is what lies past it
        al = half[..., 3] > 100; top = np.nonzero(al.any(1))[0][0]; c = np.nonzero(al[top:top + 6].any(0))[0].mean()
        pil = half.copy(); leaf = half.copy()
        for y in range(half.shape[0]):
            xs = np.nonzero(al[y])[0]
            if not len(xs): continue
            d = (c - xs.min()) if leaf_right else (xs.max() - c); lo, hi = int(np.floor(c - d)) - 1, int(np.ceil(c + d)) + 2
            pil[y, :max(lo, 0)] = 0; pil[y, hi:] = 0; leaf[y, max(lo, 0):hi] = 0
        return trim(pil), trim(leaf)
    (pilL, leafL), (pilR, leafR) = split(halfL, True), split(halfR, False)
    P = max(pilL.shape[0], pilR.shape[0]); span = int(round(SPAN * P)); SW = max(pilL.shape[1], pilR.shape[1], leafL.shape[1], leafR.shape[1]); SH = span + P
    def side_piece(doors):
        c = np.zeros((SH, SW, 4), np.uint8); c_ = lambda q: (SW - q.shape[1]) // 2
        if doors:  # the two leaves edge-on end to end between the pillars, from just behind the upper pillar's foot to behind the lower one's
            gap = span - P + 24; k = max(1.0, gap / (leafL.shape[0] + leafR.shape[0]))  # (scaled by one factor if they fall short)
            lv = [np.asarray(Image.fromarray(q, 'RGBA').resize((max(1, round(q.shape[1] * k)), round(q.shape[0] * k)), Image.LANCZOS)) for q in (leafL, leafR)]
            t = P - 12; c = paste(c, lv[0], c_(lv[0]), t); c = paste(c, lv[1], c_(lv[1]), t + lv[0].shape[0] - 2)
        c = paste(c, pilL, c_(pilL), P - pilL.shape[0]); return paste(c, pilR, c_(pilR), SH - pilR.shape[0])
    out['side-sealed'] = side_piece(True); out['side-open'] = side_piece(False)
    res = {'pics': {}}
    for name, rgba in out.items():
        Image.fromarray(rgba, 'RGBA').save(os.path.join(out_dir, '%s-gate-%s.webp' % (w, name)), quality=92, method=6)
        res['pics'][name] = [rgba.shape[1], rgba.shape[0]]
    al = out['front-open'][..., 3] > 200; lp = np.nonzero(al.sum(0) > H * .8)[0]
    pw = (lp[np.argmax(np.diff(np.r_[lp, 10**6]) > 1)] + 1) if len(lp) else 60
    res['open'] = round(1 - 2 * pw / W, 3)
    al = out['front-sealed'][..., 3] >= 128
    firsts = [int(np.argmax(al[:, x])) for x in range(int(pw), W - int(pw)) if al[:, x].sum() >= .4 * H]
    res['top'] = round(max(firsts) / H, 3) if firsts else 0
    res['side'] = [int(P), int(span)]
    print(w, json.dumps(res))

def main():
    if '--row4' in sys.argv:
        i = sys.argv.index('--row4'); w = sys.argv[i + 1]; rest = sys.argv[1:i] + sys.argv[i + 2:]
        return row4(rest[0], rest[1] if len(rest) > 1 else 'assets/items/poi', w)
    if '--row' in sys.argv:
        i = sys.argv.index('--row'); w = sys.argv[i + 1]; rest = sys.argv[1:i] + sys.argv[i + 2:]
        return one_row(rest[0], rest[1] if len(rest) > 1 else 'assets/items/poi', w)
    src, out_dir = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else 'assets/items/poi')
    im = np.asarray(Image.open(src).convert('RGB')); a = im.astype(int)
    solid = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) < 120
    rows = segs(solid.sum(1) > 3, 8)
    assert len(rows) == 6, rows
    pics, opens, side, tops = {}, {}, {}, {}
    for w, (y0, y1) in zip(WORLDS, rows):
        cols = segs(solid[y0:y1 + 1].sum(0) > 2, 10)
        assert len(cols) == 7, (w, cols)
        p = [trim(key(im[max(0, y0 - 6):y1 + 7, max(0, x0 - 6):x1 + 7])) for x0, x1 in cols]
        closed, left, right, pillar, bar, plain = p[0], p[1], p[2], p[3], p[4], p[5]
        W, H = closed.shape[1], max(closed.shape[0], left.shape[0], right.shape[0])
        out = {'front-sealed': paste(np.zeros((H, W, 4), np.uint8), closed, 0, H - closed.shape[0])}  # both front pictures one size, feet level
        c = np.zeros((H, W, 4), np.uint8)
        c = paste(c, left, 0, H - left.shape[0]); c = paste(c, right, W - right.shape[1], H - right.shape[0])
        out['front-open'] = c
        P = pillar.shape[0]; span = int(round(SPAN * P)); SW = max(pillar.shape[1], plain.shape[1], bar.shape[1]); SH = span + P
        def side_piece(pl, doors):
            c = np.zeros((SH, SW, 4), np.uint8); cx = lambda q: (SW - q.shape[1]) // 2
            if doors and w in ONE_LEAF:  # one copy, scaled by one factor so both its end caps hide behind the pillars
                door = DOORS.get(w, bar)
                k = 1.3 * P / door.shape[0]
                b1 = np.asarray(Image.fromarray(door, 'RGBA').resize((max(1, round(door.shape[1] * k)), round(door.shape[0] * k)), Image.LANCZOS))
                c = paste(c, b1, cx(b1), P - round(.2 * P))
            elif doors:  # the doors edge-on behind both pillars, one leaf from the upper pillar's foot, the next below it
                for top in (P - bar.shape[0] // 4, P - bar.shape[0] // 4 + bar.shape[0] // 2):
                    c = paste(c, bar, cx(bar), top)
            c = paste(c, pl, cx(pl), P - pl.shape[0])  # the upper pillar, its foot on the upper kerb (y = P)
            return paste(c, pl, cx(pl), SH - pl.shape[0])  # the lower pillar, its foot on the lower kerb
        out['side-sealed'] = side_piece(pillar, True); out['side-open'] = side_piece(plain, False)
        pics[w] = {}
        for name, rgba in out.items():
            Image.fromarray(rgba, 'RGBA').save(os.path.join(out_dir, '%s-gate-%s.webp' % (w, name)), quality=92, method=6)
            pics[w][name] = [rgba.shape[1], rgba.shape[0]]
        # the road passes between the closed gate's outer pillars: the left half's pillar is the outer pillar's width
        lp = np.nonzero((left[..., 3] > 200).sum(0) > left.shape[0] * .6)[0]
        pw = (lp[np.argmax(np.diff(np.r_[lp, 10**6]) > 1)] + 1) if len(lp) else 60
        opens[w] = round(1 - 2 * pw / W, 3); side[w] = [P, span]
        # Round 662: how far down the closed gate's top the road would show between its outer pillars (columns solid for 40%+ of
        # the height; slits and glass aside); a north gate is raised that far past the room's edge
        a = out['front-sealed'][..., 3] >= 128; Hh = a.shape[0]
        firsts = [int(np.argmax(a[:, x])) for x in range(int(pw), W - int(pw)) if a[:, x].sum() >= .4 * Hh]
        tops[w] = round(max(firsts) / Hh, 3) if firsts else 0
    print('const GATE_PICS = ' + json.dumps(pics, separators=(',', ':')) + ';')
    print('const GATE_OPEN = ' + json.dumps(opens, separators=(',', ':')) + ';')
    print('const GATE_TOP = ' + json.dumps(tops, separators=(',', ':')) + ';')
    print('const GATE_SIDE = ' + json.dumps(side, separators=(',', ':')) + '; // [pillar height, span between the pillars\' feet]')

if __name__ == '__main__':
    main()

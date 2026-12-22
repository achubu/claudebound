#!/usr/bin/env python3
"""Round 841: cut the Sky Isles' bridge rails (owner's sheet for prompt 7, src/v2/rails.jpg) into rail pieces.

Rows on flat magenta: 1 the north rail, 2 the south rail, 3 the west rail, 4 the east rail; in each row (or column order for
the side rails) five pieces: the start end (its pillar at the outer end), A plain with a slim post, B with a lamp, C with a
crystal bay, the far end. Every piece is lined up on its bar (the long rail itself), so the pieces of one rail join on one
straight line: a rail's pieces all have the same cross size, the bar at the same offset. The middle strip is A B A C joined
(each piece's end outline trimmed so the joins don't show a dark line). Writes props/bridge/<rail>-a, -mid, -b for n, s, w, e
and prints the bar offsets for GEN_THEMES.sky.railDims (piece px):
  n: the bar's bottom row from the top (laid on the road's north edge), s: the bar's top row (laid on its south edge),
  w: the bar's right edge (on the road's west edge), e: the bar's left edge (on its east edge), plus each rail's cross size.
Round 843: also Elaris's lake rails (python3 tools/cut_sky_rails.py assets/environment/wilds-gen/props/bridge assets/environment/wilds-gen/src/v2/rails.jpg).
Check by eye that every pillar and lamp stands upright before cutting (owner, Round 585)."""
import os, json, sys
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'assets', 'environment', 'sky-gen', 'src', 'v2', 'rails.jpg')  # (Round 843: Elaris's lake rails too: tools/cut_sky_rails.py <out> <sheet>)
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets', 'environment', 'sky-gen', 'props', 'bridge')
TRIM = 10  # px of each middle piece's end outline trimmed off where pieces join

a = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
alpha = np.clip((70 - (np.minimum(r, b) - g)) / 40, 0, 1)
cap = np.maximum(g, np.minimum(r, b) - 30) + 40
rgba = np.dstack([np.where(alpha < .99, np.minimum(r, cap), r), g, np.where(alpha < .99, np.minimum(b, cap), b), alpha * 255]).clip(0, 255).astype(np.uint8)
solid = alpha > .5

def bands(v, thr):
    out, s = [], None
    for i, x in enumerate(v > thr):
        if x and s is None: s = i
        if not x and s is not None: out.append((s, i)); s = None
    if s is not None: out.append((s, len(v)))
    return out

rows = [b_ for b_ in bands(solid.mean(1), .003) if b_[1] - b_[0] > 40]
assert len(rows) == 4, rows
dims = {}
for ri, (y0, y1) in enumerate(rows):
    horiz = ri < 2; name = 'nswe'[ri]
    segs = [s for s in bands(solid[y0:y1].mean(0), .003) if s[1] - s[0] > 20]
    assert len(segs) == 5, (name, segs)
    pieces = []
    for si, (x0, x1) in enumerate(segs):
        m = solid[y0:y1, x0:x1]; ys, xs = np.nonzero(m); py0, py1, px0, px1 = y0 + ys.min(), y0 + ys.max() + 1, x0 + xs.min(), x0 + xs.max() + 1
        P = rgba[py0:py1, px0:px1].copy(); S = solid[py0:py1, px0:px1]
        if not horiz: P = P.transpose(1, 0, 2); S = S.T  # work on the side rails turned on their side (along = x)
        if os.environ.get('TRIM_FEET'):  # Round 843 (Elaris): side rails drawn with a wider foot at their cut ends: walk in from each cut end
            # while the rail's cross size there differs from its usual one (the median along it)
            w = S.sum(0); ref = int(np.median(w))
            a0, a1 = 0, len(w)
            if si != 0:
                while a0 < len(w) // 3 and abs(int(w[a0]) - ref) > 3: a0 += 1
            if si != 4:
                while a1 > 2 * len(w) // 3 and abs(int(w[a1 - 1]) - ref) > 3: a1 -= 1
            P = P[:, a0 + 1:a1 - 1]; S = S[:, a0 + 1:a1 - 1]
            ys2 = np.nonzero(S.any(1))[0]; P = P[ys2.min():ys2.max() + 1]; S = S[ys2.min():ys2.max() + 1]
        # the bar: the rows solid in the piece's plain end columns (the far side from a pillar; both ends of a middle piece)
        cols = [S.shape[1] - 3] if si == 0 else [2] if si == 4 else [2, S.shape[1] - 3]
        bar = np.nonzero(np.all([S[:, c] for c in cols], axis=0))[0]
        pieces.append((P, int(bar.min()), int(bar.max()) + 1))
    th = [p[2] - p[1] for p in pieces]; assert max(th) - min(th) <= 6, (name, th)
    top = max(p[1] for p in pieces); bot = max(p[0].shape[0] - p[1] for p in pieces); H = top + bot
    def place(p):
        P, bt, _ = p; c = np.zeros((H, P.shape[1], 4), np.uint8); c[top - bt: top - bt + P.shape[0]] = P; return c
    A, B, C = [place(p) for p in pieces[1:4]]
    mid = np.concatenate([x[:, TRIM:-TRIM] for x in (A, B, A, C)], axis=1)
    ends = [place(pieces[0]), place(pieces[4])]
    out = {'a': ends[0], 'mid': mid, 'b': ends[1]}
    for k, v in out.items():
        if not horiz: v = v.transpose(1, 0, 2)
        Image.fromarray(v, 'RGBA').save(os.path.join(OUT, name + '-' + k + '.webp'), quality=92, method=6)
    barTh = int(np.median(th))
    # offsets in the piece's own px, across the road: n bar bottom from top; s bar top; w bar's far (east) edge; e bar's west edge
    dims[name] = {'size': H, 'bar': top + barTh if name in 'nw' else top, 'thick': barTh, 'mid': int(mid.shape[1])}
print(json.dumps(dims))

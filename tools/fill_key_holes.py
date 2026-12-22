# Round 817 (owner: "some of the buildings didn't get the background cut properly"): sheets drawn on green or magenta often
# had the background colour painted INSIDE a building too (window panes, the shade under an awning, gaps between tanks, a
# garden's hedge tops), and the cut keyed those out, so the road showed through the building. This fills every see-through
# hole shut inside a building, ruin or park picture: its colour spread in from the pixels round it, shaded (an inside, a
# window, a gap in shadow). Parks are filled unshaded (hedges, ground). Landmarks keep their holes (a gear's spokes, an
# hourglass, a billboard's frame are meant to be open).
#   python3 tools/fill_key_holes.py [--check] [files...]   (no files: every building/ruin/park picture of every generated world)
import sys, glob, numpy as np
from PIL import Image
from scipy import ndimage

MIN_HOLE = 6        # px; smaller specks are left as they are
SHADE = 0.62        # how dark a filled hole is next to what's round it (an inside seen through a gap)
KINDS = ('building', 'ruinpic', 'parkpic')


def pictures():
    return sorted(f for f in glob.glob('assets/environment/*-gen/props/*/*.webp')
                  if any(f.split('/')[-2].startswith(k) for k in KINDS))


def holes(a):
    t = a < 128
    lab, n = ndimage.label(t)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist())
    sizes = ndimage.sum(t, lab, range(1, n + 1))
    keep = [i for i, s in enumerate(sizes, 1) if i not in edge and s >= MIN_HOLE]
    return np.isin(lab, keep) if keep else np.zeros_like(t)


def save(path, rgb, a):
    # see-through pixels take the colour of the nearest solid one, so the WebP's colour blur can't bring the sheet's
    # green or magenta back into the edge
    idx = ndimage.distance_transform_edt(a < 128, return_distances=False, return_indices=True)
    rgb = np.where((a < 128)[..., None], rgb[idx[0], idx[1]], rgb)
    Image.fromarray(np.dstack([rgb, a]).clip(0, 255).astype(np.uint8), 'RGBA').save(path, quality=90)


def fill(path):
    im = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)
    rgb, a = im[..., :3], im[..., 3]
    spill = 0
    if '/wilds-gen/' in path:  # Elaris was cut from magenta sheets: its dark outlines next to a cut carry a purple cast
        near = ndimage.binary_dilation(a < 128, iterations=3) & (a >= 128)
        m = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]
        dark = rgb.mean(-1) < 110
        sp = near & dark & (m > 8)
        d = m[sp] + 6  # (Round 843: a margin, so the WebP's rounding can't lift a pixel back over --check's line)
        rgb[sp, 0] = np.maximum(0, rgb[sp, 0] - d); rgb[sp, 2] = np.maximum(0, rgb[sp, 2] - d); spill = int(sp.sum())
    h = holes(a)
    if not h.any():
        if spill > 60:
            save(path, rgb, a)
        return spill
    zone = ndimage.binary_dilation(h, iterations=2) & ~(a >= 250)   # the hole and its soft rim
    zone |= h
    known = (a >= 250) & ~zone
    # spread the colours round each hole into it (repeated averaging from the solid pixels)
    acc = np.where(known[..., None], rgb, 0); w = known.astype(np.float32)
    col = rgb.copy(); todo = zone.copy()
    k = np.ones((3, 3), np.float32)
    for _ in range(400):
        if not todo.any():
            break
        s = np.dstack([ndimage.convolve(acc[..., c], k, mode='constant') for c in range(3)])
        n = ndimage.convolve(w, k, mode='constant')
        new = todo & (n > 0)
        col[new] = s[new] / n[new][:, None]
        acc[new] = col[new]; w[new] = 1; todo &= ~new
    shade = 1.0 if '/parkpic-' in path else SHADE
    fillc = col * shade
    al = a / 255.0
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    keyish = (g - np.maximum(r, b) > 30) | (np.minimum(r, b) - g > 30)   # leftover green or magenta at a hole's rim
    al = np.where(zone & (keyish | (al < 0.5)), 0, al)
    out_rgb = np.where(zone[..., None], rgb * al[..., None] + fillc * (1 - al[..., None]), rgb)
    out_a = np.where(zone, 255, a)
    save(path, out_rgb, out_a)
    return int(h.sum())


if __name__ == '__main__':
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    files = args or pictures()
    if '--check' in sys.argv:
        def spilt(f):
            im = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32)
            if '/wilds-gen/' not in f:
                return 0
            near = ndimage.binary_dilation(im[..., 3] < 128, iterations=3) & (im[..., 3] >= 128)
            m = np.minimum(im[..., 0], im[..., 2]) - im[..., 1]
            return int((near & (im[..., :3].mean(-1) < 110) & (m > 8)).sum() > 60)
        bad = [(f, int(holes(np.asarray(Image.open(f).convert('RGBA'))[..., 3]).sum()) + spilt(f)) for f in files]
        bad = [b for b in bad if b[1]]
        for f, n in bad:
            print(n, f)
        sys.exit(1 if bad else 0)
    for f in files:
        n = fill(f)
        if n:
            print('filled', n, f)

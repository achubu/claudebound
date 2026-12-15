"""Place gear pictures on the walking hero: whole, turned, cut only where something is in front.

Round 703 (owner): "we just want to make the gear, turn it and cut as needed, we aren't going for precise edits
just overlays that can cover the entire arm or leg". This replaces tools/fit_gear_look.py, which stretched each
picture into a hand-traced outline of the hero's own body in every frame and smeared edge colours to fill it
(the jagged edges and stray textures).

Here a piece is a few clean pictures (one per view: front, side, back, and a lifted or pushing pose if wanted).
A placement file says, for each of the 36 frames, which picture goes where:

    {"art_scale": {"front": 0.5, ...},          # one size per view for the whole look: never stretched
     "anchor":    {"front": [40, 127], ...},     # the picture's point that sits on the frame's anchor (in picture pixels)
     "frames": [[{"view": "front", "x": 110, "y": 238, "deg": 0, "mirror": false, "z": 0}, ...], ...]}

x, y is the anchor in the frame's 256px cell, deg turns the picture (positive clockwise) about its anchor,
z orders the parts (higher is in front). "cut" (optional, per part) is a list of polygons in cell pixels where
something stands in front of that part; the picture is removed there with a soft one-pixel edge. The Aetherlink
gauntlet is always left uncovered.

    python3 tools/gear_place.py <placement.json> <art folder> <out folder> [--seed-from tools/gear-fits/boots]

--seed-from writes a first placement from an old fit profile (its part outlines give each part's spot, its
records the view and angle), so a slot starts close and is then corrected by hand in the JSON.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

CELL, COLS, ROWS = 256, 9, 4
ROOT = Path(__file__).resolve().parent.parent
HERO = ROOT / "unused assets/characters/protagonist-walk9-r709.png"  # Round 731: the gear is drawn and lifted on the simple hero (the game draws the original again)
GAUNTLET = ROOT / "assets/characters/looks/aetherlink/overlay.png"
ROW_NAMES = ("front", "left", "right", "back")


def load_art(folder):
    art = {}
    for p in sorted(Path(folder).glob("*.png")):
        im = Image.open(p).convert("RGBA")
        box = im.getchannel("A").getbbox()
        art[p.stem] = im.crop(box) if box else im
    return art


def place(piece, anchor, scale, deg, mirror, sx=1.0, sy=1.0, skew=0.0):
    """The picture scaled, mirrored, stretched, leaned and turned about its anchor. Returns (image, anchor in image).

    Round 705 (owner: "Can you distort or transform the boot and other gear to fit?"): sx and sy stretch the picture
    across and along itself, skew leans it (degrees; its top moves right for positive values, its anchor stays put).
    Each is one smooth transform of the whole clean picture, resampled once, so edges stay clean (the Round 703 jagged
    edges came from tracing outlines pixel by pixel, not from transforming)."""
    im, ax, ay = piece, anchor[0], anchor[1]
    if mirror:
        im, ax = ImageOps.mirror(im), im.width - 1 - ax
    if scale != 1 or sx != 1 or sy != 1:
        w, h = max(1, round(im.width * scale * sx)), max(1, round(im.height * scale * sy))
        ax, ay = ax * w / im.width, ay * h / im.height
        im = im.resize((w, h), Image.Resampling.LANCZOS)
    if skew:
        k = np.tan(np.deg2rad(skew))
        pad = int(np.ceil(abs(k) * im.height)) + 2
        canvas = Image.new("RGBA", (im.width + 2 * pad, im.height))
        canvas.paste(im, (pad, 0))
        # output (X, Y) reads input (X + k * (Y - ay), Y): rows above the anchor shift right when k > 0
        im = canvas.transform(canvas.size, Image.Transform.AFFINE, (1, k, -k * ay, 0, 1, 0),
                              resample=Image.Resampling.BICUBIC)
        ax += pad
    if deg:
        # Turn on a canvas big enough that nothing is clipped, then find where the anchor went.
        d = int(np.ceil(np.hypot(im.width, im.height))) + 4
        canvas = Image.new("RGBA", (d, d))
        ox, oy = (d - im.width) // 2, (d - im.height) // 2
        canvas.paste(im, (ox, oy))
        cx, cy = d / 2, d / 2
        im = canvas.rotate(-deg, resample=Image.Resampling.BICUBIC, center=(cx, cy))
        t = np.deg2rad(deg)
        px, py = ax + ox - cx, ay + oy - cy
        ax, ay = cx + px * np.cos(t) - py * np.sin(t), cy + px * np.sin(t) + py * np.cos(t)
    return im, ax, ay


WARP_BINS = 72


def warp_layer(layer, warp):
    """Round 706 (owner: "Are you able to distort instead of resize"): bend a placed part to a new outline.

    warp = {"c": [x, y], "s": [WARP_BINS factors]}: seen from the centre c, the part is pushed out or pulled in by its
    factor in each direction (one every 5 degrees, smoothed), so its outline becomes the hero's own (the shoe, the leg).
    A smooth field over the whole picture, resampled once: inside detail bends with it, edges stay clean."""
    from scipy import ndimage
    cx, cy = warp["c"]
    sv = np.asarray(warp["s"], float)
    Y, X = np.mgrid[0:CELL, 0:CELL].astype(float)
    dx, dy = X - cx, Y - cy
    t = (np.arctan2(dy, dx) % (2 * np.pi)) / (2 * np.pi) * len(sv)
    i0 = np.floor(t).astype(int) % len(sv)
    fr = t - np.floor(t)
    k = sv[i0] * (1 - fr) + sv[(i0 + 1) % len(sv)] * fr
    sx, sy = cx + dx / k, cy + dy / k
    a = np.asarray(layer).astype(float)
    al = a[..., 3:4] / 255
    pre = np.concatenate([a[..., :3] * al, a[..., 3:4]], axis=2)
    out = np.stack([ndimage.map_coordinates(pre[..., c], [sy, sx], order=1, mode="constant") for c in range(4)], axis=2)
    alpha = np.clip(out[..., 3], 0, 255)
    rgb = out[..., :3] / np.maximum(alpha[..., None] / 255, 1e-6)
    res = np.concatenate([np.clip(rgb, 0, 255), alpha[..., None]], axis=2)
    res[alpha < 1] = 0
    return Image.fromarray(res.round().astype(np.uint8))


def ray_reach(mask, cx, cy, bins=WARP_BINS):
    """How far the mask reaches from (cx, cy) in each direction (its outermost pixel along the ray)."""
    r = np.arange(0, 130, 0.5)
    out = np.zeros(bins)
    for b in range(bins):
        t = 2 * np.pi * (b + 0.5) / bins
        xs = np.round(cx + r * np.cos(t)).astype(int)
        ys = np.round(cy + r * np.sin(t)).astype(int)
        ok = (xs >= 0) & (xs < CELL) & (ys >= 0) & (ys < CELL)
        hit = np.zeros(len(r), bool)
        hit[ok] = mask[ys[ok], xs[ok]]
        out[b] = r[hit].max() if hit.any() else 0
    return out


def fit_warp(spec, art, target_name, ymin, margin=2, lo=0.85, hi=1.3, smooth=2.0, frames=None):
    """Bend each part so its outline is the target's (its share of the hero's shoe) grown by margin pixels."""
    from scipy import ndimage
    target = cover_target(target_name, ymin)
    report = []
    for f, parts in enumerate(spec["frames"]):
        if frames and f + 1 not in frames or not parts:
            continue
        row, col = divmod(f, COLS)
        T = target[row * CELL:(row + 1) * CELL, col * CELL:(col + 1) * CELL]
        seeds = np.zeros((CELL, CELL), int)
        for i, p in enumerate(parts, 1):
            seeds[min(CELL - 1, int(p["y"])) - 6, min(CELL - 1, max(0, int(p["x"])))] = i
        _, idx = ndimage.distance_transform_edt(seeds == 0, return_indices=True)
        owner = seeds[idx[0], idx[1]]
        for i, p in enumerate(parts, 1):
            p.pop("warp", None)
            mine = T & (owner == i)
            if mine.sum() < 40:
                continue
            one = {"art_scale": spec["art_scale"], "anchor": spec["anchor"], "frames": [[p]]}
            B = np.asarray(render_cell(one, art, p))[..., 3] > 128
            G = ndimage.binary_dilation(mine, iterations=margin) if margin else mine
            cy, cx = (float(v) for v in ndimage.center_of_mass(G))
            rb, rg = ray_reach(B, cx, cy), ray_reach(G, cx, cy)
            sv = np.where(rb > 0, rg / np.maximum(rb, 1e-6), 1.0)
            # The piece's own top (a boot's shaft over the trouser leg) is the piece's, not the hero's: it is never pulled
            # in, only pushed out where the hero shows past it.
            up = np.sin(2 * np.pi * (np.arange(WARP_BINS) + 0.5) / WARP_BINS) < -0.35
            sv[up] = np.maximum(sv[up], 1.0)
            sv = ndimage.gaussian_filter1d(np.clip(sv, lo, hi), smooth, mode="wrap")
            p["warp"] = {"c": [round(cx, 1), round(cy, 1)], "s": [round(float(v), 3) for v in sv]}
            report.append((f + 1, i, round(float(sv.min()), 2), round(float(sv.max()), 2)))
    return spec, report


def sole_line(mask, alpha=None, dark=None):
    """The line along a foot's underside: each column's lowest pixel (walking on down through the hero's dark sole
    when alpha and dark are given), the toe and heel's rounded ends left out. Returns (slope, x mid, y at mid) or None."""
    cols = np.nonzero(mask.any(axis=0))[0]
    if len(cols) < 8:
        return None
    xs, ys = [], []
    for x in cols:
        y = int(np.nonzero(mask[:, x])[0].max())
        if alpha is not None:
            while y + 1 < CELL and alpha[y + 1, x] > 100 and dark[y + 1, x]:
                y += 1
        xs.append(x); ys.append(y)
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    lo, hi = np.percentile(xs, 12), np.percentile(xs, 88)
    keep = (xs >= lo) & (xs <= hi)
    if keep.sum() < 5:
        return None
    k, b = np.polyfit(xs[keep], ys[keep], 1)
    xm = (lo + hi) / 2
    return float(k), float(xm), float(k * xm + b)


def match_soles(spec, art, target_name, ymin, max_turn=15, frames=None):
    """Round 706 (owner: "Match the soles of the shoe and then distort it to fit"): turn and move each part so its sole
    lies on the hero's sole (same slope, same middle point), before any warp."""
    from scipy import ndimage
    target = cover_target(target_name, ymin)
    hero = np.asarray(Image.open(HERO).convert("RGBA")).astype(int)
    report = []
    for f, parts in enumerate(spec["frames"]):
        if frames and f + 1 not in frames or not parts:
            continue
        row, col = divmod(f, COLS)
        sl = (slice(row * CELL, (row + 1) * CELL), slice(col * CELL, (col + 1) * CELL))
        T, H = target[sl], hero[sl]
        dark = H[..., :3].sum(axis=2) < 260
        one = {"art_scale": spec["art_scale"], "anchor": spec["anchor"]}
        lab, _ = ndimage.label(T)
        masks = []
        for p in parts:
            q = dict(p); q.pop("warp", None)
            masks.append(np.asarray(render_cell(one, art, q))[..., 3] > 128)
        # Each part takes its own shoe: the pairing of parts and shoe blobs that covers most (nearest when a part
        # covers none), so two boots are never laid on one shoe while the other foot goes bare.
        nb = int(lab.max())
        score = np.zeros((len(parts), nb + 1))
        for j, m in enumerate(masks):
            cy0, cx0 = np.argwhere(m).mean(axis=0) if m.any() else (parts[j]["y"], parts[j]["x"])
            for k in range(1, nb + 1):
                blob = lab == k
                by, bx = np.argwhere(blob).mean(axis=0)
                score[j, k] = (blob & m).sum() - 0.5 * np.hypot(by - cy0, bx - cx0)
        import itertools
        pick = [int(np.argmax(score[j, 1:])) + 1 if nb else 0 for j in range(len(parts))]
        if nb >= len(parts) > 1:
            pick = list(max(itertools.permutations(range(1, nb + 1), len(parts)),
                            key=lambda ks: sum(score[j, k] for j, k in enumerate(ks))))
        for i, p in enumerate(parts, 1):
            # Where both feet are one blob, the side nearer this part.
            if not pick[i - 1]:
                continue
            k = pick[i - 1]
            mine = lab == k
            others = [masks[j] for j in range(len(parts)) if j != i - 1]
            if pick.count(k) > 1:
                d_me = ndimage.distance_transform_edt(~masks[i - 1])
                d_other = np.min([ndimage.distance_transform_edt(~o) for o in others], axis=0)
                mine &= d_me <= d_other
            if mine.sum() < 40:
                continue
            side = p["view"].startswith("side")
            shoe = sole_line(mine, H[..., 3], dark)
            if not shoe:
                continue
            before = (p["deg"] if "deg" in p else 0, p["x"], p["y"])
            for _ in range(3):
                q = dict(p); q.pop("warp", None)
                boot = sole_line(np.asarray(render_cell(one, art, q))[..., 3] > 128)
                if not boot:
                    break
                # Seen from the front or back a sole is a short curve with no slope worth trusting: only its height
                # and middle are matched there.
                turn = float(np.degrees(np.arctan(shoe[0]) - np.arctan(boot[0]))) if side else 0.0
                p["deg"] = round(float(np.clip(p.get("deg", 0) + turn, before[0] - max_turn, before[0] + max_turn)), 1)
                q = dict(p); q.pop("warp", None)
                boot = sole_line(np.asarray(render_cell(one, art, q))[..., 3] > 128)
                if not boot:
                    break
                p["x"] = round(p["x"] + shoe[1] - boot[1], 1)
                p["y"] = round(p["y"] + shoe[2] - boot[2], 1)
            report.append((f + 1, i, round(p.get("deg", 0) - before[0], 1), round(p["x"] - before[1], 1), round(p["y"] - before[2], 1)))
    return spec, report


def render_cell(spec, art, p):
    """One part alone in its cell, before any warp."""
    view = p["view"]
    base = view.split("-")[0]
    scale = spec["art_scale"].get(view, spec["art_scale"].get(base, 1))
    anchor = spec["anchor"].get(view, spec["anchor"].get(base))
    im, ax, ay = place(art[view], anchor, scale * p.get("size", 1), p.get("deg", 0), p.get("mirror", False),
                       p.get("sx", 1), p.get("sy", 1), p.get("skew", 0))
    layer = Image.new("RGBA", (CELL, CELL))
    layer.paste(im, (round(p["x"] - ax), round(p["y"] - ay)), im)
    return layer


def render(spec, art):
    out = Image.new("RGBA", (CELL * COLS, CELL * ROWS))
    for f, parts in enumerate(spec["frames"]):
        row, col = divmod(f, COLS)
        cell = Image.new("RGBA", (CELL, CELL))
        for p in sorted(parts, key=lambda p: p.get("z", 0)):
            view = p["view"]
            base = view.split("-")[0]
            scale = spec["art_scale"].get(view, spec["art_scale"].get(base, 1))
            anchor = spec["anchor"].get(view, spec["anchor"].get(base))
            # Round 704 (owner: "resize the shoes instead of cutting them to fit"): a part may be resized ("size"), by one
            # factor for both sides (never stretched), so it covers its spot without running past it or off the frame.
            im, ax, ay = place(art[view], anchor, scale * p.get("size", 1), p.get("deg", 0), p.get("mirror", False),
                               p.get("sx", 1), p.get("sy", 1), p.get("skew", 0))
            layer = Image.new("RGBA", (CELL, CELL))
            layer.paste(im, (round(p["x"] - ax), round(p["y"] - ay)), im)
            if p.get("warp"):
                layer = warp_layer(layer, p["warp"])
            if p.get("cut"):
                keep = Image.new("L", (CELL, CELL), 255)
                draw = ImageDraw.Draw(keep)
                for poly in p["cut"]:
                    draw.polygon([tuple(pt) for pt in poly], fill=0)
                keep = keep.filter(ImageFilter.GaussianBlur(0.6))
                a = np.minimum(np.asarray(layer.getchannel("A")), np.asarray(keep))
                layer.putalpha(Image.fromarray(a.astype(np.uint8)))
            cell = Image.alpha_composite(cell, layer)
        out.paste(cell, (col * CELL, row * CELL))
    # A piece worn under another of the hero's parts (boots under the trouser leg) is cut along its edge.
    if spec.get("under"):
        from scipy import ndimage
        keep = ndimage.binary_dilation(cover_target(spec.get("target", "shoe"), spec.get("ymin", 0)), iterations=2)
        m = Image.fromarray((under_cut(spec["under"], keep) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
        a = np.asarray(out).copy()
        a[..., 3] = (a[..., 3].astype(float) * (1 - np.asarray(m) / 255)).round().astype(np.uint8)
        # Slivers left beside the cut (a strip of the shaft past the hem's reach, a spike along the leg's edge) are
        # dropped: anything under 5px across goes, the rest keeps its own soft rim.
        solid = a[..., 3] > 0
        body = ndimage.binary_dilation(ndimage.binary_opening(solid, np.ones((5, 5))), iterations=1)
        a[solid & ~body] = 0
        lab, n = ndimage.label(a[..., 3] > 0)
        if n:
            sizes = ndimage.sum(a[..., 3] > 0, lab, range(1, n + 1))
            a[np.isin(lab, 1 + np.where(sizes < 120)[0])] = 0
        out = Image.fromarray(a)
    # Never paint over the gauntlet.
    g = np.asarray(Image.open(GAUNTLET).convert("RGBA").getchannel("A")) > 0
    a = np.asarray(out).copy()
    a[g, 3] = 0
    return Image.fromarray(a)


def seed(profile, art):
    """A first placement from an old fit profile: each part's outline gives its spot, the record its view and angle."""
    fit = json.loads((Path(profile) / "fit.json").read_text())
    ids = np.asarray(Image.open(Path(profile) / "parts.png"))[:, :, 0]
    width = {}
    frames = []
    for f, recs in enumerate(fit["frames"]):
        row, col = divmod(f, COLS)
        lab = ids[row * CELL:(row + 1) * CELL, col * CELL:(col + 1) * CELL]
        parts = []
        for i, r in enumerate(recs, 1):
            ys, xs = np.where(lab == i)
            if not len(xs):
                continue
            # Anchor: bottom centre of the part (the sole for a boot).
            bottom = ys.max()
            low = xs[ys >= bottom - 3]
            parts.append({"view": r["view"], "x": round(float(low.mean()), 1), "y": int(bottom),
                          "deg": r.get("degrees", 0), "mirror": r.get("mirror", False), "z": int(bottom)})
            width.setdefault(r["view"].split("-")[0], []).append(np.ptp(xs) + 1)
        frames.append(parts)
    scale, anchor = {}, {}
    for view, im in art.items():
        base = view.split("-")[0]
        a = np.asarray(im.getchannel("A")) > 0
        ys, xs = np.where(a)
        low = xs[ys >= ys.max() - 3]
        anchor[view] = [round(float(low.mean()), 1), int(ys.max())]
        if base in width and base not in scale:
            scale[base] = round(float(np.median(width[base])) / im.width, 3)
    return {"art_scale": scale, "anchor": anchor, "frames": frames}


# What a slot must cover on the hero, by colour (base sheet pixels). Round 703 (owner): "the gear just needs to cover the
# base image, not be a perfect fit over it".
COVER = {
    "shoe": lambda r, g, b: (r < 160) & (r > g * 1.6) & (r > b + 12),
}
# Round 706 (owner: "Can we cut the shoe at the edge of the pants"): what a piece goes under. The hero's trousers are
# khaki; skin is redder (r - g over 45) and the shoe far redder still.
UNDER = {
    "pants": lambda r, g, b: (r > 70) & (g > 52) & (b > 30) & (r - b > 25) & (r - g >= 5) & (r - g <= 46) & (g - b > 10),
}


def under_mask(name):
    """The hero's pixels of that kind, as solid areas (stray specks and thin lines left out)."""
    from scipy import ndimage
    hero = np.asarray(Image.open(HERO).convert("RGBA")).astype(int)
    r, g, b, a = (hero[..., i] for i in range(4))
    t = UNDER[name](r, g, b) & (a > 100)
    t = ndimage.binary_closing(ndimage.binary_opening(t, np.ones((2, 2))), np.ones((5, 5)))
    lab, n = ndimage.label(t)
    if n:
        sizes = ndimage.sum(t, lab, range(1, n + 1))
        t = np.isin(lab, 1 + np.where(sizes >= 150)[0])
    return ndimage.binary_fill_holes(t) & (a > 100)


def under_cut(name, keep, reach=12):
    """Where a piece worn under the hero's part is cut away: that part itself, and everything above its lower edge
    (its hem) within reach columns, so no sliver of the piece shows beside it; never the keep pixels (the hero's shoe)."""
    from scipy import ndimage
    m = under_mask(name)
    cut = m.copy()
    ys = np.arange(m.shape[0])[:, None] % CELL
    for r in range(ROWS):
        band = m[r * CELL:(r + 1) * CELL]
        low = np.where(band.any(axis=0), (band * np.arange(CELL)[:, None]).max(axis=0), -1)
        hem = ndimage.maximum_filter1d(low, 2 * reach + 1)
        cut[r * CELL:(r + 1) * CELL] |= ys[r * CELL:(r + 1) * CELL] < hem[None, :]
    return cut & ~keep


# Thin lines of the target's colour (an outline, a shaded fold) are not the thing to cover.
COVER_MIN_BLOB = 30


def cover_target(name, ymin):
    if name == "foot":
        # Round 706: the shoe and the bare ankle between it and the trouser hem (skin below the leg's hem).
        hero = np.asarray(Image.open(HERO).convert("RGBA")).astype(int)
        r, g, b, a = (hero[..., i] for i in range(4))
        skin = (r > 170) & (r - g > 40) & (g - b > 12) & (a > 100) & ~((r < 160) & (r > g * 1.6))
        from scipy import ndimage
        shoe = cover_target("shoe", ymin)
        near = ndimage.binary_dilation(shoe, iterations=6)
        pants = under_mask("pants")
        ys = np.arange(hero.shape[0])[:, None] % CELL
        return shoe | (skin & near & ~pants & (ys >= ymin))
    hero = np.asarray(Image.open(HERO).convert("RGBA")).astype(int)
    r, g, b, a = (hero[..., i] for i in range(4))
    t = COVER[name](r, g, b) & (a > 100)
    ys = np.arange(t.shape[0]) % CELL
    t &= (ys >= ymin)[:, None]
    from scipy import ndimage
    t = ndimage.binary_opening(t, np.ones((3, 3)))
    lab, n = ndimage.label(t)
    if n:
        sizes = ndimage.sum(t, lab, range(1, n + 1))
        t = np.isin(lab, 1 + np.where(sizes >= COVER_MIN_BLOB)[0])
    t = ndimage.binary_dilation(t, iterations=1) & (a > 100)
    gl = np.asarray(Image.open(GAUNTLET).convert("RGBA").getchannel("A")) > 0
    return t & ~gl


def views_like(art, view):
    fam = view.split("-")[0]
    return [v for v in art if v.split("-")[0] == fam]


def fit(spec, art, target_name, ymin, grow=1.0, step=3, reach=30, shift=14, sizes=(1.0,), area_cost=0.0,
        stretches=((1.0, 1.0, 0.0),), frames=None):
    """Move, turn and choose each part's picture so it covers its share of the target (e.g. the hero's shoe)."""
    from scipy import ndimage, signal
    target = cover_target(target_name, ymin)
    scale = {k: v * grow for k, v in spec["art_scale"].items()}
    spec["art_scale"] = {k: round(v, 3) for k, v in scale.items()}
    report = []
    for f, parts in enumerate(spec["frames"]):
        if frames and f + 1 not in frames:
            continue
        row, col = divmod(f, COLS)
        T = target[row * CELL:(row + 1) * CELL, col * CELL:(col + 1) * CELL]
        if not parts:
            continue
        # Each target pixel belongs to the nearest part (by its current spot).
        seeds = np.zeros((CELL, CELL), int)
        for i, p in enumerate(parts, 1):
            seeds[min(CELL - 1, int(p["y"])) - 6, min(CELL - 1, max(0, int(p["x"])))] = i
        _, idx = ndimage.distance_transform_edt(seeds == 0, return_indices=True)
        owner = seeds[idx[0], idx[1]]
        for i, p in enumerate(parts, 1):
            mine = (T & (owner == i)).astype(float)
            if not mine.any():
                continue
            best = None
            for view in views_like(art, p["view"]):
                anc = spec["anchor"].get(view, spec["anchor"].get(view.split("-")[0]))
                for size, (sx, sy, sk) in [(z, st) for z in sizes for st in stretches]:
                    sc = scale.get(view, scale.get(view.split("-")[0], 1)) * size
                    for deg in np.arange(p.get("deg", 0) - reach, p.get("deg", 0) + reach + .1, step):
                        im, ax, ay = place(art[view], anc, sc, deg, p.get("mirror", False), sx, sy, sk)
                        A = (np.asarray(im.getchannel("A")) > 128).astype(float)
                        # Covered target for every placement of the anchor near the current spot: one correlation.
                        cov = signal.correlate(mine, A, mode="full", method="fft")
                        # the picture's top-left at (ox, oy) reads cov[oy + h - 1, ox + w - 1]
                        h, w = A.shape
                        ys, xs = np.nonzero(A)
                        best_here = None
                        for dy in range(-shift, shift + 1):
                            for dx in range(-shift, shift + 1):
                                ox = round(p["x"] + dx - ax)
                                oy = round(p["y"] + dy - ay)
                                iy, ix = oy + h - 1, ox + w - 1
                                if not (0 <= iy < cov.shape[0] and 0 <= ix < cov.shape[1]):
                                    continue
                                # (never off the frame: it would be cut; only the drawn part of the picture counts)
                                if ox + xs.min() < 0 or oy + ys.min() < 0 or ox + xs.max() >= CELL or oy + ys.max() >= CELL:
                                    continue
                                miss = mine.sum() - cov[iy, ix]
                                cost = (miss + 0.02 * (abs(dx) + abs(dy)) + 0.01 * abs(deg - p.get("deg", 0))
                                        + area_cost * A.sum())
                                if best_here is None or cost < best_here[0]:
                                    best_here = (cost, miss, dx, dy)
                        if best_here and (best is None or best_here[0] < best[0]):
                            best = best_here + (view, float(deg), size, (sx, sy, sk))
            if best:
                cost, miss, dx, dy, view, deg, size, (sx, sy, sk) = best
                p.update(view=view, deg=round(deg, 1), x=round(p["x"] + dx, 1), y=round(p["y"] + dy, 1))
                if len(sizes) > 1 or size != 1:
                    p["size"] = round(float(size), 3)
                for key, v, plain in (("sx", sx, 1), ("sy", sy, 1), ("skew", sk, 0)):
                    if len(stretches) > 1:
                        if v == plain:
                            p.pop(key, None)
                        else:
                            p[key] = round(float(v), 3)
                report.append((f + 1, i, int(round(miss)), int(mine.sum())))
    return spec, report


def review(overlay, out):
    hero = Image.open(HERO).convert("RGBA")
    worn = Image.alpha_composite(hero, overlay)
    box = [CELL, CELL, 0, 0]
    for r in range(ROWS):
        for c in range(COLS):
            b = overlay.crop((c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL)).getbbox()
            if b:
                box = [min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3])]
    x0, y0 = max(0, box[0] - 8), max(0, box[1] - 8)
    x1, y1 = min(CELL, box[2] + 8), min(CELL, box[3] + 8)
    w, h = x1 - x0, y1 - y0
    k = 3
    sheet = Image.new("RGBA", (COLS * (w * k + 4) + 4, ROWS * 2 * (h * k + 4) + 4), (40, 40, 40, 255))
    draw = ImageDraw.Draw(sheet)
    magenta = Image.alpha_composite(Image.new("RGBA", overlay.size, (255, 0, 255, 255)), overlay)
    for r in range(ROWS):
        for c in range(COLS):
            for j, src in enumerate((worn, magenta)):
                t = src.crop((c * CELL + x0, r * CELL + y0, c * CELL + x1, r * CELL + y1))
                t = t.resize((w * k, h * k), Image.Resampling.NEAREST)
                X, Y = 4 + c * (w * k + 4), 4 + (r * 2 + j) * (h * k + 4)
                sheet.paste(t, (X, Y))
                draw.text((X + 2, Y + 1), str(r * COLS + c + 1), fill=(255, 255, 0, 255))
    sheet.save(out / "review.png")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("placement", type=Path)
    ap.add_argument("art", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--seed-from", type=Path)
    ap.add_argument("--fit", help="cover this part of the hero (e.g. shoe), then save the placement")
    ap.add_argument("--ymin", type=int, default=0, help="only cover the hero below this row of the cell")
    ap.add_argument("--grow", type=float, default=1.0, help="scale every picture by this before fitting")
    ap.add_argument("--resize", default="", help="sizes each part may take, as factors of its view's size, e.g. 0.8:1.2:0.05;"
                    " the smallest that covers wins (one factor for both sides: never stretched)")
    ap.add_argument("--reach", type=float, default=30, help="turn each part up to this many degrees from where it is")
    ap.add_argument("--stretch", default="", help="Round 705: stretch across and along each part (sx, sy) and lean it,"
                    " as lo:hi:step for the stretch and a list of degrees for the lean, e.g. 0.85:1.2:0.05/-10,0,10;"
                    " a bigger picture costs a little, so the stretch that covers with least gear wins")
    ap.add_argument("--shift", type=int, default=14, help="move each part up to this many pixels")
    ap.add_argument("--soles", action="store_true", help="Round 706: first lay each part's sole on the hero's sole")
    ap.add_argument("--warp", type=int, default=-1, help="Round 706: bend each part to the target's outline grown by this"
                    " many pixels (after any --fit); 0 hugs it exactly")
    ap.add_argument("--target", default="shoe", help="what --soles and --warp follow when --fit is not given (shoe, foot)")
    ap.add_argument("--under", default="", help="Round 706: the hero's part this piece goes under (pants): it is cut along"
                    " that part's edge, e.g. boots stop at the trouser hem")
    ap.add_argument("--frames", default="", help="fit only these frames (1-36), e.g. 5,9")
    a = ap.parse_args()
    art = load_art(a.art)
    if a.seed_from:
        a.placement.parent.mkdir(parents=True, exist_ok=True)
        a.placement.write_text(json.dumps(seed(a.seed_from, art), indent=1))
    spec = json.loads(a.placement.read_text())
    frames = {int(v) for v in a.frames.split(",")} if a.frames else None
    target = a.fit or a.target
    # Round 706 (owner): the steps run in this order: lay the soles on the hero's, nudge to cover, bend to the outline,
    # and cut along the trouser hem when the piece goes under them (that cut is made when drawing, from spec["under"]).
    if a.soles:
        spec, report = match_soles(spec, art, target, a.ymin, frames=frames)
        big = [r for r in report if abs(r[2]) > 10 or abs(r[3]) > 8 or abs(r[4]) > 8]
        print(f"matched {len(report)} soles; big moves (frame, part, turn, dx, dy): {big}")
    if a.fit:
        sizes, area_cost = (1.0,), 0.0
        if a.resize:
            lo, hi, st = (float(v) for v in a.resize.split(":"))
            sizes, area_cost = tuple(float(v) for v in np.round(np.arange(lo, hi + st / 2, st), 3)), 0.004
        stretches = ((1.0, 1.0, 0.0),)
        if a.stretch:
            rng, _, leans = a.stretch.partition("/")
            lo, hi, st = (float(v) for v in rng.split(":"))
            f = [float(v) for v in np.round(np.arange(lo, hi + st / 2, st), 3)]
            leans = [float(v) for v in leans.split(",")] if leans else [0.0]
            stretches = tuple((x, y, k) for x in f for y in f for k in leans)
            area_cost = max(area_cost, 0.004)
        spec, report = fit(spec, art, a.fit, a.ymin, a.grow, reach=a.reach, shift=a.shift, sizes=sizes,
                           area_cost=area_cost, stretches=stretches, frames=frames)
        bad = [r for r in report if r[2] > 3]
        print(f"fitted {len(report)} parts; parts leaving more than 3 {a.fit} pixels showing: {bad}")
    if a.warp >= 0:
        spec, report = fit_warp(spec, art, target, a.ymin, margin=a.warp, frames=frames)
        print(f"bent {len(report)} parts; factor range {min(r[2] for r in report)}-{max(r[3] for r in report)}")
    if a.under:
        spec.update(under=a.under, target=target, ymin=a.ymin)
    a.placement.write_text(json.dumps(spec, indent=1))
    overlay = render(spec, art)
    a.out.mkdir(parents=True, exist_ok=True)
    overlay.save(a.out / "overlay.png")
    review(overlay, a.out)
    print("wrote", a.out / "overlay.png", "and", a.out / "review.png")


if __name__ == "__main__":
    main()

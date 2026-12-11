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
HERO = ROOT / "assets/characters/protagonist-walk9.png"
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
# Thin lines of the target's colour (an outline, a shaded fold) are not the thing to cover.
COVER_MIN_BLOB = 30


def cover_target(name, ymin):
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
    ap.add_argument("--frames", default="", help="fit only these frames (1-36), e.g. 5,9")
    a = ap.parse_args()
    art = load_art(a.art)
    if a.seed_from:
        a.placement.parent.mkdir(parents=True, exist_ok=True)
        a.placement.write_text(json.dumps(seed(a.seed_from, art), indent=1))
    spec = json.loads(a.placement.read_text())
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
        frames = {int(v) for v in a.frames.split(",")} if a.frames else None
        spec, report = fit(spec, art, a.fit, a.ymin, a.grow, reach=a.reach, shift=a.shift, sizes=sizes,
                           area_cost=area_cost, stretches=stretches, frames=frames)
        a.placement.write_text(json.dumps(spec, indent=1))
        bad = [r for r in report if r[2] > 3]
        print(f"fitted {len(report)} parts; parts leaving more than 3 {a.fit} pixels showing: {bad}")
    overlay = render(spec, art)
    a.out.mkdir(parents=True, exist_ok=True)
    overlay.save(a.out / "overlay.png")
    review(overlay, a.out)
    print("wrote", a.out / "overlay.png", "and", a.out / "review.png")


if __name__ == "__main__":
    main()

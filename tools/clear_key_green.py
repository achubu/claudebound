#!/usr/bin/env python3
"""Clear leftover chroma-key green from cut-out pictures (Round 744).

Owner: "I saw some uncut green background in our graphics ... on a building in Solaris for sure". Cutters key the green
background from the outside in, so pockets of it trapped inside a picture (behind a market stall's awnings, between a
temple's columns, under a washing line) stay opaque and show as bright green in the game.

Key green is the flat, nearly pure green the image generators paint behind art: high G with almost no red or blue
(measured: median (26, 236, 11)). Real greens in the art are darker (plants) or carry blue (glowing canisters, median
(93, 245, 164)), so they fall outside KEY. Each pocket of KEY pixels of at least MIN_BLOB pixels turns transparent, and the
pixels round it lose their green spill (G brought down to the brighter of R and B), as the cutters do at the outside edge.

    python3 tools/clear_key_green.py --check [files or folders]   # list pictures with pockets, change nothing
    python3 tools/clear_key_green.py [files or folders]           # clear them in place (WebP stays lossless)
    python3 tools/clear_key_green.py --review out.png files...    # before/after sheet for checking by eye
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

MIN_BLOB = 12      # smaller specks are left alone (antialiasing on real green edges)
SPILL = 2          # px round a cleared pocket that lose their green spill
# Pictures whose bright green is meant: the city shrine's crystal stands in a green glow.
KEEP = {'assets/items/poi/city-shrine.webp'}


def key_mask(im):
    r, g, b, a = (im[..., i].astype(int) for i in range(4))
    return (a > 30) & (g > 165) & (r < 110) & (b < 95) & (g - r > 110) & (g - b > 120)


def pockets(im):
    key = key_mask(im)
    lab, n = ndimage.label(key, structure=np.ones((3, 3)))
    if not n:
        return np.zeros_like(key)
    sizes = ndimage.sum(key, lab, range(1, n + 1))
    keep = np.zeros(n + 1, bool)
    keep[1:] = sizes >= MIN_BLOB
    return keep[lab]


def clear(im):
    out = im.copy()
    hit = pockets(im)
    if not hit.any():
        return out, 0
    # grow over the soft rim of each pocket (half-green antialiasing), then cut
    rim = ndimage.binary_dilation(hit, iterations=1)
    r, g, b = (out[..., i].astype(int) for i in range(3))
    soft = rim & (g - np.maximum(r, b) > 60)
    cut = hit | soft
    out[..., 3][cut] = 0
    band = ndimage.binary_dilation(cut, iterations=SPILL) & ~cut & (out[..., 3] > 0)
    g2 = np.minimum(g, np.maximum(r, b))
    out[..., 1][band] = g2[band].astype(np.uint8)
    return out, int(cut.sum())


def files(args):
    for a in args:
        if os.path.isdir(a):  # a named file is always looked at; KEEP is skipped only inside folders
            for root, _, fs in os.walk(a):
                if '/src' in root:
                    continue
                for f in sorted(fs):
                    q = os.path.join(root, f)
                    if f.lower().endswith(('.png', '.webp')) and os.path.normpath(q) not in KEEP:
                        yield q
        else:
            yield a


def load(p):
    return np.array(Image.open(p).convert('RGBA'))


def save(p, arr):
    im = Image.fromarray(arr)
    if p.lower().endswith('.webp'):
        im.save(p, 'WEBP', lossless=True, quality=100, method=6)
    else:
        im.save(p)


def main():
    args = sys.argv[1:]
    if args and args[0] == '--review':
        out, paths = args[1], args[2:]
        tiles = []
        for p in paths:
            a = load(p)
            b, _ = clear(a)
            for arr in (a, b):
                t = Image.fromarray(arr)
                t.thumbnail((320, 320))
                bg = Image.new('RGBA', (320, 320), (120, 60, 140, 255))
                bg.alpha_composite(t, ((320 - t.width) // 2, (320 - t.height) // 2))
                tiles.append(bg)
        cols = 4
        sheet = Image.new('RGBA', (cols * 320, ((len(tiles) + cols - 1) // cols) * 320), (0, 0, 0, 255))
        for i, t in enumerate(tiles):
            sheet.paste(t, ((i % cols) * 320, (i // cols) * 320))
        sheet.save(out)
        return
    check = bool(args) and args[0] == '--check'
    if check:
        args = args[1:]
    found = 0
    for p in files(args or ['assets']):
        try:
            a = load(p)
        except Exception:
            continue
        if (a[..., 3] < 250).mean() < 0.02:
            continue  # opaque pictures (textures, card art) are not cut-outs
        n = int(pockets(a).sum())
        if not n:
            continue
        found += 1
        if check:
            print(f'{n:6d}px key green  {p}')
        else:
            b, cut = clear(a)
            save(p, b)
            print(f'cleared {cut:6d}px  {p}')
    if check and found:
        sys.exit(1)


if __name__ == '__main__':
    main()

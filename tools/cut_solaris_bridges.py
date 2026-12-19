#!/usr/bin/env python3
"""Round 800: cut Solaris's modern bridges from Gemini's sheet (tools/art-refresh/solaris-future/texture-prompts.md, section 7:
tools/art-refresh/solaris-future/sheet-15-bridges-gemini.jpg), the Chronospire's way (tools/cut_chrono_bridges.py): the pieces are
cut from the two WHOLE bridges (the top row and the left column) where the deck repeats, so the middle piece is one repeat (a lamp
pair and its panels) and tiles with no seam; the ends are short (landing plate, pylons, a little deck) so short crossings keep
the bridge full size. Every pylon and lamp stands upright on the
sheet, the south end included (checked by eye, owner rule Round 585). Prints the measurements for GEN_THEMES.solaris (bridgeDeck,
bridgePieces, bridgeV) and writes the six pieces to assets/environment/solaris-gen/props/bridge/.
"""
import os, sys, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_sky_bridges import keyed, pieces, band
from cut_chrono_bridges import best_repeat
from scipy import ndimage
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'tools', 'art-refresh', 'solaris-future', 'sheet-15-bridges-gemini.jpg')
OUT = os.path.join(ROOT, 'assets', 'environment', 'solaris-gen', 'props', 'bridge')

def fill_glass(img):
    """Small see-through holes inside a piece are glass the green showed through too strongly: give them the glass's cyan."""
    img = img.copy(); m = img[..., 3] > 0; holes = ndimage.binary_fill_holes(m) & ~m; lab, n = ndimage.label(holes)
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        h = lab[sl] == i
        if h.sum() > 400: continue
        px = img[sl]; r, g, b = px[..., 0].astype(int), px[..., 1].astype(int), px[..., 2].astype(int)
        px[..., 1][h] = (g[h] * 0.92).astype(np.uint8); px[..., 2][h] = np.maximum(b, g)[h]; px[..., 3][h] = 255
    return img

def seamless_mid(ns, cy, py, B=12):
    """The north-south deck is not drawn as an exact repeat (it tapers a little), so the middle piece's last B rows ease into the
    rows just before it on the sheet: its bottom then runs straight on into its own top. Stubs that begin at a cut edge (a few
    pixels of something that lies across the cut, transparent 6 rows in) are cleared, so copies don't show slivers at each join."""
    mid = ns[cy:cy + py].astype(float); before = ns[cy - B:cy].astype(float)
    for i in range(B):
        t = (i + 1) / (B + 1); mid[py - B + i] = (1 - t) * mid[py - B + i] + t * before[i]
    mid = mid.round().astype(np.uint8); al = mid[..., 3]
    for r in range(4):
        al[r][al[r + 6] == 0] = 0; al[-1 - r][al[-7 - r] == 0] = 0
    return mid

def main():
    a = np.asarray(Image.open(SRC).convert('RGB')); k = keyed(a); A = a.astype(float); H, W = a.shape[:2]
    ps = pieces(k)
    ewp = max([p for p in ps if p[0] < H * 0.2], key=lambda p: p[3] - p[2])          # the whole east-west bridge (top row)
    nsp = max([p for p in ps if p[0] > H * 0.4 and p[2] < W * 0.3], key=lambda p: p[1] - p[0])  # the whole north-south bridge (left column)
    ew = k[ewp[0]:ewp[1], ewp[2]:ewp[3]]; ns = k[nsp[0]:nsp[1], nsp[2]:nsp[3]]
    d0, d1 = band(ew[..., 3], 1, 0.9)
    # short ends (owner rule Round 608: a short crossing must not shrink the bridge): the west end is its landing plate, its pylons
    # and a little deck; the middle is one lamp spacing (about 365px), cut where its two ends match; the east end starts at the
    # column, just inside its pylons, that best matches the middle's last one, so the two join without a seam
    e, cx, px = best_repeat(A, 1, ewp[2] + 130, ewp[2] + 175, 340, 390, (ewp[0] + d0, ewp[0] + d1))
    span = (ewp[0] + d0, ewp[0] + d1); col = lambda i: A[span[0]:span[1], i]
    dd = lambda i, j: float(np.abs(col(i) - col(j)).mean())
    ex = min(range(ewp[3] - 190, ewp[3] - 130), key=lambda j: (dd(cx + px, j) + dd(cx + px - 1, j - 1) + dd(cx + px + 1, j + 1)) / 3)
    ee = (dd(cx + px, ex) + dd(cx + px - 1, ex - 1) + dd(cx + px + 1, ex + 1)) / 3
    cx -= ewp[2]; ex -= ewp[2]
    pieces_ew = {'west': ew[:, :cx], 'mid': ew[:, cx:cx + px], 'east': ew[:, ex:]}
    c0, c1 = band(ns[..., 3], 0, 0.8)
    # north-south: the north end is its landing plate and pylons; the middle is one lamp spacing (about 220px), its first lamp pair
    # and the deck to the second; the south end is the rest (the second lamp pair, which stands by its pylons, and the landing)
    e2, cy, py = best_repeat(A, 0, nsp[0] + 150, nsp[0] + 175, 205, 235, (nsp[2] + c0, nsp[2] + c1))
    cy -= nsp[0]
    pieces_ns = {'north': ns[:cy], 'vmid': seamless_mid(ns, cy, py), 'south': ns[cy + py:]}
    print('repeat', {'ew': [int(cx), int(px), round(e, 1)], 'east': [int(ex), round(ee, 1)], 'ns': [int(cy), int(py), round(e2, 1)]})
    V = {}
    for n, img in pieces_ns.items():
        al = img[..., 3]; rows = band(al[:, c0:c1], 1, 0.8)
        if n == 'north': V[n] = {'deckL': int(c0), 'w': int(c1 - c0), 'start': int(rows[0]), 'cut': int(al.shape[0])}
        elif n == 'vmid': V['mid'] = {'deckL': int(c0), 'w': int(c1 - c0), 'top': 0, 'bottom': int(al.shape[0])}
        else: V[n] = {'deckL': int(c0), 'w': int(c1 - c0), 'top': 0, 'end': int(rows[1])}
    os.makedirs(OUT, exist_ok=True)
    for n, img in list(pieces_ew.items()) + list(pieces_ns.items()): Image.fromarray(fill_glass(img)).save(os.path.join(OUT, n + '.webp'), lossless=True)
    print(json.dumps({'bridgeDeck': [int(d0), int(d1)], 'bridgePieces': [pieces_ew[n].shape[1] for n in ('west', 'mid', 'east')], 'bridgeV': V,
                      'sizes': {n: list(i.shape[1::-1]) for n, i in list(pieces_ew.items()) + list(pieces_ns.items())}}))

if __name__ == '__main__': main()

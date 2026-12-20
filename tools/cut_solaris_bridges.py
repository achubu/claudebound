#!/usr/bin/env python3
"""Round 805: cuts the simpler, glass-free bridge (sheet-24, texture-prompts.md section 9; Round 800 cut the glass one, sheet-15, deleted). Round 800: cut Solaris's modern bridges from Gemini's sheet (tools/art-refresh/solaris-future/texture-prompts.md, section 7:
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
SRC = os.path.join(ROOT, 'tools', 'art-refresh', 'solaris-future', 'sheet-24-bridge-simple-gemini.jpg')  # Round 805: the simpler bridge (section 9); was sheet-15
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

def brown(img, axis):
    """Round 805: the road deck's rows (axis 1) or columns (axis 0): where the plain caramel-brown surface is, between the parapets."""
    px = img[..., :3].astype(int); m = (img[..., 3] > 0) & (px[..., 0] > 150) & (px[..., 0] - px[..., 2] > 50) & (px[..., 1] > 120) & (px[..., 1] < 160) & (px[..., 0] < 205)
    on = m.mean(axis=axis) > 0.3; best, run = (0, 0), None  # the longest unbroken run (the gold caps' shading passes in a row or two)
    for i, v in enumerate(list(on) + [False]):
        if v and run is None: run = i
        if not v and run is not None:
            if i - run > best[1] - best[0]: best = (run, i)
            run = None
    return int(best[0]), int(best[1])

def main():
    a = np.asarray(Image.open(SRC).convert('RGB')); k = keyed(a); A = a.astype(float); H, W = a.shape[:2]
    ps = pieces(k)
    ewp = max([p for p in ps if p[0] < H * 0.2], key=lambda p: p[3] - p[2])          # the whole east-west bridge (top row)
    nsp = max([p for p in ps if p[0] > H * 0.4 and p[2] < W * 0.3], key=lambda p: p[1] - p[0])  # the whole north-south bridge (left column)
    ew = k[ewp[0]:ewp[1], ewp[2]:ewp[3]]; ns = k[nsp[0]:nsp[1], nsp[2]:nsp[3]]; EW, NS = ewp[3] - ewp[2], nsp[1] - nsp[0]
    # Round 805: the deck is the brown road between the parapets (the parapets lie outside it, so the bridge is wider than its road)
    d0, d1 = brown(ew[:, EW // 3:2 * EW // 3], 1); c0, c1 = brown(ns[NS // 3:2 * NS // 3], 0)
    span = (ewp[0] + d0, ewp[0] + d1); col = lambda i: A[span[0]:span[1], i]; dd = lambda i, j: float(np.abs(col(i) - col(j)).mean())
    # the west end is the landing plate, the posts and a little deck; the middle four dash spacings, cut where its ends match; the
    # east end starts at the column past the middle's end that matches best, so the pieces join without a seam
    e, cx, px = best_repeat(A, 1, ewp[2] + 175, ewp[2] + 215, 320, 370, span)
    ex = min(range(ewp[3] - 230, ewp[3] - 180), key=lambda j: (dd(cx + px, j) + dd(cx + px - 1, j - 1) + dd(cx + px + 1, j + 1)) / 3)
    ee = (dd(cx + px, ex) + dd(cx + px - 1, ex - 1) + dd(cx + px + 1, ex + 1)) / 3
    cx -= ewp[2]; ex -= ewp[2]
    pieces_ew = {'west': ew[:, :cx], 'mid': ew[:, cx:cx + px], 'east': ew[:, ex:]}
    span2 = (nsp[2] + c0, nsp[2] + c1); row = lambda i: A[i, span2[0]:span2[1]]; dr = lambda i, j: float(np.abs(row(i) - row(j)).mean())
    e2, cy, py = best_repeat(A, 0, nsp[0] + 140, nsp[0] + 180, 240, 290, span2)
    sy = min(range(nsp[1] - 240, nsp[1] - 190), key=lambda j: (dr(cy + py, j) + dr(cy + py - 1, j - 1) + dr(cy + py + 1, j + 1)) / 3)
    cy -= nsp[0]; sy -= nsp[0]
    pieces_ns = {'north': ns[:cy], 'vmid': seamless_mid(ns, cy, py), 'south': ns[sy:]}
    print('repeat', {'ew': [int(cx), int(px), round(e, 1)], 'east': [int(ex), round(ee, 1)], 'ns': [int(cy), int(py), round(e2, 1)], 'south': int(sy)})
    V = {}
    for n, img in pieces_ns.items():
        al = img[..., 3]; rows = band(al[:, c0:c1], 1, 0.8)
        if n == 'north': V[n] = {'deckL': int(c0), 'w': int(c1 - c0), 'start': int(rows[0]), 'cut': int(al.shape[0])}
        elif n == 'vmid': V['mid'] = {'deckL': int(c0), 'w': int(c1 - c0), 'top': 0, 'bottom': int(al.shape[0])}
        else: V[n] = {'deckL': int(c0), 'w': int(c1 - c0), 'top': 0, 'end': int(rows[1])}
    os.makedirs(OUT, exist_ok=True)
    for n, img in list(pieces_ew.items()) + list(pieces_ns.items()): Image.fromarray(img).save(os.path.join(OUT, n + '.webp'), lossless=True)
    print(json.dumps({'bridgeDeck': [int(d0), int(d1)], 'bridgePieces': [pieces_ew[n].shape[1] for n in ('west', 'mid', 'east')], 'bridgeV': V,
                      'sizes': {n: list(i.shape[1::-1]) for n, i in list(pieces_ew.items()) + list(pieces_ns.items())}}))

if __name__ == '__main__': main()

#!/usr/bin/env python3
"""Round 673: cut the Chronospire's catwalk bridges from the Canva sheet (chronospire-gen-prompts.md, prompt 8:
assets/environment/chronospire-gen/src/bridge-sheet.jpeg).

The sheet's own cut pieces don't line up (the east-west middle has a lamp hanging below its deck, the west end two pairs of
pylons), so the pieces are cut here from the two WHOLE bridges (the top row and the left column), at the place where the deck
repeats: the cut is where a row (or column) of pixels matches the one a repeat further on, found by comparing them. The middle
piece is one repeat, so it tiles with no seam; the ends are what lies before and after it. Every pylon and lamp stands upright on
the sheet (checked by eye, owner rule Round 585). Prints the measurements for GEN_THEMES.clockwork (bridgeDeck, bridgePieces,
bridgeV) and writes the six pieces to assets/environment/chronospire-gen/props/bridge/.
"""
import os, sys, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_sky_bridges import keyed, pieces, band
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'assets', 'environment', 'chronospire-gen', 'src', 'bridge-sheet.jpeg')
OUT = os.path.join(ROOT, 'assets', 'environment', 'chronospire-gen', 'props', 'bridge')

def best_repeat(A, axis, lo, hi, plo, phi, span):
    """The cut c in [lo, hi) and repeat p in [plo, phi) where line c best matches line c + p (and their neighbours)."""
    line = (lambda i: A[i, span[0]:span[1]]) if axis == 0 else (lambda i: A[span[0]:span[1], i])
    d = lambda i, j: float(np.abs(line(i) - line(j)).mean())
    return min(((d(c, c + p) + d(c - 1, c + p - 1) + d(c + 1, c + p + 1)) / 3, c, p) for c in range(lo, hi) for p in range(plo, phi))

def main():
    a = np.asarray(Image.open(SRC).convert('RGB')); k = keyed(a); A = a.astype(float); H, W = a.shape[:2]
    ps = pieces(k)
    ewp = max([p for p in ps if p[0] < H * 0.3], key=lambda p: p[3] - p[2])          # the whole east-west bridge (top row)
    nsp = max([p for p in ps if p[0] > H * 0.3], key=lambda p: p[1] - p[0])          # the whole north-south bridge (left column)
    ew = k[ewp[0]:ewp[1], ewp[2]:ewp[3]]; ns = k[nsp[0]:nsp[1], nsp[2]:nsp[3]]
    d0, d1 = band(ew[..., 3], 1, 0.9)                                                   # the deck's rows (beams included)
    cw = (ewp[2] + ewp[3]) // 2
    e, cx, px = best_repeat(A, 1, cw - 150, cw - 40, 165, 190, (ewp[0] + d0, ewp[0] + d1))
    cx -= ewp[2]
    pieces_ew = {'west': ew[:, :cx], 'mid': ew[:, cx:cx + px], 'east': ew[:, cx + px:]}
    c0, c1 = band(ns[..., 3], 0, 0.9)                                                   # the deck's columns (beams included)
    e2, cy, py = best_repeat(A, 0, nsp[0] + 190, nsp[0] + 330, 165, 190, (nsp[2] + c0, nsp[2] + c1))
    cy -= nsp[0]
    pieces_ns = {'north': ns[:cy], 'vmid': ns[cy:cy + py], 'south': ns[cy + py:]}
    print('repeat', {'ew': [int(cx), int(px), round(e, 1)], 'ns': [int(cy), int(py), round(e2, 1)]})
    V = {}
    for n, img in pieces_ns.items():
        al = img[..., 3]; rows = band(al[:, c0:c1], 1, 0.9)
        if n == 'north': V[n] = {'deckL': int(c0), 'w': int(c1 - c0), 'start': int(rows[0]), 'cut': int(al.shape[0])}
        elif n == 'vmid': V['mid'] = {'deckL': int(c0), 'w': int(c1 - c0), 'top': 0, 'bottom': int(al.shape[0])}
        else: V[n] = {'deckL': int(c0), 'w': int(c1 - c0), 'top': 0, 'end': int(rows[1])}
    os.makedirs(OUT, exist_ok=True)
    for n, img in list(pieces_ew.items()) + list(pieces_ns.items()): Image.fromarray(img).save(os.path.join(OUT, n + '.webp'), lossless=True)
    print(json.dumps({'bridgeDeck': [int(d0), int(d1)], 'bridgePieces': [pieces_ew[n].shape[1] for n in ('west', 'mid', 'east')], 'bridgeV': V,
                      'sizes': {n: list(i.shape[1::-1]) for n, i in list(pieces_ew.items()) + list(pieces_ns.items())}}))

if __name__ == '__main__': main()

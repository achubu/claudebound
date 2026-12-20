#!/usr/bin/env python3
"""Round 809: cut Gemini's Solaris bridge-rail sheet (owner, Round 808: "roads continue over water and then bridge pieces are
added around the road to make it resemble a bridge") into the pieces the game lays along both sides of a road over a river.

For each rail: the end post at its start (`*-a`), one repeat of its middle (`*-mid`, cut to a whole number of baluster periods
so it tiles), and the end post at its end (`*-b`). n = the north rail of an east-west bridge (road below it), s = its south
rail (road above it), v = the side rails of a north-south bridge (the sheet's west and east rails are the same picture).
Keyed off green; written to assets/environment/solaris-gen/props/bridge/.
"""
import sys, os
import numpy as np
from PIL import Image

SRC = 'tools/art-refresh/solaris-future/sheet-25-bridge-rails-gemini.jpg'
OUT = 'assets/environment/solaris-gen/props/bridge'

def key(a):
    a = a.astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b)
    alpha = np.clip(255 - (spill - 40) * 255 / 60, 0, 255)  # pure green -> 0, neutral -> 255
    alpha[spill < 40] = 255
    out = a.copy(); m = spill > 0  # pull the green out of the fringe
    out[..., 1][m] = np.maximum(r, b)[m]
    return np.dstack([out, alpha]).astype(np.uint8)

def period(strip):
    """the baluster spacing of a horizontal rail strip, from the autocorrelation of its column brightness"""
    p = strip[..., :3].mean(axis=(0, 2)); p = p - p.mean(); best, bp = -1e9, 0
    for d in range(40, 140):
        c = (p[:-d] * p[d:]).mean()
        if c > best: best, bp = c, d
    return bp

def trim(a):
    ys, xs = np.nonzero(a[..., 3] > 8); return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def main():
    im = np.array(Image.open(SRC).convert('RGB'))
    os.makedirs(OUT, exist_ok=True); put = lambda n, a: Image.fromarray(a, 'RGBA').save(f'{OUT}/{n}.webp', lossless=True)
    # horizontal rails: (the pieces' boxes on the sheet: left end, middle, right end)
    for name, y0, y1 in (('n', 94, 228), ('s', 315, 470)):
        L = key(im[y0:y1, 252:667]); M = key(im[y0:y1, 795:1205]); R = key(im[y0:y1, 1333:1748])
        post = 56  # the end post's width
        put(name + '-a', L[:, :post]); put(name + '-b', R[:, R.shape[1] - post:])
        P = period(M); k = (M.shape[1] - 20) // P; x = 10
        put(name + '-mid', M[:, x:x + k * P]); print(name, 'period', P, 'mid', k * P)
    # vertical rails: the north end's post (top), a plain stretch of the middle's bar and ledges, the south end's post (bottom)
    N = key(im[523:779, 420:499]); Mv = key(im[531:778, 971:1029]); S = key(im[531:782, 1501:1580])
    put('v-a', trim(N[:120, 0:56])); put('v-b', trim(S[128:, 23:79]))  # (the posts alone, 56 wide, centred on the bar)
    put('v-mid', Mv[75:180])
    for f in sorted(os.listdir(OUT)): print(f, Image.open(f'{OUT}/{f}').size)

if __name__ == '__main__': main()

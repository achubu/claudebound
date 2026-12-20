#!/usr/bin/env python3
"""Round 814: cut Gemini's Solaris street-furniture sheet (3x3: three street lights, three traffic lights, three signs) into
the game's lamp, traffic-light and sign-traffic pictures. Keyed off green like the bridge rails; each piece trimmed, padded
so the middle of its base plate is the picture's middle (the game stands a post on its kerb at the picture's bottom centre),
and scaled by one factor to 256px tall. Written to assets/environment/solaris-gen/props/<slot>/.
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = 'tools/art-refresh/solaris-future/sheet-26-street-furniture-gemini.jpg'
OUT = 'assets/environment/solaris-gen/props'
NAMES = [('lamp', 'lamp-arm'), ('lamp', 'lamp-solar'), ('lamp', 'lamp-twin'),
         ('traffic-light', 'signal-post'), ('traffic-light', 'signal-arm'), ('traffic-light', 'crossing-post'),
         ('sign-traffic', 'sign-arrow'), ('sign-traffic', 'sign-sun'), ('sign-traffic', 'sign-board')]

def key(a):
    a = a.astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b)
    alpha = np.clip(255 - (spill - 40) * 255 / 60, 0, 255); alpha[spill < 40] = 255
    out = a.copy(); m = spill > 0; out[..., 1][m] = np.maximum(r, b)[m]
    return np.dstack([out, alpha]).astype(np.uint8)

im = np.asarray(Image.open(SRC).convert('RGB')); H, W = im.shape[:2]
for i, (slot, name) in enumerate(NAMES):
    cx, cy = i % 3, i // 3; cell = key(im[cy * H // 3:(cy + 1) * H // 3, cx * W // 3:(cx + 1) * W // 3])
    solid = cell[..., 3] > 128; lab, n = ndimage.label(solid); sizes = ndimage.sum(solid, lab, range(1, n + 1))
    keep = np.isin(lab, [j + 1 for j, s in enumerate(sizes) if s >= 0.02 * sizes.max()])  # the piece, not stray specks
    keep = ndimage.binary_dilation(keep, iterations=3); cell[..., 3] = np.where(keep, cell[..., 3], 0)
    ys, xs = np.nonzero(cell[..., 3] > 8); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    base = np.nonzero(cell[y1 - max(4, (y1 - y0) // 40):y1, :, 3].max(axis=0) > 128)[0]; mid = (base.min() + base.max() + 1) / 2  # its base plate's middle
    half = int(np.ceil(max(mid - x0, x1 - mid))) + 2; L = int(round(mid)) - half
    pad = np.zeros((y1 - y0, 2 * half, 4), np.uint8); sx0 = max(L, 0); pad[:, sx0 - L:sx0 - L + min(x1, L + 2 * half) - sx0] = cell[y0:y1, sx0:min(x1, L + 2 * half)]
    pic = Image.fromarray(pad, 'RGBA'); k = 256 / pic.height; pic = pic.resize((max(1, round(pic.width * k)), 256), Image.LANCZOS)
    os.makedirs(f'{OUT}/{slot}', exist_ok=True); pic.save(f'{OUT}/{slot}/{name}.webp', lossless=True)
    print(slot, name, pic.size, round(pic.width / pic.height, 3))

#!/usr/bin/env python3
"""Round 678: key a picture drawn on a flat background of any colour (Canva sometimes paints the asked-for pure green as a
soft green or teal, which tools/key_object.py's greenness test misses). The background colour is the median of the border;
a pixel's alpha rises from 0 at colour distance LO to 1 at HI, only where it is joined to the border (holes inside the
object keep their colour unless they match it closely); edge pixels have the background's share taken out of their colour.
The object is cropped to its box and fitted (one factor) inside MAX px, centred on a square canvas.

  python3 tools/key_flat_bg.py src.png out.webp [--max=256] [--lo=40] [--hi=110]
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
args = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = dict(a[2:].split('=') for a in sys.argv[1:] if a.startswith('--'))
MAX, LO, HI = int(opt.get('max', 256)), float(opt.get('lo', 40)), float(opt.get('hi', 110))
src, out = args
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
border = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
bg = np.median(border, 0)
d = np.sqrt(((a - bg) ** 2).sum(-1))
alpha = np.clip((d - LO) / (HI - LO), 0, 1)
lab, _ = ndimage.label(alpha < 1)                               # background-ish regions joined to the border are keyed
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
outside = np.isin(lab, list(edge))
alpha = np.where(outside, alpha, np.where(d < LO * 0.6, 0, 1))
safe = np.maximum(alpha, 1e-3)[..., None]
rgb = np.clip((a - (1 - alpha[..., None]) * bg) / safe, 0, 255)  # take the background's share out of edge pixels
img = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')
box = img.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); img = img.crop(box)
k = min(1, MAX / max(img.size)); img = img.resize((max(1, round(img.size[0] * k)), max(1, round(img.size[1] * k))), Image.LANCZOS)
canvas = Image.new('RGBA', (MAX, MAX)); canvas.alpha_composite(img, ((MAX - img.size[0]) // 2, (MAX - img.size[1]) // 2))
canvas.save(out, quality=92, method=6); print('background', bg.round().astype(int).tolist(), 'box', box, '->', img.size)

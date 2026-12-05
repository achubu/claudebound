#!/usr/bin/env python3
"""Round 667: turn leftover keying green inside cut art into another colour (the Chronospire: its cyan time-crystal glow).
  python3 tools/degreen_props.py <folder or files...>  [TO=cyan|brass]
A pixel counts as keying green when its green is well above both red and blue (g - max(r, b) > 40). Cyan keeps its light
(blue takes green's value); brass maps it to a warm gold. Reports how many pixels changed per file."""
import sys, os, glob
import numpy as np
from PIL import Image
paths = []
for p in sys.argv[1:]: paths += sorted(glob.glob(os.path.join(p, '**', '*.webp'), recursive=True)) if os.path.isdir(p) else [p]
to = os.environ.get('TO', 'cyan')
for f in paths:
    im = Image.open(f).convert('RGBA'); a = np.asarray(im).astype(np.float32); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = (g - np.maximum(r, b) > 40) & (al > 10)
    if not m.any(): continue
    if to == 'cyan': nr, ng, nb = r * .6, g * .9, np.maximum(b, g)
    else: nr, ng, nb = g, g * .75, r * .4
    solid = m & (al >= 230); edge = m & (al < 230)  # a see-through edge pixel is keying spill: neutral (green down to red/blue), never cyan
    a[..., 0] = np.where(solid, nr, r); a[..., 1] = np.where(solid, ng, np.where(edge, np.maximum(r, b), g)); a[..., 2] = np.where(solid, nb, b)
    Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA').save(f, lossless=True)  # Round 669: a lossy save brings green back at the edges
    print(os.path.relpath(f), int(m.sum()))

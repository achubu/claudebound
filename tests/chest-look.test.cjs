// Round 787: a chest piece lifted from ChatGPT's drawing carries only the piece: no loose part of it is mostly skin or khaki (his
// redrawn hero a pixel or two off, which covered the Cyber Pants at the hips and thighs before the builder's "_near" rule).
const { execFileSync } = require('child_process');
const out = execFileSync('python3', ['-c', `
import numpy as np
from PIL import Image
from scipy import ndimage
o = np.asarray(Image.open('assets/characters/looks/cyber-chest/overlay.png').convert('RGBA')).astype(int)
a = o[..., 3] > 0; warm = (o[..., 0] - o[..., 2]) > 30
lab, n = ndimage.label(a); bad = []
for i in range(1, n + 1):
    p = lab == i
    if p.sum() >= 30 and warm[p].mean() > 0.6:
        ys, xs = np.nonzero(p); bad.append((int(ys.min()) // 256, int(xs.min()) // 256, int(p.sum())))
print(bad)
`], { cwd: require('path').join(__dirname, '..') }).toString().trim();
if (out !== '[]') { console.error('chest-look: loose skin or khaki parts (row, col, px):', out); process.exit(1); }
console.log('chest-look: ok');

'use strict';
// Round 786: ChatGPT uploads the gear picture he generated as it is (gen-<n>.png: any size, shaded magenta background) and the
// builder lines each frame up with the game's (tools/sheet_register.py), so he never pastes onto the input sheet (Round 785: a
// paste let the old khaki show through). Checked on his own front pants: frames scaled 1.27x onto a shaded background at odd
// offsets line up again (scale, small error) and give the same piece as the frames drawn in place (nothing is pasted onto the input, so it can't show through).
const assert = require('assert'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const r = spawnSync('python3', ['-c', `
import sys, json; sys.path.insert(0, 'tools')
import numpy as np
from PIL import Image
from sheet_register import register, split
from build_sheet_look import piece, piece_lined, cells
ins = cells('tools/gear-sheets/cyber-pants/in-1.png'); outs = cells('tools/gear-sheets/cyber-pants/out-1.png')
s = 1.27; W, H = int(384 * s) + 40, int(512 * s) + 50
sheet = np.zeros((2 * H, 3 * W, 3), int)
for y in range(2 * H): sheet[y] = (255 - y // 12, 0, 255 - y // 12)  # a shaded background, as the generator makes
for i, o in enumerate(outs):
    big = np.asarray(Image.fromarray(o.astype(np.uint8)).resize((int(384 * s), int(512 * s)), Image.LANCZOS)).astype(int)
    m = ~((big[..., 0] > 200) & (big[..., 1] < 80) & (big[..., 2] > 200))
    oy, ox = (i // 3) * H + 10 + 7 * (i % 3), (i % 3) * W + 13 + 5 * (i // 3)
    sheet[oy:oy + big.shape[0], ox:ox + big.shape[1]][m] = big[m]
res = []
for g, b, o in zip(split(sheet.astype(np.uint8), 6), ins, outs):
    lined, err, sc, dy, dx = register(g, b)
    a, p = piece(o, b), piece_lined(lined, b, [200, 512])
    iou = (a & p).sum() / max(1, (a | p).sum())
    res.append(dict(err=round(float(err), 2), scale=round(float(sc), 3), iou=round(float(iou), 3)))
print(json.dumps(res))
`], { cwd: ROOT, encoding: 'utf8' });
assert.strictEqual(r.status, 0, r.stderr);
const res = JSON.parse(r.stdout.trim().split('\n').pop());
for (const [i, f] of res.entries()) {
  assert(Math.abs(f.scale - 1 / 1.27) < 0.01, `frame ${i + 1}: scale ${f.scale}`);
  assert(f.err < 6, `frame ${i + 1}: lines up badly (${f.err})`);
  assert(f.iou > 0.85, `frame ${i + 1}: piece differs from the one drawn in place (IoU ${f.iou})`);
}
console.log('sheet-register: ok', JSON.stringify(res));

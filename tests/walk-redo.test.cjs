// Round 753: the hero's walk redrawn one view at a time (tools/build_walk_redo.py). The reference sheets ChatGPT edits are
// 1536x1024 (eight 384x512 frames), and every redrawn sheet handed back is the same size and fills all eight frames.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
const out = execFileSync('python3', ['-c', `
import sys, os, json
sys.path.insert(0, 'tools')
import numpy as np
from PIL import Image
import build_walk_redo as w
res = {}
for v in w.VIEWS:
    for kind in ('in', 'out'):
        p = os.path.join(w.DIR, f'{kind}-{v}.png')
        if not os.path.exists(p):
            continue
        im = np.asarray(Image.open(p).convert('RGB')).astype(int)
        fg = (abs(im - [255, 0, 255]).sum(-1) > 120)
        cells = [int(fg[(i // 4) * 512:(i // 4) * 512 + 512, (i % 4) * 384:(i % 4) * 384 + 384].sum()) for i in range(8)]
        edge = int(fg[:, ::384].sum() + fg[::512, :].sum())
        res[f'{kind}-{v}'] = {'size': list(im.shape[1::-1]), 'cells': cells}
print(json.dumps(res))
`], { cwd: root }).toString();
const res = JSON.parse(out);
for (const v of ['front', 'left', 'back']) assert.ok(res['in-' + v], 'missing in-' + v + '.png');
for (const [k, r] of Object.entries(res)) {
  assert.deepStrictEqual(r.size, [1536, 1024], k + ' size');
  r.cells.forEach((n, i) => assert.ok(n > 20000, `${k} frame ${i + 1} is empty (${n} px)`));
}
console.log('walk redo sheets ok:', Object.keys(res).join(', '));
// Round 765: a redrawn idle frame (out-<view>-idle.png) and its reference are one 384x512 cell.
{
  const dir = path.join(root, 'tools', 'hero-sheets', 'walk753');
  const sizes = JSON.parse(execFileSync('python3', ['-c', `
import os, json
from PIL import Image
d = ${JSON.stringify(dir)}
print(json.dumps({f: Image.open(os.path.join(d, f)).size for f in os.listdir(d) if f.endswith('-idle.png')}))
`]).toString());
  assert.ok(sizes['in-back-idle.png'] && sizes['ref-front-idle.png'], 'idle references exist');
  for (const [f, s] of Object.entries(sizes)) assert.deepStrictEqual(s, [384, 512], f + ' size');
}
console.log('walk-redo idle frames ok');

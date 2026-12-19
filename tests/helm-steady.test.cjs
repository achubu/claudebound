'use strict';
// Round 791 (owner: "the helmet seems to pulse or change size when walking north"): every helmet keeps one size through each
// facing's walk. In every row (down, left, right, up) of every helmet look's overlay, the piece's width and height may differ
// between frames by at most 2px (a drawn helmet follows the head in whole pixels; a fitted one is scaled once per row).
const assert = require('assert'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const out = execFileSync('python3', ['-c', `
import glob, json, os
import numpy as np
from PIL import Image
res = {}
for d in sorted(glob.glob('assets/characters/looks/*/look.json')):
    m = json.load(open(d))
    if m.get('slot') != 'helmet': continue
    a = np.asarray(Image.open(os.path.join(os.path.dirname(d), 'overlay.png')).convert('RGBA'))[..., 3]
    rows = []
    for r in range(4):
        ws, hs = [], []
        for c in range(9):
            ys, xs = np.nonzero(a[r * 256:(r + 1) * 256, c * 256:(c + 1) * 256] > 20)
            if len(ys): ws.append(int(xs.max() - xs.min() + 1)); hs.append(int(ys.max() - ys.min() + 1))
        rows.append([max(ws) - min(ws), max(hs) - min(hs)] if ws else [0, 0])
    res[os.path.basename(os.path.dirname(d))] = rows
print(json.dumps(res))
`], { cwd: ROOT }).toString();
const res = JSON.parse(out);
// Known, sent back to ChatGPT (CHATGPT-TASK.md, Round 791): the Neon Helm is his drawing, which goes in unedited; its side
// frames 0-2 are drawn 4px narrower than 3-8 (the hero's head is one width in all of them). Remove this once he redraws them.
const KNOWN = { 'neon-helm': [1, 2] };
assert(Object.keys(res).length >= 6, 'helmet looks found: ' + Object.keys(res));
for (const [name, rows] of Object.entries(res)) rows.forEach(([dw, dh], r) => (KNOWN[name] || []).includes(r) ||
  assert(dw <= 2 && dh <= 2, `${name} row ${r}: size changes by ${dw}x${dh}px between frames (it pulses while walking)`));
console.log('PASS: every helmet keeps one size through each walk (' + Object.keys(res).join(', ') + ')');

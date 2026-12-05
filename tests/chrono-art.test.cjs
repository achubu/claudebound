'use strict';
// Round 669: the Chronospire's generator art (assets/environment/chronospire-gen/props) is complete for each slot it has, every
// picture is a trimmed cut-out (see-through corners) with no leftover keying green, and no picture is a copy of another.
const assert = require('assert'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '../assets/environment/chronospire-gen/props');
const want = { landmark: 4, car: 2, tree: 2, cargo: 8, clutter: 9, lamp: 1, 'sign-traffic': 1, 'traffic-light': 1, 'prop-vent': 1, 'prop-chimney': 1, 'prop-gear': 1, 'prop-vane': 1 };
for (const q of ['market', 'homes', 'foundry', 'observatory']) { want['building-' + q] = 8; want['parkpic-' + q] = 2; want['ruinpic-' + q] = 1; }
const files = [];
for (const [slot, n] of Object.entries(want)) {
  const dir = path.join(root, slot); assert(fs.existsSync(dir), slot + ' exists');
  const fs_ = fs.readdirSync(dir).filter(f => f.endsWith('.webp')); assert(fs_.length >= n, slot + ' has at least ' + n + ' pictures (' + fs_.length + ')');
  for (const f of fs_) files.push(path.join(dir, f));
}
const out = execFileSync('python3', ['-c', `
import sys, numpy as np
from PIL import Image
for f in sys.argv[1:]:
    a = np.asarray(Image.open(f).convert('RGBA')).astype(int); al = a[..., 3]
    green = ((a[..., 1] - np.maximum(a[..., 0], a[..., 2]) > 40) & (al > 200)).sum()
    corners = max(al[0, 0], al[0, -1], al[-1, 0], al[-1, -1])
    print(f, green, corners, al.shape[0], al.shape[1])
`, ...files]).toString().trim().split('\n');
const seen = new Set();
for (const line of out) {
  const [f, green, corner] = line.split(' '); const name = path.relative(root, f);
  assert(+green < 40, name + ' has no keying green left (' + green + ' px)');
  if (!name.startsWith('parkpic-')) assert(+corner < 128, name + ' is a cut-out (see-through corners)'); // a garden is a rectangle
  const b = fs.readFileSync(f).toString('base64'); assert(!seen.has(b), name + ' is not a copy'); seen.add(b);
}
console.log('PASS Chronospire art: ' + files.length + ' pictures in ' + Object.keys(want).length + ' slots, clean cut-outs');

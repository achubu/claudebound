// Round 917 (owner: "you cut some of the character off when adding the helmet"): a helmet look's erase.png may clear the hero
// only where the helmet is drawn or above its bottom edge (hair it hides); never a strip of his shoulders or neck below it.
const { execFileSync } = require('child_process');
const path = require('path');
const out = execFileSync('python3', ['-c', `
import json, os, numpy as np
from PIL import Image
R = ${JSON.stringify(path.join(__dirname, '..'))}
hero = np.array(Image.open(os.path.join(R, 'assets/characters/protagonist-walk9.png')).convert('RGBA'))[..., 3] > 20
bad = []
d = os.path.join(R, 'assets/characters/looks')
for look in sorted(os.listdir(d)):
    mp = os.path.join(d, look, 'look.json'); ep = os.path.join(d, look, 'erase.png')
    if not os.path.exists(mp) or not os.path.exists(ep) or json.load(open(mp)).get('slot') != 'helmet': continue
    ov = np.array(Image.open(os.path.join(d, look, 'overlay.png')).convert('RGBA'))[..., 3] > 20
    er = np.array(Image.open(ep).convert('RGBA'))[..., 3] > 0
    gap = er & ~ov & hero
    for r in range(4):
        for c in range(9):
            o = ov[r*256:(r+1)*256, c*256:(c+1)*256]
            if not o.any(): continue
            bot = np.nonzero(o.any(1))[0].max()
            n = int(gap[r*256:(r+1)*256, c*256:(c+1)*256][bot - 1:].sum())
            if n > 3: bad.append(f'{look} row {r} col {c}: {n}px of the hero erased below the helmet')
print('\\n'.join(bad))
`]).toString().trim();
if (out) { console.error(out); process.exit(1); }
console.log('helmets erase nothing of the hero below them');

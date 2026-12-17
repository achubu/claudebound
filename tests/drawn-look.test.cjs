// Round 752: a look ChatGPT drew on every frame (tools/build_drawn_look.py; the Neon Helm first) has a piece in all 36 cells and an
// erase picture that only clears the hero's own pixels (what the piece hides), and the registry lists both.
const { execFileSync } = require('child_process');
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
const out = execFileSync('python3', ['-c', `
import json, numpy as np
from PIL import Image
bad = []
for look in ['neon-helm']:
    d = 'assets/characters/looks/' + look + '/'
    m = json.load(open(d + 'look.json'))
    if not m.get('drawn'): bad.append(look + ': not marked drawn')
    o = np.asarray(Image.open(d + 'overlay.png').convert('RGBA'))[..., 3]
    e = np.asarray(Image.open(d + 'erase.png').convert('RGBA'))[..., 3]
    h = np.asarray(Image.open('assets/characters/protagonist-walk9.png').convert('RGBA'))[..., 3]
    for r in range(4):
        for c in range(9):
            sl = (slice(r*256, r*256+256), slice(c*256, c*256+256))
            if (o[sl] > 128).sum() < 500: bad.append(f'{look} {r},{c}: no piece')
    # Round 769: the piece follows the head when a frame is redrawn (the side walk's frames 4-6 rose 6px): along each row the
    # helmet's top keeps within 3px of the same height over the hero's
    for r in range(4):
        d = []
        for c in range(9):
            sl = (slice(r*256, r*256+256), slice(c*256, c*256+256))
            d.append(int(np.where((o[sl] > 128).sum(1) > 2)[0][0]) - int(np.where((h[sl] > 0).sum(1) > 2)[0][0]))
        if max(d) - min(d) > 3: bad.append(f'{look} row {r}: the piece does not follow the head {d}')
    stray = ((e > 0) & (h == 0)).sum()
    if stray > 0.05 * max(1, (e > 0).sum()): bad.append(f'{look}: erase reaches past the hero ({stray} px)')
print(json.dumps(bad))
`], { cwd: root, encoding: 'utf8' });
const bad = JSON.parse(out);
const reg = fs.readFileSync(path.join(root, 'assets/hero-wear-looks.js'), 'utf8');
if (!/"neon-helm"[\s\S]*?"erase": "assets\/characters\/looks\/neon-helm\/erase.png"/.test(reg)) bad.push('registry has no erase for neon-helm');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('drawn looks ok');

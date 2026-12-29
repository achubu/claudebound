// Round 779 (owner: "review all of your code that involves gear to make sure this can't happen again"): boots, pants, chest,
// gloves and belts cut for an earlier hero were still drawn on the redrawn one. Every worn look now carries the hero sheet it was
// fitted to (look.json "hero"); one fitted to another sheet is left out of the game and fails the check.
const assert = require('assert'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const py = code => spawnSync('python3', ['-c', code], { cwd: ROOT, encoding: 'utf8' });
const r = py(`
import sys, os, json, shutil, tempfile, io, contextlib
sys.path.insert(0, 'tools')
import hero_look_add as h
looks = h.read_looks()
# every look in the game is fitted to today's hero sheet
print('UNSTAMPED', [n for n, m in looks.items() if not h.fitted(m, n)])
# a look fitted to another sheet: left out of the registry and reported by --check
tmp = tempfile.mkdtemp(); shutil.copytree(h.LOOKS, tmp, dirs_exist_ok=True)
m = json.load(open(os.path.join(tmp, 'cyber-boots', 'look.json'))); m['heroArea'] = 'not-this-hero'
json.dump(m, open(os.path.join(tmp, 'cyber-boots', 'look.json'), 'w'))
h.LOOKS = tmp; h.REGISTRY = os.path.join(tmp, 'reg.js'); h.rebuild()
print('IN_REGISTRY', '"cyber-boots": {' in open(h.REGISTRY).read())
buf = io.StringIO()
with contextlib.redirect_stdout(buf): bad = h.check()
print('CHECK', bad, 'the hero was redrawn where it sits' in buf.getvalue())
# Round 863: the fingerprint covers only where a look sits. Redraw the feet of two left-facing walk frames (row 1, columns 4 and 8):
# only the leg pieces need refitting; the helmets, chest, belt and gloves stay fitted. A hero redrawn all over unfits everything.
from PIL import Image
import numpy as np
h.LOOKS = os.path.join(os.getcwd(), 'assets/characters/looks')
hero = np.asarray(Image.open(h.HERO).convert('RGBA')).copy(); orig = h.HERO
for c in (4, 8):
    cell = hero[256:512, c * 256:(c + 1) * 256]; feet = cell[200:256]; feet[..., :3] = 255 - feet[..., :3]
p2 = os.path.join(tmp, 'hero-feet.png'); Image.fromarray(hero).save(p2); h.HERO = p2
print('FEET', sorted(n for n, m in h.read_looks().items() if not h.fitted(m, n)))
whole = np.roll(np.asarray(Image.open(orig).convert('RGBA')), 3, axis=0)
p3 = os.path.join(tmp, 'hero-moved.png'); Image.fromarray(whole).save(p3); h.HERO = p3
print('MOVED', len([n for n, m in h.read_looks().items() if not h.fitted(m, n)]), len(h.read_looks()))
`);
assert.equal(r.status, 0, r.stderr);
assert(/UNSTAMPED \[\]/.test(r.stdout), 'every worn look is fitted to today\'s hero sheet: ' + r.stdout);
assert(/IN_REGISTRY False/.test(r.stdout), 'a look fitted to another hero sheet is not drawn');
assert(/CHECK [1-9]\d* True/.test(r.stdout), 'and the check names it');
const feet = JSON.parse(r.stdout.match(/FEET (.*)/)[1].replace(/'/g, '"'));
assert.deepStrictEqual(feet, ['cyber-boots', 'cyber-pants', 'cyber-pants-booted', 'voidsteel-pants'] /* Round 904: the Voidsteel legs reach the side rows too */, 'redrawing two frames\' feet unfits only the leg pieces: ' + feet);
const mv = r.stdout.match(/MOVED (\d+) (\d+)/); assert(mv && mv[1] === mv[2], 'a hero redrawn all over unfits every look (' + (mv && mv.slice(1)) + ')');
console.log('look-stamp: ok (two frames\' feet redrawn: ' + feet.join(', ') + ' need refitting; ' + mv[1] + '/' + mv[2] + ' when the whole hero moves)');

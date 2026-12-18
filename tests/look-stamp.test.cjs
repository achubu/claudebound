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
print('UNSTAMPED', [n for n, m in looks.items() if not h.fitted(m)])
# a look fitted to another sheet: left out of the registry and reported by --check
tmp = tempfile.mkdtemp(); shutil.copytree(h.LOOKS, tmp, dirs_exist_ok=True)
m = json.load(open(os.path.join(tmp, 'cyber-boots', 'look.json'))); m['hero'] = 'not-this-hero'
json.dump(m, open(os.path.join(tmp, 'cyber-boots', 'look.json'), 'w'))
h.LOOKS = tmp; h.REGISTRY = os.path.join(tmp, 'reg.js'); h.rebuild()
print('IN_REGISTRY', '"cyber-boots": {' in open(h.REGISTRY).read())
buf = io.StringIO()
with contextlib.redirect_stdout(buf): bad = h.check()
print('CHECK', bad, 'another hero sheet' in buf.getvalue())
`);
assert.equal(r.status, 0, r.stderr);
assert(/UNSTAMPED \[\]/.test(r.stdout), 'every worn look is fitted to today\'s hero sheet: ' + r.stdout);
assert(/IN_REGISTRY False/.test(r.stdout), 'a look fitted to another hero sheet is not drawn');
assert(/CHECK [1-9]\d* True/.test(r.stdout), 'and the check names it');
console.log('look-stamp: ok');

// Round 696: tools/base_hero_check.py passes today's hero and fails one moved 6px down.
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const assert = require('assert');
const cwd = path.join(__dirname, '..'), tool = path.join(cwd, 'tools', 'base_hero_check.py');
const ORIG = 'unused assets/characters/protagonist-walk9-r695.png';
execFileSync('python3', [tool, ORIG], { cwd });
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'basehero-')), 'moved.png');
execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open('${ORIG}'); out = Image.new('RGBA', im.size); out.paste(im, (0, 6)); out.save('${tmp}')`], { cwd });
let failed = false;
try { execFileSync('python3', [tool, tmp], { cwd, stdio: 'pipe' }); } catch (e) { failed = /head top/.test(String(e.stdout)); }
assert(failed, 'a moved hero must fail');
// Round 731 (owner: "put the clean 36 frame main character back in"): the game draws the original hero again; the Round 698
// sheet (the simple hero with the gauntlet, tools/build_base_hero.py) is kept in unused assets/, and the simple hero still keeps
// the original's poses.
execFileSync('python3', [tool, 'assets/characters/protagonist-walk9-simple.png'], { cwd });
assert(fs.existsSync(path.join(cwd, 'unused assets/characters/protagonist-walk9-r709.png')), 'the Round 698-709 sheet is kept');
// Round 734: the game draws ChatGPT's new base hero (tools/build_new_base_hero.py from tools/hero-sheets/r712/out-*.png). It keeps
// the original's poses in every frame (Round 735: task 6's back frames are in, no stand-ins). The builder must reproduce the committed sheet.
let report = '';
try { execFileSync('python3', [tool, 'assets/characters/protagonist-walk9.png'], { cwd, stdio: 'pipe' }); }
catch (e) { report = String(e.stdout); }
// Round 757: the front walk (frames 2-9) is ChatGPT's redraw (tools/hero-sheets/walk753/out-front.png): its arms and legs
// alternate as a person's do, so its silhouette and centre may differ from the original; its head may not move.
// Round 762: the left walk (frames 11-18) and its mirror, the right walk (20-27), are ChatGPT's redraw too.
// Round 770: the back row (28-36: standing and walking away) is ChatGPT's redraw to match the front.
const redrawn = n => (n >= 2 && n <= 9) || (n >= 11 && n <= 18) || (n >= 20 && n <= 27) || (n >= 28 && n <= 36);
// Round 769: the original dipped its head 5-7px in side frames 4-6 (a limp); ChatGPT's redraw keeps it level, so in the redrawn
// walks the head is held to its own row (steady within 4px, a step's natural bob), not to the original's height.
const lines = report.split('\n').filter(l => { const m = /frame (\d+):/.exec(l); return !(m && redrawn(+m[1])); });
const tops = JSON.parse(execFileSync('python3', ['-c', `
import json, numpy as np
from PIL import Image
a = np.asarray(Image.open('assets/characters/protagonist-walk9.png'))[..., 3] > 0
print(json.dumps([[int(np.where(a[r*256:r*256+256, c*256:c*256+256].sum(1) > 2)[0][0]) for c in range(1, 9)] for r in range(4)]))`], { cwd }).toString());
tops.forEach((row, r) => assert(Math.max(...row) - Math.min(...row) <= 4, 'the head stays level along walk row ' + r + ': ' + row));
report = lines.join('\n');
const bad = [...report.matchAll(/frame (\d+):/g)].map(m => +m[1]);
// Round 743: the walking-away frames (28-36) swing the left arm the original held still (ARM_REDRAW), so only their outline may differ.
assert(bad.every(n => n >= 28 && n <= 36), 'every frame keeps the original pose: ' + bad);
// Round 735: the back frames 28-30 are slimmer where the gauntlet and pouch were, but no head, foot or centre moves anywhere
// Round 758 (owner: keep every pixel ChatGPT drew): the soft edge pixels kept now move a back walk frame's measured centre by up to 3px.
assert(!/head top|lowest foot|centre moved ([4-9]|\d\d)/.test(report), report);
const rebuilt = path.join(path.dirname(tmp), 'rebuilt.png');
execFileSync('python3', ['tools/build_new_base_hero.py', rebuilt], { cwd });
const same = execFileSync('python3', ['-c', `
import numpy as np
from PIL import Image
a, b = (np.asarray(Image.open(p).convert('RGBA')) for p in ('assets/characters/protagonist-walk9.png', '${rebuilt}'))
print(int(a.shape == b.shape and (a == b).all()))`], { cwd }).toString().trim();
assert.strictEqual(same, '1', 'the game sheet is what tools/build_new_base_hero.py builds');
console.log('base-hero-check ok');

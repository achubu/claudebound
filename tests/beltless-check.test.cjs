// Round 693: tools/beltless_check.py passes today's hero and fails a sheet changed outside the belt band.
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const assert = require('assert');
const tool = path.join(__dirname, '..', 'tools', 'beltless_check.py');
const cwd = path.join(__dirname, '..');
execFileSync('python3', [tool, 'assets/characters/protagonist-walk9.png'], { cwd });
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'beltless-')), 'bad.png');
execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open('assets/characters/protagonist-walk9.png').convert('RGBA')
im.putpixel((128, 30), (255, 0, 0, 255))  # frame 1's head: outside the band
im.save('${tmp}')`], { cwd });
let failed = false;
try { execFileSync('python3', [tool, tmp], { cwd, stdio: 'pipe' }); } catch (e) { failed = /frame 1:/.test(String(e.stdout)); }
assert(failed, 'a change outside the belt band must fail');
console.log('beltless-check ok');

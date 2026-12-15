// Round 696: tools/base_hero_check.py passes today's hero and fails one moved 6px down.
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const assert = require('assert');
const cwd = path.join(__dirname, '..'), tool = path.join(cwd, 'tools', 'base_hero_check.py');
execFileSync('python3', [tool, 'assets/characters/protagonist-walk9.png'], { cwd });
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'basehero-')), 'moved.png');
execFileSync('python3', ['-c', `
from PIL import Image
im = Image.open('assets/characters/protagonist-walk9.png'); out = Image.new('RGBA', im.size); out.paste(im, (0, 6)); out.save('${tmp}')`], { cwd });
let failed = false;
try { execFileSync('python3', [tool, tmp], { cwd, stdio: 'pipe' }); } catch (e) { failed = /head top/.test(String(e.stdout)); }
assert(failed, 'a moved hero must fail');
// Round 731 (owner: "put the clean 36 frame main character back in"): the game draws the original hero again; the Round 698
// sheet (the simple hero with the gauntlet, tools/build_base_hero.py) is kept in unused assets/, and the simple hero still keeps
// the original's poses.
execFileSync('python3', [tool, 'assets/characters/protagonist-walk9-simple.png'], { cwd });
assert(fs.existsSync(path.join(cwd, 'unused assets/characters/protagonist-walk9-r709.png')), 'the Round 698-709 sheet is kept');
console.log('base-hero-check ok');

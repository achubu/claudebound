// Round 851: painted top-bar icons (assets/ui-icons.js), one switch to roll back.
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), src = fs.readFileSync(path.join(root, 'assets/ui-icons.js'), 'utf8');
assert(/const UI_ICONS = (true|false);/.test(src), 'one switch, UI_ICONS');
for (const n of ['map', 'deck', 'character', 'gear', 'quests', 'menu']) {
  const f = path.join(root, 'assets/ui/topbar', n + '.webp'); assert(fs.existsSync(f), n + ' icon');
  assert(fs.statSync(f).size < 12000, n + ': an icon stays small');
}
assert(fs.readFileSync(path.join(root, 'index.html'), 'utf8').includes('assets/ui-icons.js'), 'loaded by the game');
console.log('ui-icons: ok');

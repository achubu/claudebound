// Round 744 (owner: "I saw some uncut green background in our graphics ... on a building in Solaris"):
// no cut-out picture keeps a pocket of the generators' flat key green. Fix one with
// `python3 tools/clear_key_green.py <file>`; a picture whose bright green is meant goes in KEEP there.
const { execFileSync } = require('child_process');
const path = require('path');
const root = path.join(__dirname, '..');
const dirs = ['assets/environment', 'assets/items', 'assets/monsters'];
try {
  execFileSync('python3', ['tools/clear_key_green.py', '--check', ...dirs], { cwd: root, stdio: 'pipe' });
} catch (e) {
  console.error('Pictures with leftover key green:\n' + String(e.stdout || '') + String(e.stderr || ''));
  process.exit(1);
}
console.log('key green ok');

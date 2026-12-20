// Round 817 (owner: "some of the buildings didn't get the background cut properly"): no building, ruin or park picture
// has a see-through hole shut inside it (key colour painted inside a building and cut out, so the road showed through),
// and Elaris's pictures (cut from magenta sheets) keep no purple cast on their dark outlines.
// Fix with `python3 tools/fill_key_holes.py <file>` (no file: every such picture).
const { execFileSync } = require('child_process');
const path = require('path');
try {
  execFileSync('python3', ['tools/fill_key_holes.py', '--check'], { cwd: path.join(__dirname, '..'), stdio: 'pipe' });
} catch (e) {
  console.error('Pictures with see-through holes or a purple outline:\n' + String(e.stdout || '') + String(e.stderr || ''));
  process.exit(1);
}
console.log('key holes ok');

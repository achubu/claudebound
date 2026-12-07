// Round 678: the game loads creature sheets as WebP copies; every PNG sheet has one in step with it (tools/sprite_webp.py).
const assert = require('assert'), { spawnSync } = require('child_process'), path = require('path');
const r = spawnSync('python3', ['tools/sprite_webp.py', '--check'], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
assert.strictEqual(r.status, 0, 'run python3 tools/sprite_webp.py after adding or re-cutting a sheet:\n' + r.stdout + r.stderr);
process.env.HARNESS_ONLY = '1';
const { run } = require('./expansion.test.cjs');
assert(/\.webp\?v=/.test(run(`wildlifeSheetUrl('sky/zenith-roc')`)), 'creature sheets load as WebP');
console.log('sprite-webp ok');

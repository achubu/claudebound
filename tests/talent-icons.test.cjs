// Round 678: every talent with its own icon has the file, and every icon file is a listed talent's.
process.env.HARNESS_ONLY = '1';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`JSON.stringify({ icons: TALENT_ICONS, ids: Object.values(TALENT_BRANCHES).flatMap(b => (b.nodes || []).map(n => n.id)), art: TALENT_ICONS.map(id => talentArt(id)), shared: talentArt('__none__') })`));
const dir = path.join(__dirname, '..', 'assets/talents/icons');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort();
assert.deepStrictEqual([...r.icons].sort(), files, 'TALENT_ICONS lists exactly the icon files');
for (const id of r.icons) assert(r.ids.includes(id), id + ' is a talent');
r.icons.forEach((id, i) => assert.strictEqual(r.art[i], 'assets/talents/icons/' + id + '.webp?v=678', id + ' draws its own icon'));
assert(/^assets\/talents\//.test(r.shared), 'a talent without an icon keeps its shared picture');
console.log('talent-icons ok:', r.icons.length, 'of', r.ids.length, 'talents have their own icon');

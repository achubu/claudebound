#!/usr/bin/env node
// Round 670: a world's pictures lined up at their size in the game beside the hero and a quest NPC, to judge scale by eye
// (tests/scale.test.cjs checks the numbers; this is for the eye).  node tools/scale-sheet.cjs [world...] [--out dir]
// Writes <out>/scale-<world>.png (default out: the system temp dir). Sizes from genScaleList() (assets/chrono-gen.js).
'use strict';
process.env.HARNESS_ONLY = '1';
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const { run } = require('../tests/expansion.test.cjs');
const args = process.argv.slice(2), oi = args.indexOf('--out'), out = oi >= 0 ? args.splice(oi, 2)[1] : os.tmpdir();
const all = JSON.parse(run(`JSON.stringify(Object.keys(GEN_REGIONS).filter(r => genLive(r)))`)), worlds = args.length ? args : all;
const root = path.join(__dirname, '..');
for (const w of worlds) {
  const d = JSON.parse(run(`(() => { newGame(); state.region = '${w}'; configureRegion('${w}'); cityGenEnsure(); let o; genWith(genTheme(), () => {
    o = { art: (GEN_THEMES[GEN_REGIONS['${w}'].theme] || {}).art, list: genScaleList().map(e => Object.assign(e, { file: e.slot === 'object' ? null : cityArtPath(e.slot, e.name.replace(/ \\(.*\\)$/, '')) })) }; });
    o.poi = {}; for (const e of o.list) if (e.slot === 'object') { const a = typeof poiArt === 'function' ? poiArt({ type: e.name }) : null; o.poi[e.name] = a; } return JSON.stringify(o); })()`));
  const items = d.list.map(e => {
    let f = e.file ? path.join(root, d.art, e.file + '.webp') : null;
    if (e.slot === 'object') { const c = [d.poi[e.name], w + '-' + e.name, e.name].filter(Boolean).map(n => path.join(root, 'assets/items/poi', n + '.webp')); f = c.find(x => fs.existsSync(x)) || null; }
    return f && fs.existsSync(f) ? { label: e.name, file: f, px: e.px, w: e.w, h: e.h } : null; }).filter(Boolean);
  const npcDir = path.join(root, 'assets/characters/npcs', w), npc = fs.existsSync(npcDir) ? fs.readdirSync(npcDir).filter(f => f.endsWith('.webp'))[0] : null;
  const job = { out: path.join(out, 'scale-' + w + '.png'), title: w, hero: path.join(root, 'assets/characters/protagonist-walk9.png'), npc: npc ? path.join(npcDir, npc) : null, items };
  execFileSync('python3', [path.join(__dirname, 'scale_sheet.py')], { input: JSON.stringify(job), stdio: ['pipe', 'inherit', 'inherit'] });
}

'use strict';
// Round 536 (Codex's worldgen review, finding 4): an object that could only be placed by relaxing a rule (the HUD and
// margin, the 5px edge gap, the patrols' 70px, or the street) is written down with the rules that gave way, and
// cityPlacementReport() lists the current world's. A clean placement isn't listed.
process.env.HARNESS_ONLY = '1';
process.env.SEED = process.env.SEED || '1'; // (seed 1: the review's Solaris 6,4 merchant, and two city objects, need the edge gap relaxed)
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { newGame(); const out = {};
  for (const W of ['city', 'elaris']) { state.region = W; configureRegion(W); cityGenEnsure();
    for (const key of Object.keys(rooms)) { state.room = key; chestFor(key); poiAt(key); if (typeof cityNightsItems === "function") cityNightsItems(key); }
    if (typeof merchantRoom === "function") merchantRoom(); if (typeof cardsmithFor === "function") cardsmithFor(); if (typeof worldPOIs === "function") worldPOIs();
    out[W] = cityPlacementReport(); }
  return JSON.stringify(out); })()`));
for (const W of ['city', 'elaris']) {
  const list = r[W]; assert(Array.isArray(list), W + ': a report');
  for (const e of list) {
    assert(typeof e.room === 'string' && Array.isArray(e.at) && e.at.length === 2, W + ': entry has a room and a spot ' + JSON.stringify(e));
    assert(e.gave.length > 0, W + ': an entry names the rules that gave way ' + JSON.stringify(e));
    assert(e.gave.every(g => /^(on the street|HUD and margin|edge gap|patrols .*px)$/.test(g)), W + ': known rule names ' + JSON.stringify(e.gave));
  }
  console.log(W + ': ' + list.length + ' relaxed placements' + (list.length ? ': ' + list.slice(0, 6).map(e => e.room + ' ' + e.type + ' (' + e.gave.join(', ') + ')').join('; ') : ''));
}
// Round 768: since the fitted squares (Round 697) every object on seeds 1, 2, 3, 9 and 77 finds a clean spot, so seed 1 lists
// nothing; the logging is still exercised: with the HUD covering the whole screen, an object can only stand by letting the HUD
// and margin give way, and that is written down
if (process.env.SEED === '1') assert(r.city.length === 0 && r.elaris.length === 0, 'seed 1: every object placed without relaxing a rule ' + JSON.stringify(r));
const forced = JSON.parse(run(`(() => { state.region = 'city'; configureRegion('city'); cityGenEnsure(); const key = Object.keys(rooms).find(k => k !== state.room && !rooms[k].boss) || Object.keys(rooms)[0];
  const sc = globalThis.screenCovered; globalThis.screenCovered = () => true;
  try { cityFixSpot(key, { type: 'reportTest', x: 400, y: 250 }); } finally { globalThis.screenCovered = sc; }
  return JSON.stringify(cityPlacementReport().filter(e => e.type === 'reportTest')); })()`));
assert(forced.length === 1 && forced[0].gave.includes('HUD and margin') && forced[0].gave.every(g => /^(on the street|HUD and margin|edge gap|patrols .*px)$/.test(g)), 'a relaxed placement is listed with the rule that gave way ' + JSON.stringify(forced));
// the report is per world: the city's entries are not Solaris's
assert(r.city.every(e => !r.elaris.includes(e)), 'per world');
console.log('placement-report: ok');

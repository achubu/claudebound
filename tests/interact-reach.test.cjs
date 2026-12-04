'use strict';
// Round 640 (owner: "make the area consistent as to where you can interact with each object"): every object opens when the
// hero's body comes within INTERACT_GAP px of the object's picture, the same gap from every side and for every kind.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = { kinds: {} };
  newGame(); configureRegion('city'); state.region = 'city';
  const kinds = ['chest', 'relic', 'merchant', 'cardsmith', 'npc', 'lore', 'vault', 'nexus'];
  for (const k of kinds) { const obj = { x: 400, y: 250, type: k }, b = interactBox(obj, k), res = {};
    // walk in from each side along a straight line and note the gap between the hero's body and the picture when it opens
    for (const [dir, step] of [['w', [-1, 0]], ['e', [1, 0]], ['n', [0, -1]], ['s', [0, 1]]]) {
      let d = 200; while (d > 0 && !nearObject(obj, k, { x: 400 + step[0] * d, y: 250 + step[1] * d })) d--;
      res[dir] = Math.round(interactGap(obj, k, { x: 400 + step[0] * d, y: 250 + step[1] * d }) * 10) / 10;
      res[dir + 'Out'] = nearObject(obj, k, { x: 400 + step[0] * (d + 2), y: 250 + step[1] * (d + 2) }); }
    o.kinds[k] = res; }
  // the handlers use it: a hero just inside the gap of a chest opens it, just outside does not
  const k = Object.keys(rooms).find(k => chestFor(k)); const c = chestFor(k); state.room = k;
  const b = interactBox(c, 'chest'); state.pos = { x: b.x1 + 12 + INTERACT_GAP + 3, y: c.y }; checkWorldInteractions(); o.farOpened = state.chests.includes(c.id);
  state.pos = { x: b.x1 + 12 + INTERACT_GAP - 1, y: c.y }; checkWorldInteractions(); o.nearOpened = state.chests.includes(c.id);
  o.gap = INTERACT_GAP; return JSON.stringify(o); })()`));
for (const [k, res] of Object.entries(r.kinds)) for (const dir of ['w', 'e', 'n', 's']) {
  assert(Math.abs(res[dir] - r.gap) <= 1, k + ' opens ' + res[dir] + 'px from its picture coming from ' + dir + ' (want ' + r.gap + ')');
  assert(!res[dir + 'Out'], k + ' does not open from further away (' + dir + ')');
}
assert(!r.farOpened && r.nearOpened, 'a chest opens inside the gap and not outside it (' + JSON.stringify(r) + ')');
// Round 666 (owner: interact when you touch an object's edge): the gap is 0, and every object can be touched: somewhere the hero
// can stand, its body meets the object's picture
assert.strictEqual(r.gap, 0, 'objects open when the hero touches them');
const t = JSON.parse(run(`(() => { const out = {}; for (const w of ['city', 'wilds']) { newGame(); configureRegion(w); const bad = [];
  for (const k of Object.keys(rooms)) { state.room = k; for (const o of roomObjects(k)) { if (typeof o.x !== 'number') continue; let ok = false;
    for (let dx = -90; dx <= 90 && !ok; dx += 3) for (let dy = -110; dy <= 90 && !ok; dy += 3) { const x = o.x + dx, y = o.y + dy;
      if (!collides(x, y) && nearObject(o, o.type, { x, y })) ok = true; }
    if (!ok) bad.push(k + ' ' + (o.type || o.src)); } }
  out[w] = bad; } return JSON.stringify(out); })()`));
for (const [w, bad] of Object.entries(t)) assert.deepStrictEqual(bad, [], 'every object in ' + w + ' can be touched');
console.log('interact-reach ok (objects open on touch; every object in the city and Elaris can be touched)');

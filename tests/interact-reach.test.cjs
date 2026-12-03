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
console.log('interact-reach ok');

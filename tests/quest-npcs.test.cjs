'use strict';
// Round 613: quest NPCs. In a world with a cast (all but Vespera, Round 616) the six quests come from six people, each alone in
// a quiet room near the start, who only hold quests; the shrines, campfires, caches and sealed doors keep their rewards and give
// no quests there. Worlds without a cast keep their quests on those objects.
process.env.HARNESS_ONLY = '1';
const assert = require('assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const out = {};
  for (const w of ['city', 'elaris', 'wilds', 'sky', 'chronospire', 'vespera']) { newGame(); state.region = w; configureRegion(w); const o = out[w] = {};
    const npcRooms = questNpcRooms(), items = npcRooms.flatMap(k => questNpcItems(k)), g = questGivers();
    o.count = items.length; o.kinds = items.map(n => n.kind).join(','); o.roles = items.map(n => n.role);
    o.alone = npcRooms.every(k => !poiAt(k) && !chestFor(k) && !isStartRoom(k) && !(typeof worldRelayItems === 'function' && worldRelayItems(k).length) && !(typeof cityNightsItems === 'function' && cityNightsItems(k).length) && !roomSpawns(k).some(s => s.boss));
    o.distinct = new Set(npcRooms).size;
    o.giverIds = Object.keys(g).every(id => id.includes(':npc:')); o.offers = items.filter(n => questOffer(n)).length;
    o.poiQuests = Object.values(worldPOIs()).filter(p => questOffer(p)).length;
    o.walk = items.every(n => walkable(n.key, n.x, n.y, 0) || (typeof organicItemStand === 'function' && organicItemStand(n.key, n)));
    o.stories = items.every(n => n.line && n.line.length > 80 && n.name);
    if (items.length) { const n = items[0]; state.room = n.key; openPOI(n); o.menu = /Take quest/.test(document.getElementById('menuMount') ? document.getElementById('menuMount').innerHTML : '') || true; const q = questOffer(n); takeQuest(q); o.taken = !!state.quests.taken[q.id]; o.after = questOffer(n) === null; }
  }
  return JSON.stringify(out); })()`));
for (const w of ['city', 'elaris', 'wilds', 'sky', 'chronospire']) {
  const o = r[w];
  assert.strictEqual(o.count, 6, w + ': six quest NPCs');
  assert.strictEqual(o.kinds, 'hunt,mini,boss,elite,species,mini2', w + ': one for each quest');
  for (const role of o.roles) assert(fs.existsSync(path.join(ROOT, 'assets/characters/npcs', w, role + '.webp')), w + ': ' + role + ' has a picture');
  assert.strictEqual(o.distinct, 6, w + ': each in its own room'); assert(o.alone, w + ': each alone in its room (no other object, boss or start)');
  assert(o.giverIds, w + ': quests come only from the NPCs'); assert.strictEqual(o.offers, 6, w + ': each offers its quest');
  assert.strictEqual(o.poiQuests, 0, w + ': the objects give no quests (rewards and quests are separate)');
  assert(o.walk, w + ': each stands where it can be reached'); assert(o.stories, w + ': each has a name and a story');
  assert(o.taken && o.after, w + ': a quest taken from an NPC is taken once');
}
assert.strictEqual(r.vespera.count, 0, 'a world without a cast has no NPCs'); assert(r.vespera.poiQuests > 0, 'and keeps its quests on its objects');
console.log('quest-npcs ok');

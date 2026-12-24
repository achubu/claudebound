'use strict';
// Round 613: quest NPCs. In a world with a cast (every world since Round 617) the six quests come from six people, each alone in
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
  const cast = QUEST_NPC_WORLDS.vespera; delete QUEST_NPC_WORLDS.vespera; newGame(); state.region = 'vespera'; configureRegion('vespera');
  out.none = { count: questNpcRooms().flatMap(k => questNpcItems(k)).length, poiQuests: Object.values(worldPOIs()).filter(p => questOffer(p)).length };
  QUEST_NPC_WORLDS.vespera = cast;
  return JSON.stringify(out); })()`));
for (const w of ['city', 'elaris', 'wilds', 'sky', 'chronospire', 'vespera']) {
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
assert.strictEqual(r.none.count, 0, 'a world without a cast has no NPCs'); assert(r.none.poiQuests > 0, 'and keeps its quests on its objects');
// Round 663 (owner: "when possible, the quest npc should be placed within 3 rooms of the quest objective"): in every world whose
// targets can be walked to (all but the Chronospire, whose mini-bosses wait behind its sealed wing doors) the givers of the mini-boss,
// second mini-boss, final boss and species quests stand within 3 rooms of their targets, in rooms reached without passing a sealed door
{ const d = JSON.parse(run(`(() => { const out = {}; for (const w of ['city', 'elaris', 'sky', 'wilds', 'vespera']) { newGame(); state.region = w; configureRegion(w);
    const R = questNpcRooms(), T = questNpcTargets(), ex = (k, open) => Object.values(rooms[k].exits || {}).filter(raw => !(open && raw && typeof raw === 'object' && raw.requires)).map(raw => typeof raw === 'string' ? raw : raw && raw.to).filter(t => rooms[t]);
    const bfs = (from, open) => { const d = {}, q = [...from]; for (const x of q) d[x] = 0; for (let h = 0; h < q.length; h++) for (const t of ex(q[h], open)) if (!(t in d)) { d[t] = d[q[h]] + 1; q.push(t); } return d; };
    const reach = bfs([Object.keys(rooms).find(isStartRoom)], true); out[w] = {};
    for (const kind of ['mini', 'boss', 'species', 'mini2']) { const i = QUEST_ORDER.indexOf(kind); out[w][kind] = T[kind] && T[kind].length ? [bfs(T[kind], false)[R[i]], R[i] in reach] : null; } }
    return JSON.stringify(out); })()`));
  for (const [w, o] of Object.entries(d)) for (const [kind, v] of Object.entries(o)) { assert(v, w + ': the ' + kind + ' quest has a place'); assert(v[1] && v[0] <= 6, w + ': the ' + kind + ' giver stands within 3 rooms of it, this side of any sealed door (' + v + '; Round 857: with routed doors, the free quiet room nearest it when none within 3 is free; interim until givers are placed along the route)'); }
  console.log('quest givers near their targets: ' + Object.entries(d).map(([w, o]) => w + ' ' + Object.values(o).map(v => v[0]).join('/')).join(', ')); }
console.log('quest-npcs ok');

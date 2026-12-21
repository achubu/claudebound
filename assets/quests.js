// Round 522 (owner, with a picture: "can you do something more like this one"): the quest mark is a drawn gold "!": a chunky
// bar that narrows to the bottom with rounded ends, a hexagon dot under it, a darker gold outline and a pale highlight inside
function questMarkSVG() {
  return '<svg viewBox="0 0 40 66" width="28" height="46" aria-hidden="true"><defs><linearGradient id="qmG" x1="0" y1="0" x2="1" y2="1">'
    + '<stop offset="0" stop-color="#fff27a"/><stop offset=".55" stop-color="#ffd21f"/><stop offset="1" stop-color="#e9a800"/></linearGradient></defs>'
    + '<path d="M9 3.5 Q9 1.5 11.5 1.5 H28.5 Q31 1.5 31 3.5 L25.8 40 Q25.4 43 22.4 43 H17.6 Q14.6 43 14.2 40 Z" fill="url(#qmG)" stroke="#8a5a00" stroke-width="2.6" stroke-linejoin="round"/>'
    + '<path d="M13.5 5.5 H26.5 L22.6 36 Q22.4 37.5 21 37.5 H19 Q17.6 37.5 17.4 36 Z" fill="#fff8b8" opacity=".55"/>'
    + '<polygon points="20,48 27,52 27,60 20,64 13,60 13,52" fill="url(#qmG)" stroke="#8a5a00" stroke-width="2.6" stroke-linejoin="round"/>'
    + '<polygon points="20,51 24,53.5 24,57 20,55 16,57 16,53.5" fill="#fff8b8" opacity=".55"/></svg>';
}
'use strict';
// =====================================================================
// Round 287 (owner request): quests for XP. In each world three points of interest also hand out a quest
// (a ❗ over them until you take it): hunt 10 enemies in this world, defeat one of its mini-bosses, and
// defeat its final boss. Kills count from when you take the quest. A finished quest pays at once: XP, and for
// the mini-boss and boss quests a card from that world's pool for your collection. The Quests screen
// (nav button) lists what you are doing and what you have finished.
// =====================================================================
const QUEST_KINDS = {
  hunt: { icon: '⚔', xp: 60, need: 10 },
  mini: { icon: '⚑', xp: 80, card: 1 },
  boss: { icon: '♛', xp: 120, card: 1 },
  // Round 381 (owner: "add more quests ... kill x number of enemies, kill the mini boss, kill x number of elites, etc"):
  // three more per world, and every quest now pays one of its world's loot cards (enemy-drops.js).
  elite: { icon: '★', xp: 90, need: 3 },
  species: { icon: '🎯', xp: 70, need: 5 },
  mini2: { icon: '⚑', xp: 80, card: 1 },
  wanted: { icon: '☠', xp: 0 } // Round 347: Wanted Board contracts (city-nights.js pays them)
};
function ensureQuests(s = state) {
  if (!s) return {};
  const q = s.quests && typeof s.quests === 'object' && !Array.isArray(s.quests) ? s.quests : {};
  q.taken = q.taken && typeof q.taken === 'object' && !Array.isArray(q.taken) ? q.taken : {};
  q.done = Array.isArray(q.done) ? q.done : [];
  return s.quests = q;
}
function questWorldName(w = activeRegion) { return (typeof WORLD_NAMES !== 'undefined' && WORLD_NAMES[w]) || w; }
// The world's bosses, read from its rooms: mini-bosses first, in room order, then the final boss.
function questBosses() {
  const out = { mini: [], boss: [] };
  for (const k of Object.keys(rooms).sort()) for (const s of roomSpawns(k)) if (s.boss && enemies[s.type]) {
    const list = enemies[s.type].miniBoss ? out.mini : out.boss; if (!list.includes(s.type)) list.push(s.type);
  }
  return out;
}
// Which points of interest give which quest: three shrines, campfires or caches, picked with the journey's seed.
const QUEST_ORDER = ['hunt', 'mini', 'boss', 'elite', 'species', 'mini2']; // the first three keep their givers from before Round 381
const QUEST_GIVER_TYPES = ['shrine', 'campfire', 'cache', 'sealed'];
function questGivers(region = activeRegion) {
  const pois = Object.values(worldPOIs(region)).filter(p => QUEST_GIVER_TYPES.includes(p.type)).sort((a, b) => a.key < b.key ? -1 : 1);
  const rand = seeded(hashSeed(state.seed + region + 'quests')), order = pois.map(p => [rand(), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const out = {}; QUEST_ORDER.forEach((kind, i) => { if (order[i]) out[order[i].id] = kind; });
  return out;
}
// The species that really patrol this world (and the partners that join them): a species quest only targets one of these.
let questSpeciesCache = { key: null, set: null };
function questSpeciesHere() {
  const key = activeRegion + '|' + (state && state.seed);
  if (questSpeciesCache.key === key) return questSpeciesCache.set;
  const set = new Set();
  for (const k of Object.keys(rooms)) for (const s of roomSpawns(k)) {
    if (s.boss) continue; set.add(s.type);
    const mate = typeof pairMateFor === 'function' ? pairMateFor(k, s) : null; if (mate) set.add(mate);
  }
  questSpeciesCache = { key, set }; return set;
}
// The quest this giver would hand out now, or null (already taken, or nothing left to defeat).
function questOffer(p) {
  if (!state || !p) return null; ensureQuests();
  const kind = questGivers()[p.id]; if (!kind) return null;
  const id = activeRegion + ':' + kind, q = state.quests; if (q.taken[id] || q.done.includes(id)) return null;
  const K = QUEST_KINDS[kind], world = activeRegion;
  const loot = typeof worldLootCard === 'function' ? worldLootCard(world, QUEST_ORDER.indexOf(kind)) : null;
  if (kind === 'hunt') return { id, kind, world, need: K.need, have: 0, xp: K.xp, card: loot, text: 'Defeat ' + K.need + ' enemies in ' + questWorldName(world) };
  if (kind === 'elite') return { id, kind, world, need: K.need, have: 0, xp: K.xp, card: loot, text: 'Defeat ' + K.need + ' elite enemies (★) in ' + questWorldName(world) };
  if (kind === 'species') {
    const here = questSpeciesHere(), sp = (typeof enemyDropSpecies === 'function' ? enemyDropSpecies(world) : []).filter(t => here.has(t)); if (!sp.length) return null;
    const target = sp[hashSeed(state.seed + id) % sp.length];
    return { id, kind, world, target, need: K.need, have: 0, xp: K.xp, card: loot, text: 'Defeat ' + K.need + ' ' + enemies[target].name + (/s$/.test(enemies[target].name) ? '' : 's') };
  }
  // The first mini-boss, the second, and the world's final boss (a world may hold other bosses: the Chronospire's two).
  const B = questBosses(), last = typeof WORLD_BOSS_ROOMS !== 'undefined' && WORLD_BOSS_ROOMS[world] && WORLD_BOSS_ROOMS[world][1];
  const target = kind === 'mini2' ? (B.mini.length > 1 && !state.bosses.includes(B.mini[1]) && (state.quests.taken[world + ':mini'] || {}).target !== B.mini[1] ? B.mini.slice().reverse().find(t => !state.bosses.includes(t) && (state.quests.taken[world + ':mini'] || {}).target !== t) : null)
    : kind === 'boss' ? (last && B.boss.includes(last) ? (state.bosses.includes(last) ? null : last) : B.boss.find(t => !state.bosses.includes(t)))
    : B.mini.find(t => !state.bosses.includes(t) && (state.quests.taken[world + ':mini2'] || {}).target !== t);
  if (!target) return null;
  const pool = (typeof VARIETY_POOLS !== 'undefined' && (VARIETY_POOLS[world] || VARIETY_POOLS.city)) || [];
  // Round 380: the world's loot cards (those no enemy carries), a different one for each quest.
  const card = loot || (pool.length ? pool[hashSeed(state.seed + id) % pool.length] : null);
  return { id, kind, world, target, need: 1, have: 0, xp: K.xp, card, text: 'Defeat ' + enemies[target].name };
}
function questReward(q) { if (q.rewardText) return q.rewardText; return '+' + q.xp + ' XP' + (q.card && defs[q.card] ? ' and ' + defs[q.card].name + (QUEST_KINDS[q.kind].card ? ' +' + QUEST_KINDS[q.kind].card : '') : ''); }
function takeQuest(q) { ensureQuests(); if (state.quests.taken[q.id] || state.quests.done.includes(q.id)) return; state.quests.taken[q.id] = q; save(); toast('📜 Quest taken: ' + q.text + '. Reward: ' + questReward(q) + '.'); }
function finishQuest(q, b) {
  delete state.quests.taken[q.id]; state.quests.done.push(q.id);
  // Round 827: quest XP follows the level gap of the fight that finished it, like battle XP
  const xp = b && b.enemy && b.enemy.level && typeof xpScaled === 'function' ? xpScaled(q.xp, b.enemy.level) : q.xp;
  gainXP(xp); let card = null;
  if (q.card && defs[q.card]) { card = make(q.card, Math.min(3, QUEST_KINDS[q.kind].card || 0)); card.soulbound = false; state.pool.push(card); }
  const line = '📜 Quest complete: ' + q.text + '. +' + xp + ' XP' + (card ? ' and ' + stat(card).name + ' (in your collection)' : '') + '.';
  if (b && Array.isArray(b.special)) b.special.push(line); else toast(line);
}
// Kills count toward quests you have taken.
const winBattleBeforeQuests = winBattle;
winBattle = function () {
  const b = state && state.battle; if (!b || b.phase !== 'fight') return winBattleBeforeQuests.apply(this, arguments);
  const r = winBattleBeforeQuests.apply(this, arguments);
  if (b.phase !== 'reward') return r;
  ensureQuests();
  // Every enemy beaten counts: a pair's first to fall waits in b.pair.other (enemy-pairs.js).
  const fallen = [[b.id, b.enemy]]; if (b.pair && b.pair.other && b.pair.other.id) fallen.push([b.pair.other.id, b.pair.other.enemy]);
  for (const q of Object.values(state.quests.taken)) {
    for (const [id, e] of fallen) if (q.kind === 'hunt' ? q.world === activeRegion : q.kind === 'elite' ? q.world === activeRegion && e && e.elite && !e.boss : q.target === id) q.have = Math.min(q.need, (q.have || 0) + 1);
    if (q.have >= q.need) finishQuest(q, b);
  }
  save(); return r;
};
// Points of interest offer their quest beside their usual choice.
let questGiver = null;
const openPOIBeforeQuests = openPOI;
openPOI = function (p) { questGiver = p; try { return openPOIBeforeQuests.apply(this, arguments); } finally { questGiver = null; } };
const poiMenuBeforeQuests = poiMenu;
poiMenu = function (title, body, buttons) {
  const q = questOffer(questGiver);
  if (!q) return poiMenuBeforeQuests.apply(this, arguments);
  const p = questGiver;
  body = '<div class="quest-offer"><b>📜 Quest: ' + q.text + '</b><span>Reward: ' + questReward(q) + '</span></div>' + body;
  buttons = [{ id: 'questTake', label: '📜 Take quest', onclick: () => { takeQuest(q); openPOI(p); } }].concat(buttons);
  return poiMenuBeforeQuests.call(this, title, body, buttons);
};
// A used point of interest still opens when walked to while it has a quest to give.
const checkWorldInteractionsBeforeQuests = checkWorldInteractions;
checkWorldInteractions = function () {
  if (state && !state.battle && $('menuOverlay').classList.contains('hidden')) {
    const p = poiAt(state.room);
    if (p && poiUsed(p) && poiArmed !== p.id && questOffer(p) && nearObject(p) && !(typeof touchPassingBy === 'function' && touchPassingBy(p))) { poiArmed = p.id; return openPOI(p); }
  }
  return checkWorldInteractionsBeforeQuests.apply(this, arguments);
};
// ❗ over a giver in the world.
const poiNodeBeforeQuests = poiNode;
poiNode = function (p) {
  const node = poiNodeBeforeQuests.apply(this, arguments);
  if (node && node.append && questOffer(p)) { const m = document.createElement('span'); m.className = 'quest-mark'; m.innerHTML = questMarkSVG(); node.append(m); node.classList.remove('used'); node.dataset.name = (node.dataset.name || '').replace(' · used', '') + ' · quest'; }
  return node;
};
// --- The Quests screen ---
// Round 289 (owner): one quest log per world. It opens on the world you are in; tabs switch to the others.
function questWorlds() {
  const q = ensureQuests(), seen = new Set([activeRegion, ...Object.values(q.taken).map(x => x.world), ...q.done.map(id => id.split(':')[0])]);
  return (typeof WORLD_ORDER !== 'undefined' ? WORLD_ORDER : [...seen]).filter(w => seen.has(w));
}
function showQuests(world = activeRegion) {
  if (!state) return; ensureQuests();
  const here = world === activeRegion, taken = Object.values(state.quests.taken).filter(q => q.world === world);
  const done = state.quests.done.filter(id => id.split(':')[0] === world);
  const givers = here ? questGivers() : {}, open = here ? (typeof questGiverObjects === 'function' ? questGiverObjects() : Object.values(worldPOIs())).filter(p => givers[p.id] && questOffer(p)) : []; // (Round 613: the NPCs where a world has them)
  const row = q => '<article class="quest-row" data-quest-id="' + q.id + '"><span class="quest-icon">' + QUEST_KINDS[q.kind].icon + '</span><div><b>' + q.text + '</b><small>Reward: ' + questReward(q) + '</small>'
    + '<div class="quest-bar"><i style="width:' + Math.round((q.have || 0) / q.need * 100) + '%"></i></div></div><span class="quest-count">' + (q.have || 0) + '/' + q.need + '</span></article>';
  const tabs = questWorlds().map(w => { const n = Object.values(state.quests.taken).filter(q => q.world === w).length;
    return '<button class="quest-tab' + (w === world ? ' active' : '') + '" data-quest-world="' + w + '">' + questWorldName(w) + (w === activeRegion ? ' ◉' : '') + (n ? ' <span>' + n + '</span>' : '') + '</button>'; }).join('');
  const kindName = { hunt: '⚔ Hunt', mini: '⚑ Mini-boss', mini2: '⚑ Second mini-boss', elite: '★ Elites', species: '🎯 Target', boss: '♛ Boss', wanted: '☠ Wanted' };
  const finished = done.length ? '<p class="muted quest-done">Finished: ' + done.map(id => kindName[id.split(':')[1]] || id).join(' · ') + '</p>' : '';
  const note = here ? '<p class="notice">' + (open.length ? open.length + ' quest' + (open.length > 1 ? 's' : '') + ' still to pick up here' + (open.some(p => areaSeen(p.key)) ? '.' : ' (explore to find the givers).') : 'No more quests to pick up here.') + '</p>' : '';
  openMenu('<div class="eyebrow">JOURNEY · QUESTS</div><h1>Quests</h1><p>Points of interest marked ❗ hand out six quests in each world: hunt enemies, hunt elites (★), hunt one kind of enemy, defeat each mini-boss, defeat the world\'s boss. Each pays XP and one of that world\'s cards. In Neon Aftermath the Wanted Board posts bounty contracts too.</p>'
    + '<div class="quest-tabs">' + tabs + '</div>'
    + '<h2>' + questWorldName(world) + '</h2>' + (taken.length ? taken.map(row).join('') : '<p class="muted">No active quests in ' + questWorldName(world) + '.</p>')
    + finished + note
    + '<p><button id="questsClose" class="primary">Close</button></p>');
  if (document.querySelectorAll) document.querySelectorAll('[data-quest-world]').forEach(t => t.onclick = () => showQuests(t.dataset.questWorld));
  const close = $('questsClose'); if (close) close.onclick = closeMenu;
}
const newGameBeforeQuests = newGame;
newGame = function () { const out = newGameBeforeQuests.apply(this, arguments); ensureQuests(); return out; };
const validateImportBeforeQuests = validateImport;
validateImport = function (s) {
  if (s && s.quests !== undefined && (typeof s.quests !== 'object' || s.quests === null || Array.isArray(s.quests))) throw Error('Invalid quests.');
  const out = validateImportBeforeQuests(s); ensureQuests(out); return out;
};
if (typeof document !== 'undefined' && document.createElement) {
  const nav = $('nav'), btn = document.createElement('button'); btn.id = 'questsBtn'; btn.textContent = 'Quests'; btn.onclick = () => showQuests();
  const gear = nav && nav.querySelector ? nav.querySelector('#gearBtn') : null;
  if (gear && gear.after) gear.after(btn); else if (nav && nav.append) nav.append(btn);
  const style = document.createElement('style');
  style.textContent = '.quest-offer{display:flex;flex-direction:column;gap:2px;margin:10px 0;padding:8px 10px;border:1px solid #e5bc62;border-radius:10px;background:#2a2110cc}.quest-offer span{color:#ffe7b0;font-size:14px}'
    + '.quest-row{display:flex;gap:10px;align-items:center;padding:8px 10px;margin:6px 0;border:1px solid #2e5566;border-radius:10px;background:#0b1a26}.quest-row>div{flex:1}.quest-row small{display:block;opacity:.8}'
    + '.quest-icon{font-size:22px}.quest-count{font-weight:800;color:#ffe7b0}.quest-bar{height:6px;margin-top:5px;border-radius:3px;background:#1b3442;overflow:hidden}.quest-bar i{display:block;height:100%;background:linear-gradient(90deg,#e5bc62,#ffe7b0)}'
    + '.poi-node .quest-mark{position:absolute;left:50%;top:-20px;transform:translateX(-50%);font-size:16px;filter:drop-shadow(0 0 4px #ffcf5a);animation:questBob 1.2s ease-in-out infinite;pointer-events:none}'
    + '@keyframes questBob{50%{transform:translate(-50%,-4px)}}'
    + '.quest-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}.quest-tab{padding:5px 10px;border-radius:999px;font-size:13px}.quest-tab.active{border-color:#e5bc62;background:#2a2110;color:#ffe7b0}.quest-tab span{display:inline-block;min-width:16px;margin-left:4px;padding:0 4px;border-radius:8px;background:#e5bc62;color:#1a1206;font-weight:800;font-size:11px}';
  document.head.append(style);
}

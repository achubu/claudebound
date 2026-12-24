'use strict';
// =====================================================================
// Round 645 (owner: "lets remove gear as a requirement to open rooms and add doors that need to be open by switches or a
// relevant new quest"; asked which: "Mix of switches, new quests, maybe an in world puzzle"). Gear is loot now (each
// mini-boss drops its piece, gear.js); the doors gear used to open each have a lock of one of three kinds:
//   switches  the world's three switches open its boss door as well as its vault (the city's Blackout breakers,
//             Elaris's spirit lanterns);
//   quest     bumping the sealed door gives a quest: three pieces of its seal lie in rooms across the world, shown once
//             the quest is taken; all three open it (Solaris, Vespera, the Chronospire's second wing door);
//   puzzle    a rune lock stands alone in a room near the door: four runes in a ring, each press flips that rune and the
//             next; light all four (the Sky Isles, the Chronospire's first wing door).
// state.bossDoors[token] = { taken, got: [piece indexes], lit: [4 booleans], open }. A boss already beaten keeps its door
// open. Loads last but god-mode; its rooms are picked after every other object system has placed its own, from what is left.
// =====================================================================
// Round 666 (owner: "lets remove the puzzles from the locked doors, i did not enjoy the way they work"): the Sky Isles' Wind Lock and the
// Chronospire's Gear Lock (rune rings) are gone; both doors are quests for three pieces now, like Solaris's and Vespera's. A door
// already opened by its puzzle stays open (bossDoorState(token).open). The 'puzzle' kind is still read below but no door uses it.
const BOSS_DOOR_LOCKS = {
  city: [{ token: 'gate:city', kind: 'switches' }],
  elaris: [{ token: 'gate:elaris', kind: 'quest', piece: { icon: '🔆', name: 'Sun-Seal Shard', art: 'sun-seal-shard' }, story: 'A sun-disc of beaten gold seals this door. Someone broke it into three shards and scattered them across the desert.' }],
  sky: [{ token: 'gate:sky', kind: 'quest', piece: { icon: '🪶', name: 'Compass Needle', art: 'compass-needle' }, story: 'A brass compass rose is set into this door, its four wind-runes dark. A gale tore off its three needles and scattered them across the isles; bring them back and the rose will turn.' }],
  wilds: [{ token: 'gate:wilds', kind: 'switches' }],
  vespera: [{ token: 'gate:vespera', kind: 'quest', piece: { icon: '⚓', name: 'Tide Key Fragment', art: 'tide-key-fragment' }, story: 'A storm-lock of green bronze holds this door. Its key was snapped in three and lost along the coast.' }],
  chronospire: [
    { token: 'chrono:loot1', kind: 'quest', before: ['chrono:breaker1'], piece: { icon: '⚙', name: 'Gear Cog', art: 'gear-cog' }, story: 'The door\'s gears are jammed: three cogs sheared off and rolled away through the spire\'s halls. Fit them back and the gears will turn.' },
    { token: 'chrono:loot2', kind: 'quest', before: ['chrono:breaker1', 'chrono:loot1', 'chrono:breaker2'], piece: { icon: '🕐', name: 'Hour Hand', art: 'hour-hand' }, story: 'A great clock face is the lock, and its three hands are missing, carried off into the wing.' }
  ]
};
const BOSS_DOOR_PIECES = 3, BOSS_DOOR_RUNES = 4;
function bossDoorLock(token) { for (const [world, list] of Object.entries(BOSS_DOOR_LOCKS)) for (const l of list) if (l.token === token) return { ...l, world }; return null; }
function bossDoorLocks(world = activeRegion) { return (BOSS_DOOR_LOCKS[world] || []).map(l => ({ ...l, world })); }
// Reading never writes to the save; pass create to start the door's entry.
function bossDoorState(token, create) {
  if (!state) return null;
  const all = state.bossDoors && typeof state.bossDoors === 'object' ? state.bossDoors : null;
  if (!all || !all[token]) { if (!create) return { taken: false, got: [], lit: null, open: false }; }
  const box = all || (state.bossDoors = {}), s = box[token] && typeof box[token] === 'object' ? box[token] : (box[token] = {});
  if (!Array.isArray(s.got)) s.got = []; s.taken = !!s.taken; s.open = !!s.open; if (!Array.isArray(s.lit)) s.lit = null;
  return s;
}
// The boss behind each door: beating it (god mode, older saves) keeps the door open.
function bossDoorBoss(token) {
  const l = bossDoorLock(token); if (!l) return null;
  if (l.world === 'chronospire') return token === 'chrono:loot1' ? 'mainspringColossus' : 'hollowHour';
  return typeof WORLD_BOSS_ROOMS === 'object' && WORLD_BOSS_ROOMS[l.world] ? WORLD_BOSS_ROOMS[l.world][1] : null;
}
function bossDoorSwitchesOn(world) {
  if (world === 'city') return typeof cityNightsPeek === 'function' ? cityNightsPeek().breakers.length : 0;
  const s = typeof worldRelayState === 'function' ? worldRelayState(world) : null; return s ? s.on.length : 0;
}
function bossDoorSwitchName(world) { return world === 'city' ? 'Breaker Box' : (typeof WORLD_RELAYS === 'object' && WORLD_RELAYS[world] ? WORLD_RELAYS[world].sw.name : 'switch'); }
function bossDoorOpen(token) {
  const l = bossDoorLock(token); if (!l || !state) return false;
  const boss = bossDoorBoss(token); if (boss && Array.isArray(state.bosses) && state.bosses.includes(boss)) return true;
  return bossDoorState(token).open || (l.kind === 'switches' && bossDoorSwitchesOn(l.world) >= 3);
}
function bossDoorName(token) { const l = bossDoorLock(token); if (!l) return token; return l.kind === 'switches' ? 'three ' + bossDoorSwitchName(l.world) + 'es' : l.kind === 'quest' ? 'three ' + l.piece.name + 's' : 'the ' + l.lock.name; }

// --- Rooms: which ones can be walked to before the door opens, and which hold nothing else ---
function bossDoorReach(before) {
  const start = regionStartRoom(), seen = new Set([start]), q = [start];
  while (q.length) { const k = q.shift(); for (const raw of Object.values((rooms[k] || {}).exits || {})) {
    const to = typeof raw === 'string' ? raw : raw && raw.to; if (!rooms[to] || seen.has(to)) continue;
    if (raw && typeof raw === 'object' && raw.requires && !(before || []).includes(raw.requires)) continue;
    seen.add(to); q.push(to); } }
  return seen;
}
// the room in front of the door (the reachable side of an exit needing the token)
function bossDoorFront(token, reach) { return [...reach].sort().find(k => Object.values(rooms[k].exits || {}).some(raw => raw && typeof raw === 'object' && raw.requires === token)) || null; }
const bossDoorRoomCache = {};
let bossDoorBusy = false;
function bossDoorRoomsAll() {
  if (!state || !rooms || bossDoorBusy || !BOSS_DOOR_LOCKS[activeRegion]) return {};
  const ck = activeRegion + ':' + state.seed + ':' + Object.keys(rooms).length + ':' + (typeof chronoMap !== 'undefined' && chronoMap && activeRegion === 'chronospire' ? chronoMap.roles.boss : '');
  if (bossDoorRoomCache[ck]) return bossDoorRoomCache[ck];
  bossDoorBusy = true;
  try {
    // every other object system places its rooms first, in its own order (the lock rooms only take what is left)
    if (typeof worldPOIs === 'function') worldPOIs();
    const out = {}, used = new Set();
    const isBoss = k => { const e = rooms[k].enemy && enemies[rooms[k].enemy[0]]; return !!(e && e.boss); };
    const taken = new Set([...(typeof worldRelayRooms === 'function' ? worldRelayRooms() : []), ...(activeRegion === 'city' && typeof cityBreakerRooms === 'function' ? cityBreakerRooms() : []),
      ...(typeof questNpcRooms === 'function' ? questNpcRooms() : []), ...(typeof quietItemRooms === 'function' ? quietItemRooms(activeRegion === 'city' ? 3 : 1) : []), ...(typeof nexusKeys === 'function' ? nexusKeys() : [])]);
    const shop = typeof merchantRoom === 'function' ? merchantRoom() : null, smith = typeof cardsmithRoom === 'function' ? cardsmithRoom() : null;
    const free = k => rooms[k] && !used.has(k) && !taken.has(k) && !isBoss(k) && !isStartRoom(k) && !(typeof isQuietRoom === 'function' && isQuietRoom(k))
      && !rooms[k].relic && !(typeof chestFor === 'function' && chestFor(k)) && !(typeof poiAt === 'function' && poiAt(k)) && !(shop && shop.key === k) && k !== smith
      && !(typeof itemPadsFor === 'function' && itemPadsFor(k).length);
    for (const l of bossDoorLocks()) {
      const reach = bossDoorReach(l.before), cand = [...reach].filter(free).sort(), rand = seeded(hashSeed(state.seed + 'bossDoor' + l.token));
      if (l.kind === 'quest') {
        const picks = [];
        if (typeof ROUTES !== 'undefined' && ROUTES[activeRegion]) { // Round 860: the quest is taken at the door, so its pieces lie in the rooms nearest it (on this side)
          const front = bossDoorFront(l.token, reach), dist = {}; if (front) { dist[front] = 0; const q = [front]; while (q.length) { const k = q.shift(); for (const raw of Object.values(rooms[k].exits || {})) { const t = typeof raw === 'string' ? raw : raw && raw.to; if (reach.has(t) && !(t in dist)) { dist[t] = dist[k] + 1; q.push(t); } } } }
          picks.push(...cand.filter(k => k in dist).sort((a, b) => dist[a] - dist[b] || (a < b ? -1 : 1)).slice(0, BOSS_DOOR_PIECES)); }
        for (const [lo, hi] of [[0, .4], [.4, .7], [.7, 1.01]]) { if (picks.length >= BOSS_DOOR_PIECES) break; const band = cand.filter(k => !picks.includes(k) && regionDistanceFrac(k) >= lo && regionDistanceFrac(k) < hi); if (band.length) picks.push(band[Math.floor(rand() * band.length)]); }
        for (const k of cand) { if (picks.length >= BOSS_DOOR_PIECES) break; if (!picks.includes(k)) picks.push(k); }
        picks.forEach(k => used.add(k)); out[l.token] = picks;
      } else if (l.kind === 'puzzle') {
        const front = bossDoorFront(l.token, reach), dist = {}; if (front) { dist[front] = 0; const q = [front]; while (q.length) { const k = q.shift(); for (const raw of Object.values(rooms[k].exits || {})) { const t = typeof raw === 'string' ? raw : raw && raw.to; if (reach.has(t) && !(t in dist)) { dist[t] = dist[k] + 1; q.push(t); } } } }
        const near = cand.filter(k => k in dist).sort((a, b) => dist[a] - dist[b] || (a < b ? -1 : 1)), best = near.filter(k => dist[k] === (near.length ? dist[near[0]] : 0));
        const pick = best.length ? best[Math.floor(rand() * best.length)] : cand[0]; if (pick) { used.add(pick); out[l.token] = [pick]; } else out[l.token] = [];
      }
    }
    return bossDoorRoomCache[ck] = out;
  } finally { bossDoorBusy = false; }
}
function bossDoorRoomList() { return Object.values(bossDoorRoomsAll()).flat(); }

// --- The objects: seal pieces (once the quest is taken) and rune locks ---
POI_INFO.doorPiece = { icon: '🔆', name: 'Seal piece' }; POI_INFO.doorLock = { icon: '🧭', name: 'Rune lock' };
const bossDoorSpotCache = {};
function bossDoorSpot(key, id) {
  const ck = activeRegion + ':' + state.seed + ':' + id; if (bossDoorSpotCache[ck]) return bossDoorSpotCache[ck];
  let s = typeof relaySpot === 'function' ? relaySpot(key, 'bossDoor:' + id, []) : { x: 400, y: 250 };
  if (typeof cityFixSpot === 'function' && typeof genLive === 'function' && genLive()) { const o = cityFixSpot(key, { x: s.x, y: s.y, type: 'relic', id }); if (o) s = { x: o.x, y: o.y }; }
  return bossDoorSpotCache[ck] = s;
}
function bossDoorItems(key = state && state.room) {
  if (!state || !rooms[key] || !BOSS_DOOR_LOCKS[activeRegion]) return [];
  const all = bossDoorRoomsAll(), out = [];
  for (const l of bossDoorLocks()) {
    const list = all[l.token] || [], i = list.indexOf(key); if (i < 0) continue;
    const s = bossDoorState(l.token), id = l.token + ':' + i, at = bossDoorSpot(key, id);
    if (l.kind === 'quest' && s.taken && !s.got.includes(i) && !bossDoorOpen(l.token)) out.push({ key, type: 'doorPiece', id, token: l.token, index: i, x: at.x, y: at.y, icon: l.piece.icon, name: l.piece.name, art: l.piece.art });
    if (l.kind === 'puzzle') out.push({ key, type: 'doorLock', id, token: l.token, x: at.x, y: at.y, icon: l.lock.icon, name: l.lock.name });
  }
  return out;
}
const poiDisplayBeforeBossDoors = poiDisplay;
poiDisplay = function (p) { if (p && (p.type === 'doorPiece' || p.type === 'doorLock')) return { icon: p.icon, name: p.name }; return poiDisplayBeforeBossDoors.apply(this, arguments); };
// Round 678: each seal piece has its own painting (Canva, keyed; assets/items/poi/pieces/<art>.webp) instead of its emoji.
if (typeof poiArt === 'function') { const poiArtBeforeBossDoors = poiArt; poiArt = function (p) { return (p && p.type === 'doorPiece' && p.art && 'pieces/' + p.art) || poiArtBeforeBossDoors.apply(this, arguments); }; }
const poiUsedBeforeBossDoors = poiUsed;
poiUsed = function (p) { if (p && p.type === 'doorLock') return bossDoorOpen(p.token); if (p && p.type === 'doorPiece') return false; return poiUsedBeforeBossDoors.apply(this, arguments); };

function bossDoorMenu(title, body, buttons) { poiMenu(title, body, buttons.concat([{ id: 'bossDoorLeave', label: 'Leave', onclick: closeMenu }])); }
function bossDoorBehind(token) {
  const l = bossDoorLock(token); if (!l) return '';
  if (l.world === 'chronospire' && typeof chronoMap !== 'undefined' && chronoMap) { const k = token === 'chrono:loot1' ? chronoMap.roles.boss1 : chronoMap.roles.boss2; return rooms[k] ? rooms[k].name : ''; }
  const b = WORLD_BOSS_ROOMS[l.world]; return b && rooms[b[0]] ? rooms[b[0]].name : '';
}
function bossDoorWhere(token) { const l = bossDoorLock(token), list = bossDoorRoomsAll()[token] || []; return list.map(k => rooms[k] ? rooms[k].name : '?'); }
// What the door says when you walk into it shut.
function bossDoorMessage(token) {
  const l = bossDoorLock(token), behind = bossDoorBehind(token); if (!l) return 'A sealed door.';
  if (l.kind === 'switches') { const on = bossDoorSwitchesOn(l.world); return 'A sealed door to ' + behind + ', dead without power. ' + on + '/3 ' + bossDoorSwitchName(l.world) + 'es set: all three open it.'; }
  if (l.kind === 'puzzle') return l.story + ' The ' + l.lock.name + ' stands in ' + (bossDoorWhere(token)[0] || 'a room nearby') + '.';
  const s = bossDoorState(token); return s.taken ? l.story + ' ' + s.got.length + '/3 ' + l.piece.name + 's found.' : l.story;
}
function bossDoorQuestMenu(token) {
  const l = bossDoorLock(token), s = bossDoorState(token), title = l.piece.icon + ' The sealed door to ' + bossDoorBehind(token);
  if (s.taken) return bossDoorMenu(title, '<p>' + l.story + '</p><p class="notice"><b>' + s.got.length + '/3</b> ' + l.piece.name + 's found. Look in ' + bossDoorWhere(token).join(', ') + '.</p>', []);
  bossDoorMenu(title, '<p>' + l.story + '</p><p class="muted">Quest: find the three ' + l.piece.name + 's and the door opens.</p>',
    [{ id: 'bossDoorTake', label: '📜 Take the quest', primary: true, onclick: () => { const st = bossDoorState(token, true); st.taken = true; save(); closeMenu(); renderWorld(); toast('📜 Quest: find three ' + l.piece.name + 's (' + bossDoorWhere(token).join(', ') + ').'); } }]);
}
function bossDoorTakePiece(p) {
  const l = bossDoorLock(p.token), s = bossDoorState(p.token, true); if (!l || s.got.includes(p.index)) return;
  s.got.push(p.index); if (s.got.length >= BOSS_DOOR_PIECES) s.open = true; save(); renderWorld();
  toast(s.open ? l.piece.icon + ' All three ' + l.piece.name + 's! The door to ' + bossDoorBehind(p.token) + ' is open.' : l.piece.icon + ' ' + l.piece.name + ' found: ' + s.got.length + '/3.');
}
// The rune ring: pressing rune i flips i and i+1. It starts a few presses away from all lit (always solvable).
function bossDoorRunes(token) {
  const s = bossDoorState(token, true); if (s.lit && s.lit.length === BOSS_DOOR_RUNES) return s;
  const rand = seeded(hashSeed(state.seed + 'runes' + token)), lit = Array(BOSS_DOOR_RUNES).fill(true);
  for (let n = 0; n < 3 || lit.every(Boolean); n++) { const i = Math.floor(rand() * BOSS_DOOR_RUNES); lit[i] = !lit[i]; lit[(i + 1) % BOSS_DOOR_RUNES] = !lit[(i + 1) % BOSS_DOOR_RUNES]; }
  s.lit = lit; return s;
}
function bossDoorPress(token, i) {
  const s = bossDoorRunes(token), n = BOSS_DOOR_RUNES; if (s.open) return s;
  s.lit[i] = !s.lit[i]; s.lit[(i + 1) % n] = !s.lit[(i + 1) % n];
  if (s.lit.every(Boolean)) s.open = true; save(); return s;
}
function bossDoorPuzzleMenu(p) {
  const l = bossDoorLock(p.token), title = l.lock.icon + ' ' + l.lock.name;
  if (bossDoorOpen(p.token)) return bossDoorMenu(title, '<p>Every rune burns. The door to ' + bossDoorBehind(p.token) + ' stands open.</p>', []);
  const s = bossDoorRunes(p.token);
  bossDoorMenu(title, '<p>' + l.story + '</p><p class="muted">Light all four runes. Each one you press flips itself and the next one round the ring.</p>',
    l.runes.map((r, i) => ({ id: 'bossRune' + i, label: (s.lit[i] ? '✦ ' : '· ') + r, primary: s.lit[i], onclick: () => {
      const st = bossDoorPress(p.token, i);
      if (st.open) { closeMenu(); toast(l.lock.icon + ' The runes blaze together! The door to ' + bossDoorBehind(p.token) + ' is open.'); } else bossDoorPuzzleMenu(p);
    } })));
}
function openBossDoorItem(p) { if (p.type === 'doorPiece') return bossDoorTakePiece(p); return bossDoorPuzzleMenu(p); }
const openPOIBeforeBossDoors = openPOI;
openPOI = function (p) { if (p && (p.type === 'doorPiece' || p.type === 'doorLock')) return openBossDoorItem(p); return openPOIBeforeBossDoors.apply(this, arguments); };
const renderWorldBeforeBossDoors = renderWorld;
renderWorld = function () {
  const out = renderWorldBeforeBossDoors.apply(this, arguments);
  if (!state || state.battle || typeof document === 'undefined' || !document.querySelectorAll) return out;
  const world = $('world'); if (world && world.append) for (const it of bossDoorItems()) world.append(poiNode(it));
  return out;
};
let bossDoorArmed = null;
const checkWorldInteractionsBeforeBossDoors = checkWorldInteractions;
checkWorldInteractions = function () {
  checkWorldInteractionsBeforeBossDoors.apply(this, arguments);
  if (!state || state.battle || !$('menuOverlay').classList.contains('hidden')) return;
  const near = bossDoorItems().find(it => nearObject(it));
  if (!near) { bossDoorArmed = null; return; }
  if (bossDoorArmed === near.id) return;
  if (typeof touchPassingBy === 'function' && touchPassingBy(near)) return;
  bossDoorArmed = near.id; openBossDoorItem(near);
};
if (typeof itemPadsFor === 'function') {
  const itemPadsForBeforeBossDoors = itemPadsFor;
  itemPadsFor = function (key) {
    const pads = itemPadsForBeforeBossDoors.apply(this, arguments);
    if (!bossDoorBusy && BOSS_DOOR_LOCKS[activeRegion] && !pads.bossDoors) { for (const l of bossDoorLocks()) { const i = (bossDoorRoomsAll()[l.token] || []).indexOf(key); if (i >= 0) { const at = bossDoorSpot(key, l.token + ':' + i); pads.push({ x: at.x, y: at.y, r: 40 + ITEM_PAD_EXTRA }); } } Object.defineProperty(pads, 'bossDoors', { value: true }); }
    return pads;
  };
}

// --- The doors themselves ---
gateOpen = function (world) { return bossDoorOpen('gate:' + world); };
gateMessage = function (world) { return bossDoorMessage('gate:' + world); };
const relicNameBeforeBossDoors = relicName;
relicName = function (id) { return bossDoorLock(id) ? bossDoorName(id) : relicNameBeforeBossDoors.apply(this, arguments); };
const transitionBeforeBossDoors = transition;
transition = function (dir) {
  const info = exitInfo(dir), l = info && typeof info.requires === 'string' ? bossDoorLock(info.requires) : null;
  if (l && doorLocked(info)) { if (l.kind === 'quest') bossDoorQuestMenu(l.token); else toast(bossDoorMessage(l.token)); return false; }
  return transitionBeforeBossDoors.apply(this, arguments);
};
// The objective's step for a shut door.
function bossDoorStep(token) {
  const l = bossDoorLock(token), boss = bossDoorBoss(token), foe = boss && enemies[boss] ? enemies[boss].name : '';
  let behind = bossDoorBehind(token); if (!l) return '';
  if (foe && l.world !== 'chronospire') behind += ' (' + foe + ')';
  if (l.kind === 'switches') return 'Set all three ' + bossDoorSwitchName(l.world) + 'es (' + bossDoorSwitchesOn(l.world) + '/3) to open ' + behind + '.';
  if (l.kind === 'puzzle') return 'Light the runes on the ' + l.lock.name + ' in ' + (bossDoorWhere(token)[0] || '?') + ' to open ' + behind + '.';
  const s = bossDoorState(token);
  return s.taken ? 'Find the ' + l.piece.name + 's (' + s.got.length + '/3) in ' + bossDoorWhere(token).filter((_, i) => !s.got.includes(i)).join(', ') + ' to open ' + behind + '.'
    : behind + ' is sealed. Walk up to its door to learn how to open it.';
}
const objectiveBeforeBossDoors = objective;
objective = function () {
  const l = state && activeRegion !== 'chronospire' && bossDoorLocks()[0];
  if (l && !bossDoorOpen(l.token)) return (activeRegion === 'city' && state.room === regionStartRoom() ? 'Head east into the city. ' : '') + bossDoorStep(l.token);
  return objectiveBeforeBossDoors.apply(this, arguments);
};
// The Quests screen lists a door quest while it is open.
if (typeof showQuests === 'function') {
  const showQuestsBeforeBossDoors = showQuests;
  showQuests = function (world = activeRegion) {
    const out = showQuestsBeforeBossDoors.apply(this, arguments);
    try {
      const modal = $('menuModal'), close = $('questsClose'), at = close && close.closest ? close.closest('p') : null;
      const live = world === activeRegion ? bossDoorLocks().filter(l => l.kind === 'quest' && bossDoorState(l.token).taken && !bossDoorOpen(l.token)) : [];
      if (modal && at && at.before && live.length) { const d = document.createElement('div'); d.className = 'quest-door'; d.innerHTML = live.map(l => '<p><b>' + l.piece.icon + ' The sealed door to ' + bossDoorBehind(l.token) + '</b><br>' + bossDoorStep(l.token) + '</p>').join(''); at.before(d); }
    } catch (e) { /* cosmetic only */ }
    return out;
  };
}
// Saves from before Round 645: a door already opened by its gear stays open.
const restoreGameBeforeBossDoors = restoreGame;
restoreGame = function (s) {
  const out = restoreGameBeforeBossDoors.apply(this, arguments);
  try {
    if (state && !state.bossDoors && typeof gearOf === 'function' && Array.isArray(state.relics)) {
      const kept = {};
      for (const list of Object.values(BOSS_DOOR_LOCKS)) for (const l of list) {
        const w = bossDoorLock(l.token).world, gear = gearOf(w), need = l.token === 'chrono:loot1' ? gear.slice(0, 1) : l.token === 'chrono:loot2' ? gear.slice(1, 2) : gear;
        if (need.length && need.every(g => state.relics.includes(g))) kept[l.token] = { taken: true, got: [0, 1, 2], lit: null, open: true };
      }
      if (Object.keys(kept).length) state.bossDoors = kept; // (nothing written when no door needs keeping open)
    }
  } catch (e) {}
  return out;
};

// --- Round 647: the gates drawn at every sealed door (owner's sheet, tools/cut_gate_sheet.py) ---
// A door on the top or bottom edge shows the world's gate from the front; a door on the left or right edge shows the narrow
// side-on gate (owner: "just use the 3rd [column] for doors on the sides for now, that's the look im going for"). The front
// gate is scaled so the opening between its pillars is the road's width at the doorway (its pillars stand on the kerbs); the
// side gate's length spans the road. Open doors show the front gate open; a side gate is gone once its door opens.
const GATE_ART_VERSION = 843; // Round 843: Elaris's graphite and teal gate (--row4 wilds, OPEN_HALVES=1); Round 821: Solaris's gate redrawn (tools/cut_gate_sheet.py --row elaris); Round 841: the Sky Isles' white and gold gate (--row4 sky)
// Round 651: the owner's second gate sheet, cut and assembled by tools/cut_gate_sheet.py (which prints these three tables).
const GATE_PICS = {"city":{"front-sealed":[377,215],"front-open":[377,215],"side-sealed":[58,602],"side-open":[58,602]},"elaris":{"front-sealed":[465,484],"front-open":[465,484],"side-sealed":[97,717],"side-open":[97,717]},"sky":{"front-sealed":[257,235],"front-open":[257,235],"side-sealed":[49,650],"side-open":[49,650]},"wilds":{"front-sealed":[249,225],"front-open":[249,225],"side-sealed":[62,630],"side-open":[62,630]},"vespera":{"front-sealed":[380,217],"front-open":[380,217],"side-sealed":[64,608],"side-open":[64,608]},"chronospire":{"front-sealed":[380,217],"front-open":[380,217],"side-sealed":[62,582],"side-open":[62,582]}};
// the share of a front gate's width between its pillars' inner faces (measured on the sheet)
const GATE_OPEN = {"city":0.719,"elaris":0.622,"sky":0.556,"wilds":0.598,"vespera":0.7,"chronospire":0.695};
// Round 662 (owner: "i want the road not to be visible behind it at the top, that can be a rule"): the share of a front gate's height,
// from its top, down to the lowest first solid row over its road (between its outer pillars; see-through slits and glass aside). A north
// gate is raised at least this far past the room's edge, so above it only the gate's own picture meets the edge (tools/cut_gate_sheet.py).
const GATE_TOP = {"city":0.112,"elaris":0.25,"sky":0.209,"wilds":0.316,"vespera":0.327,"chronospire":0.373};
const GATE_GAP = 6; // px clear between a front gate's picture and any other sprite
const GATE_MIN_SCALE = 0.7; // a front gate shrinks no further than this to keep its gap (then it moves out past the edge instead)
const GATE_SIDE = {"city":[215,387],"elaris":[244,458],"sky":[232,418],"wilds":[225,405],"vespera":[217,391],"chronospire":[208,374]}; // [pillar height, span between the pillars' feet]
function doorGateToken(raw) { return raw && typeof raw === 'object' && typeof raw.requires === 'string' && /^(gate|chrono):/.test(raw.requires) ? raw.requires : null; }
// The road at a doorway: its middle and width along the room's edge. In the generated worlds it is the run of street cells
// (25px) on the room's edge row or column of the world's street plan, plus a kerb (GATE_KERB) on each side, so the pillars
// stand on the kerbs.
const GATE_KERB = 15;
function doorRoadAt(key, dir) {
  if (typeof genLive !== 'function' || !genLive() || typeof cityGenPlan !== 'function') return null;
  cityGenPlan(key);
  const [wl, qx, qy] = genWith(genTheme(), () => [genWorld(cityGenSeed), ...GEN.world(key)]), horiz = dir === 'e' || dir === 'w', n = horiz ? FG_ROWS : FG_COLS;
  const X0 = qx * FG_COLS, Y0 = qy * FG_ROWS, runs = []; let s = null;
  for (let i = 0; i <= n; i++) {
    const X = horiz ? (dir === 'e' ? X0 + FG_COLS - 1 : X0) : X0 + i, Y = horiz ? Y0 + i : (dir === 's' ? Y0 + FG_ROWS - 1 : Y0);
    const street = i < n && wl.cell[Y * wl.CW + X] === 2;
    if (street && s === null) s = i; if (!street && s !== null) { runs.push([s * FG_CELL, i * FG_CELL]); s = null; }
  }
  if (!runs.length) return null;
  const d = typeof organicDoor === 'function' && organicDoor(key, dir), at = d && d.edge ? (horiz ? d.edge.y : d.edge.x) : null;
  const run = at == null ? runs[0] : runs.slice().sort((a, b) => Math.abs((a[0] + a[1]) / 2 - at) - Math.abs((b[0] + b[1]) / 2 - at))[0];
  return { mid: (run[0] + run[1]) / 2, width: run[1] - run[0] + 2 * GATE_KERB };
}
// Where a door's gate picture goes (room pixels) and which picture; null when nothing is drawn.
function doorGateBox(key, dir, sealed = true, world = activeRegion) {
  const pics = GATE_PICS[world], road = pics && doorRoadAt(key, dir); if (!road) return null;
  if (dir === 'e' || dir === 'w') {
    // one pillar stands on each kerb of the road, the lower one's foot on the lower kerb, the doors between them
    const name = sealed ? 'side-sealed' : 'side-open', [pw, ph] = pics[name], k = road.width / GATE_SIDE[world][1];
    const w = Math.round(pw * k), h = Math.round(ph * k);
    return { pic: name, x: dir === 'w' ? 2 : 798 - w, y: Math.round(road.mid + road.width / 2 - h), w, h };
  }
  const name = sealed ? 'front-sealed' : 'front-open', s0 = road.width / GATE_OPEN[world] / pics['front-sealed'][0], [pw, ph] = pics[name];
  const boxes = doorGateSprites(key, world), G = GATE_GAP;
  // the gate at scale f of its full size: a south gate stands on the room's edge; a north gate's top is the room's edge (Round 662,
  // owner: "we want the top of the door to be right at the edge, its okay if it's cut off"), raised by GATE_TOP so no road shows above
  // it (owner: "that can be a rule")
  const at = f => { const w = Math.round(pw * s0 * f), h = Math.round(ph * s0 * f), x = Math.round(road.mid - w / 2);
    let y = dir === 's' ? 500 - h : 0;
    if (dir === 'n') y = Math.min(y, -Math.ceil((GATE_TOP[world] || 0) * h));
    return { pic: name, x, y, w, h }; };
  // Round 662 (owner: "door must not overlap with other graphics", "it needs to have spacing between it and the surrounding graphics"):
  // the gate's picture keeps GATE_GAP px from every sprite of the room (buildings, yard pieces, cars, landmarks...: citySpriteBoxes;
  // kerbs and rims aside, the pillars stand on them). It keeps its place and shrinks by one factor (never below GATE_MIN_SCALE) until
  // it is clear; only if even that overlaps does the full-size gate move out past the room's edge, a pixel at a time (the edge cuts it
  // off). Never distorted or moved sideways (it stays on its road).
  const hit = g => boxes.some(b => g.x - G < b.x1 && g.x + g.w + G > b.x0 && g.y - G < b.y1 && g.y + g.h + G > b.y0);
  for (let f = 1; f >= GATE_MIN_SCALE - 1e-9; f -= 0.02) { const g = at(f); if (!hit(g)) return g; }
  const g = at(1);
  for (let t = 0; t < g.h * 0.75 && hit(g); t++) g.y += dir === 's' ? 1 : -1;
  return g;
}
const doorGateSpriteCache = {};
function doorGateSprites(key, world) {
  if (typeof genLive !== 'function' || !genLive(world) || typeof citySpriteBoxes !== 'function') return [];
  try { const th = genTheme(), sd = genWith(th, () => chronoSeed()), ck = th + ':' + sd + ':' + key; if (doorGateSpriteCache[ck]) return doorGateSpriteCache[ck];
    return doorGateSpriteCache[ck] = genWith(th, () => citySpriteBoxes(sd, key, cityGenPlan(key))).filter(b => !String(b.kind).startsWith('edge:')); }
  catch (e) { return []; }
}
// Round 651: an opened side door shows its own picture (the two pillars alone), so Round 648's grey fade is gone.
function doorGateSrc(pic, world = activeRegion) { return 'assets/items/poi/' + world + '-gate-' + pic + '.webp?v=' + GATE_ART_VERSION; }
const renderWorldBeforeGates = renderWorld;
renderWorld = function () {
  const out = renderWorldBeforeGates.apply(this, arguments);
  if (!state || state.battle || !GATE_PICS[activeRegion] || typeof document === 'undefined' || !document.createElement) return out;
  const world = $('world'), r = rooms[state.room]; if (!world || !world.append || !r) return out;
  for (const [dir, raw] of Object.entries(r.exits || {})) {
    if (!doorGateToken(raw)) continue;
    const sealed = doorLocked(raw), g = doorGateBox(state.room, dir, sealed); if (!g) continue;
    const el = document.createElement('img'); el.className = 'door-gate'; el.alt = ''; el.dataset.dir = dir; el.dataset.pic = g.pic;
    el.src = doorGateSrc(g.pic);
    el.style.cssText = 'position:absolute;left:' + g.x + 'px;top:' + g.y + 'px;width:' + g.w + 'px;height:' + g.h + 'px;pointer-events:none;z-index:1' + '';
    el.classList.toggle('open', !sealed);
    world.append(el);
    doorGateClearLabel(world, raw, dir, g);
  }
  return out;
};
// The exit's name label sits on the doorway: move it just off the gate, into the room, so the lock shows.
function doorGateClearLabel(world, raw, dir, g) {
  try {
    const to = rooms[raw.to], wr = world.getBoundingClientRect(), k = wr.width / 800; if (!to || !k) return;
    const label = [...world.querySelectorAll('div,span')].find(n => !n.children.length && n.textContent && n.textContent.replace(/^LOCKED · /, '') === to.name && !n.classList.contains('door-gate'));
    if (!label) return;
    const lr = label.getBoundingClientRect(), L = { x0: (lr.left - wr.left) / k, y0: (lr.top - wr.top) / k, x1: (lr.right - wr.left) / k, y1: (lr.bottom - wr.top) / k };
    if (L.x1 < g.x || L.x0 > g.x + g.w || L.y1 < g.y || L.y0 > g.y + g.h) return;
    const dx = dir === 'e' ? g.x - 4 - L.x1 : dir === 'w' ? g.x + g.w + 4 - L.x0 : 0, dy = dir === 'n' ? g.y + g.h + 4 - L.y0 : dir === 's' ? g.y - 4 - L.y1 : 0;
    label.style.translate = Math.round(dx) + 'px ' + Math.round(dy) + 'px';
  } catch (e) { /* cosmetic only */ }
}

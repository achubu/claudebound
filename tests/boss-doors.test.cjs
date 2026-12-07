'use strict';
// Round 645 (owner: "lets remove gear as a requirement to open rooms and add doors that need to be open by switches or a
// relevant new quest"; "Mix of switches, new quests, maybe an in world puzzle"): gear opens no door; each world's boss door
// (and the Chronospire's two wing boss doors) has a switch, quest or rune-puzzle lock, and a mini-boss drops its gear piece.
const assert = require('assert');
process.env.HARNESS_ONLY = '1';
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const out = {};
  for (const w of WORLD_ORDER) { newGame(); state.region = w; configureRegion(w); state.room = regionStartRoom(w); state.pos = { x: 400, y: 280 }; const W = out[w] = {};
    W.gearInRooms = Object.values(rooms).filter(r => r.relic && GEAR[r.relic[0]]).length;
    state.relics.push(...gearOf(w)); ensureGear();
    W.locks = bossDoorLocks(w).map(l => { const o = { token: l.token, kind: l.kind };
      o.shutWithGear = !hasRelic(l.token);
      const reach = bossDoorReach(l.before), list = bossDoorRoomsAll()[l.token] || [];
      o.rooms = list.length; o.reachable = list.every(k => reach.has(k)); o.alone = list.every(k => !poiAt(k) && !chestFor(k) && !(typeof worldRelayRooms === 'function' && worldRelayRooms().includes(k)));
      o.front = !!bossDoorFront(l.token, reach);
      if (l.kind === 'switches') { if (w === 'city') cityNights().breakers.push(0, 1, 2); else worldRelayState(w, true).on.push(0, 1, 2); }
      if (l.kind === 'quest') { o.hiddenBefore = list.every(k => !bossDoorItems(k).length); bossDoorState(l.token, true).taken = true;
        o.shown = list.every(k => bossDoorItems(k).some(it => it.type === 'doorPiece'));
        for (const k of list) for (const it of bossDoorItems(k)) bossDoorTakePiece(it); }
      if (l.kind === 'puzzle') { const s = bossDoorRunes(l.token); o.startShut = !s.lit.every(Boolean);
        // solve by search: at most 2^4 press sets
        const start = s.lit.slice(); let solved = false;
        for (let m = 0; m < 16 && !solved; m++) { s.lit = start.slice(); s.open = false; for (let i = 0; i < 4; i++) if (m >> i & 1) bossDoorPress(l.token, i); solved = s.open; }
        o.solved = solved; }
      o.open = hasRelic(l.token); o.step = typeof bossDoorStep('x') === 'string';
      return o; });
    const all = [...new Set([...bossDoorLocks(w).flatMap(l => [...(l.before || []), l.token]), ...(w === 'chronospire' ? ['chrono:breaker3'] : [])])];
    W.allReach = bossDoorReach(all).size === Object.keys(rooms).length; }
  // a mini-boss drops its piece; old saves keep a gear-opened door open
  newGame(); configureRegion('city'); const mini = Object.keys(rooms).find(k => rooms[k].gearDrop); state.room = mini;
  const s = roomSpawns(mini).find(s => s.boss); startBattle(s.uid); state.battle.enemy.hp = 0; winBattle(); out.drop = state.relics.includes(rooms[mini].gearDrop); out.dropLine = state.battle.special.some(x => /dropped/.test(x)); finishBattle();
  const old = JSON.parse(JSON.stringify(state)); delete old.bossDoors; old.relics.push(...gearOf('city')); restoreGame(old); out.oldSaveOpen = hasRelic('gate:city');
  return JSON.stringify(out); })()`));
for (const [w, W] of Object.entries(r)) { if (w === 'drop' || w === 'dropLine' || w === 'oldSaveOpen') continue;
  assert.strictEqual(W.gearInRooms, 0, w + ': no gear lies in a room');
  assert(W.locks.length, w + ': has a lock');
  for (const o of W.locks) {
    assert(o.shutWithGear, w + ' ' + o.token + ': gear alone does not open it');
    assert(o.front, w + ' ' + o.token + ': its door can be reached');
    if (o.kind !== 'switches') { assert(o.rooms === (o.kind === 'quest' ? 3 : 1) && o.reachable && o.alone, w + ' ' + o.token + ': its objects stand alone in reachable rooms ' + JSON.stringify(o)); }
    if (o.kind === 'quest') assert(o.hiddenBefore && o.shown, w + ': the pieces show once the quest is taken');
    if (o.kind === 'puzzle') assert(o.startShut && o.solved, w + ': the rune lock starts shut and can be solved');
    assert(o.open, w + ' ' + o.token + ': answering the lock opens the door');
  }
  assert(W.allReach, w + ': with every lock answered every room is reachable');
}
assert(r.drop && r.dropLine, 'a mini-boss drops its gear piece');
assert(r.oldSaveOpen, 'a save whose door its gear had opened keeps it open');
const kinds = Object.values(r).filter(W => W && W.locks).flatMap(W => W.locks.map(o => o.kind));
assert(['switches', 'quest'].every(k => kinds.includes(k)), 'a mix of switches and quests');
assert(!kinds.includes('puzzle'), 'Round 666 (owner: remove the puzzles from the locked doors): no door has a rune puzzle');
console.log('boss-doors ok', JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k, W]) => W && W.locks).map(([k, W]) => [k, W.locks.map(o => o.kind + ':' + o.rooms)]))));
// Round 678: every seal piece is drawn from its own painting, not its emoji.
const pieceArt = JSON.parse(run(`JSON.stringify(Object.values(BOSS_DOOR_LOCKS).flat().filter(l => l.piece).map(l => [l.piece.name, poiArt({ type: 'doorPiece', art: l.piece.art })]))`));
assert.strictEqual(pieceArt.length, 5, 'five quest locks with pieces');
for (const [name, art] of pieceArt) assert(art && require('fs').existsSync(require('path').join(__dirname, '..', 'assets/items/poi', art + '.webp')), name + ' has its painting: ' + art);
console.log('seal-piece paintings ok');

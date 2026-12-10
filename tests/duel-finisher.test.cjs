'use strict';
// Round 687: each duel boss has its own basics (no player Strike or Guard in its deck) and, at half health, reveals its
// finisher face up: not playable for two turns, then played (only it) once; a snatch throws it away for good.
// Round 699: every boss in the game, each fought in its own world.
process.env.HARNESS_ONLY = '1'; process.env.DUEL = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  newGame(); configureRegion('city'); state.region = 'city';
  const fight = type => { const w = duelBossWorld(type); if (state.region !== w) { configureRegion(w); state.region = w; } state.battle = null; state.bosses = []; state.cleared = []; state.bossBackAt = {}; state.hp = state.maxHp = 400;
    const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === type)); state.room = k; startBattle(roomSpawns(k).find(s => s.type === type).uid); return state.battle; };
  o.every = Object.keys(enemies).filter(id => enemies[id].boss).filter(id => !DUEL_BOSSES[id]);
  for (const type of Object.keys(DUEL_BOSSES)) {
    const B = DUEL_BOSSES[type], b = fight(type), x = o[type] = { fin: B.finisher.id };
    x.noPlayerBasics = B.deck.every(e => e.id !== 'strike' && e.id !== 'guard');
    x.basics = B.deck.filter(e => e.basic).map(e => e.id + ':' + !!defs[e.id]);
    x.giftsClean = B.gifts.every(id => !B.deck.find(e => e.id === id && e.basic) && id !== B.finisher.id);
    x.finDef = !!defs[B.finisher.id] && duelPlanFor(b, { uid: 'f', id: B.finisher.id }).kind === B.finisher.kind;
    x.noFinEarly = !duelFinCard(b);
    // a card of yours brings it to half: the finisher shows at once
    b.enemy.hp = Math.floor(b.enemy.maxHp / 2) + 1; b.enemy.armor = 0; b.enemy.guard = 0; b.energy = 9; b.hand = [make('strike')]; playCard(0);
    x.revealed = !!duelFinCard(b) && !b.logs.some(l => /reveals/.test(l)) /* Round 699: no announcement */; x.ready = b.duel.fin && b.duel.fin.ready - b.turn;
    const plays = [];
    for (let i = 0; i < 4 && state.battle === b && b.phase === 'fight'; i++) {
      b.enemy.hp = Math.max(b.enemy.hp, 5); state.hp = 400; const t = b.turn, forced = enemyPlan(b).finisher === true; b.block = 999;
      endTurn(); plays.push([t, b.duel.last, forced]);
    }
    x.plays = plays; x.inHand = !!duelFinCard(b); x.inPiles = [...b.duel.draw, ...b.duel.discard].some(c => c.uid === DUEL_FIN_UID);
  }
  // snatch throws the finisher away for good
  configureRegion('city'); state.region = 'city';
  let b = fight('moonKnight'); b.enemy.hp = Math.floor(b.enemy.maxHp / 2); duelCheckFinisher(b);
  b.duel.fin.ready = b.turn; b.energy = 3; b.hand = [make('silverMirror')]; playCard(0);
  o.snatch = { gone: !duelFinCard(b), log: b.logs.some(l => /discards Eclipse Tide/.test(l)) };
  b.duel.draw = []; const before = b.duel.discard.length; duelDraw(b, 1); o.snatch.never = ![...b.duel.hand, ...b.duel.draw].some(c => c.uid === DUEL_FIN_UID);
  // Round 699: a ward counter ("breaks its twist") breaks a duel boss's finisher instead: revealed, it is thrown away; never shown again
  const wid = Object.keys(defs).find(id => defs[id].counterTo && defs[id].cx && defs[id].cx.ward && DUEL_BOSSES[defs[id].counterTo]), wb = defs[wid].counterTo;
  b = fight(wb); b.enemy.hp = Math.floor(b.enemy.maxHp / 2); duelCheckFinisher(b); const had = !!duelFinCard(b); b.energy = 9; b.hand = [make(wid)]; playCard(0);
  b.enemy.hp = Math.max(1, Math.floor(b.enemy.maxHp / 4)); duelCheckFinisher(b);
  o.ward = { card: wid, boss: wb, had, gone: !duelFinCard(b), text: /breaks its finisher/.test(rules(make(wid))) };
  configureRegion('city'); state.region = 'city';
  // stunned when it is due: it waits
  b = fight('crownSentinel'); b.enemy.hp = Math.floor(b.enemy.maxHp / 2); duelCheckFinisher(b); b.duel.fin.ready = b.turn; b.freeze = 1; b.block = 999; endTurn();
  o.stunWait = !!duelFinCard(b);
  return JSON.stringify(o); })()`));
assert.deepStrictEqual(r.every, [], 'every boss in the game fights as a card duel');
for (const [type, x] of Object.entries(r).filter(([k]) => !['snatch', 'stunWait', 'every', 'ward'].includes(k))) {
  assert(x.noPlayerBasics && x.basics.length === 2 && x.basics.every(s => s.endsWith(':true')), type + ' has its own basics: ' + JSON.stringify(x));
  assert(x.giftsClean && x.finDef && x.noFinEarly, type + ' finisher and gifts: ' + JSON.stringify(x));
  assert(x.revealed && x.ready === 2, type + ' reveals its finisher at half health, two turns ahead: ' + JSON.stringify(x));
  const fin = x.fin, at = x.plays.findIndex(p => p[1] === fin);
  assert(at === 2 && x.plays[2][2] && !x.plays[0][2] && !x.plays[1][2], type + ' plays the finisher on the third enemy turn, forced and shown: ' + JSON.stringify(x.plays));
  assert(x.plays.filter(p => p[1] === fin).length === 1 && !x.inHand && !x.inPiles, type + ' the finisher is played once: ' + JSON.stringify(x));
}
assert(r.snatch.gone && r.snatch.log && r.snatch.never, 'a snatch throws the finisher away: ' + JSON.stringify(r.snatch));
assert(r.stunWait, 'a stunned boss keeps its finisher for later');
assert(r.ward.had && r.ward.gone && r.ward.text, 'a ward counter breaks a duel boss\'s finisher: ' + JSON.stringify(r.ward));
console.log('duel-finisher ok', JSON.stringify(r));
// Round 699 (owner): a duel boss announces nothing: no forecast summary in his panel, only his cards.
{
  const h = run(`(()=>{newGame();configureRegion('city');state.playerLevel=8;const key=Object.keys(rooms).find(k=>roomSpawns(k).some(s=>s.type==='thornWarden'));const sp=roomSpawns(key).find(s=>s.type==='thornWarden');state.room=key;startBattle(sp.uid);const b=state.battle;return JSON.stringify({html:duelPanelHTML(b),logs:b.logs})})()`);
  const o = JSON.parse(h);
  assert(!/duel-note|Up to|plays one of these/i.test(o.html), 'no forecast summary in the duel panel');
  assert(!o.logs.some(l => /deck of cards|reveals|shuffles/.test(l)), 'no announcements in the log: ' + o.logs.join(' / '));
  console.log('ok: duel bosses announce nothing');
}

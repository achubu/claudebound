'use strict';
// Round 685: counter cards. Round 852 (owner: a counter answers the boss's DECK and still works against other bosses; never a
// card that only works fully against one enemy; each boss deck unique in its approach): a counter answers a kind of card
// (COUNTER_VS), and every boss deck leans on its own pair of kinds (DUEL_APPROACH).
process.env.HARNESS_ONLY = '1'; process.env.DUEL = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = { lean: [], pairs: [], answered: [], text: [], loot: [], named: [] };
  newGame();
  // every boss deck leans on its own pair: the first kind is its most common (non-basic cards), the second next
  const seen = new Set();
  for (const [id, [nm, a, b2]] of Object.entries(DUEL_APPROACH)) {
    const c = {}; for (const e of DUEL_BOSSES[id].deck) if (!e.basic) for (const k of counterKindsOf(e)) c[k] = (c[k] || 0) + e.n;
    const others = Object.entries(c).filter(([k]) => k !== a && k !== b2).map(([, n]) => n), top = Math.max(0, ...others);
    if (!((c[a] || 0) >= (c[b2] || 0) && (c[b2] || 0) > top)) o.lean.push(id + ' ' + JSON.stringify(c));
    if (seen.has(a + '+' + b2)) o.pairs.push(id); seen.add(a + '+' + b2);
  }
  o.allBosses = Object.keys(DUEL_BOSSES).filter(id => !DUEL_APPROACH[id]);
  // each boss's main kind is answered by a counter found in its own world
  const city = new Set(['thornWarden', 'moonKnight', 'crownSentinel']);
  for (const [id, [, a]] of Object.entries(DUEL_APPROACH)) { const w = city.has(id) ? 'city' : duelBossWorld(id);
    if (!Object.keys(defs).some(k => defs[k].counterVs === a && VARIETY_POOLS[w].includes(k))) o.answered.push(id + ':' + a); }
  for (const [id, name, , , , , vs, w] of COUNTER_DEFS) { if (!VARIETY_POOLS[w].includes(id)) o.loot.push(id); if (!/⚑ Counters/.test(rules(make(id))) || !COUNTER_VS[vs]) o.text.push(id);
    if (Object.keys(defs).filter(k => defs[k].name === name).length !== 1) o.named.push(id); }
  o.noBossCards = Object.keys(defs).filter(k => defs[k].counterTo);
  const fight = (w, type) => { configureRegion(w); state.region = w; state.battle = null; state.bosses = []; state.cleared = []; state.bossBackAt = {}; state.hp = state.maxHp = 900;
    const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === type)); state.room = k; startBattle(roomSpawns(k).find(s => s.type === type).uid); const b = state.battle; b.energy = 9; return b; };
  const play = (b, id) => { b.hand = [make(id)]; b.energy = 9; playCard(0); };
  const dmg = (b, id) => duelPlanFor(b, { uid: 't-' + id, id }).damage;
  // heavy: a counter made for the Mainspring Colossus works on any boss's heavy cards
  o.heavy = {};
  for (const [w, boss, card] of [['chronospire', 'mainspringColossus', 'chronoSpike'], ['sky', 'zenithRoc', 'tempestSurge']]) {
    const b = fight(w, boss), full = dmg(b, card), strike = dmg(b, DUEL_BOSSES[boss].deck.find(e => e.basic && e.kind === 'attack').id); play(b, 'spannerInTheWorks');
    o.heavy[boss] = { full, cut: dmg(b, card), strike, strikeAfter: dmg(b, DUEL_BOSSES[boss].deck.find(e => e.basic && e.kind === 'attack').id) }; }
  // guard: Block and Armor gone, his Block halved
  { const b = fight('vespera', 'arcSentinel'); b.enemy.guard = 9; b.enemy.armor = 4; const g0 = duelSpec(b, 'arcBulwark').guard; play(b, 'arcBreaker');
    o.guard = { guard: b.enemy.guard, armor: b.enemy.armor, g0, g1: duelSpec(b, 'arcBulwark').guard }; }
  // heal, draw, afflict: on another world's boss than the one the card was made for
  { const b = fight('wilds', 'elarisTyrant'); const h0 = duelSpec(b, 'bloomMend').heal; play(b, 'steadfastSecond'); o.heal = [h0, duelSpec(b, 'bloomMend').heal]; }
  { const b = fight('vespera', 'resonantPhantom'); const d0 = duelSpec(b, 'squallStep').draw; play(b, 'causalLock'); b.duel.hand = []; duelDraw(b, DUEL_HAND + 1); o.draw = [d0, duelSpec(b, 'squallStep').draw || 0, b.duel.hand.length]; }
  { const b = fight('vespera', 'stormTyrant'); const r0 = duelSpec(b, 'thunderhead').rider, m0 = duelSpec(b, 'thunderhead').mult; play(b, 'borrowedHour'); o.afflict = [r0, duelSpec(b, 'thunderhead').rider || null, duelSpec(b, 'crystalAegis').guard > 0, +(duelSpec(b, 'thunderhead').mult / m0).toFixed(3)]; }
  // finisher: thrown away for good
  { const b = fight('sky', 'stormbellWarden'); b.enemy.hp = Math.floor(b.enemy.maxHp / 2); duelCheckFinisher(b); const had = !!duelFinCard(b); play(b, 'hourglassShard');
    b.enemy.hp = Math.max(1, Math.floor(b.enemy.maxHp / 4)); duelCheckFinisher(b); o.finisher = { had, gone: !duelFinCard(b) }; }
  // a regular enemy: quick attacks cut by a quarter; played twice, it starts once
  { configureRegion('city'); state.region = 'city'; state.battle = null; const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => !s.boss)); state.room = k; startBattle(roomSpawns(k).find(s => !s.boss).uid);
    const b = state.battle; let t = b.turn; for (let i = 0; i < 9 && !(['attack', 'elemental'].includes(enemyPlan(b, t).kind) && enemyPlan(b, t).damage > 0); i++) t++;
    const full = enemyPlan(b, t).damage; play(b, 'silverMirror'); const logs = b.logs.length; play(b, 'silverMirror');
    o.regular = { full, cut: enemyPlan(b, t).damage, once: b.logs.slice(logs).filter(l => /^⚑/.test(l)).length }; }
  o.useful = { yes: (() => { const b = fight('chronospire', 'mainspringColossus'); return counterUseful(b, 'heavy'); })(), no: (() => { const b = fight('vespera', 'arcSentinel'); return counterUseful(b, 'heal'); })() };
  return JSON.stringify(o); })()`));
assert.deepStrictEqual(r.lean, [], 'every boss deck leans on its own pair of kinds');
assert.deepStrictEqual(r.pairs, [], 'no two bosses share an approach');
assert.deepStrictEqual(r.allBosses, [], 'every duel boss has an approach');
assert.deepStrictEqual(r.answered, [], 'each boss\'s main kind is answered by a counter in its world');
assert.deepStrictEqual(r.loot, [], 'counters are loot in their world');
assert.deepStrictEqual(r.text, [], 'counters say ⚑ Counters on the card');
assert.deepStrictEqual(r.named, [], 'every counter is its own card');
assert.deepStrictEqual(r.noBossCards, [], 'no card names a boss any more');
for (const [boss, h] of Object.entries(r.heavy)) {
  assert(Math.abs(h.cut - h.full * 0.5) <= 1.5 && h.cut < h.full, boss + ': heavy cards deal half: ' + JSON.stringify(h));
  assert.strictEqual(h.strikeAfter, h.strike, boss + ': other attacks untouched');
}
assert(r.guard.guard === 0 && r.guard.armor === 0 && r.guard.g0 > 0 && !r.guard.g1, 'guard: ' + JSON.stringify(r.guard));
assert(r.heal[0] > 0 && !r.heal[1], 'heal: ' + r.heal);
assert(r.draw[0] > 0 && r.draw[1] === 0 && r.draw[2] === 2, 'draw: ' + r.draw);
assert(r.afflict[0] && r.afflict[1] === null && r.afflict[2] && r.afflict[3] === 0.75, 'afflict: ' + r.afflict);
assert(r.finisher.had && r.finisher.gone, 'finisher: ' + JSON.stringify(r.finisher));
assert(r.regular.cut === Math.max(1, Math.round(r.regular.full * 0.75)) && r.regular.once === 0, 'a regular enemy, once: ' + JSON.stringify(r.regular));
assert(r.useful.yes && !r.useful.no, 'the bot plays a counter only where the deck uses that kind: ' + JSON.stringify(r.useful));
console.log('counter-cards ok', JSON.stringify(r));

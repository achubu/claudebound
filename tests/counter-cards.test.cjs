'use strict';
// Round 685: counter cards for the bosses of worlds 2-6 (Round 686: and Neon Aftermath's mini-bosses).
process.env.HARNESS_ONLY = '1'; process.env.BOSS_TWISTS = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = { missing: [], text: [], loot: [] };
  newGame();
  // every boss outside world 1 has at least one counter, each with its own card, in its own world's loot
  const by = {}; for (const [id] of COUNTER_DEFS) (by[defs[id].counterTo] = by[defs[id].counterTo] || []).push(id);
  for (const w of WORLD_ORDER) { configureRegion(w); // Round 686: the city's mini-bosses too (the Thorn Warden's counters are in duel-boss.js)
    for (const k of Object.keys(rooms)) for (const s of roomSpawns(k)) if (s.boss && !by[s.type] && s.type !== 'thornWarden') o.missing.push(w + ':' + s.type); }
  for (const [id, , , , , , boss, , w] of COUNTER_DEFS) { if (!VARIETY_POOLS[w].includes(id)) o.loot.push(id); if (!/⚑/.test(rules(make(id)))) o.text.push(id); }
  o.unique = new Set(COUNTER_DEFS.map(d => d[1])).size === COUNTER_DEFS.length;
  o.clash = COUNTER_DEFS.filter(d => Object.keys(defs).filter(k => defs[k].name === d[1]).length !== 1 || defs[d[0]].counterTo !== d[6]).map(d => d[0]);
  const fight = (w, type) => { configureRegion(w); state.region = w; state.battle = null; state.bosses = []; state.cleared = []; state.bossBackAt = {}; state.hp = state.maxHp = 400;
    const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === type)); state.room = k; startBattle(roomSpawns(k).find(s => s.type === type).uid); const b = state.battle; b.energy = 9; return b; };
  // ward: the Bloom Tyrant's Eclipse is gone; sap 25: it deals a quarter less for the rest of the fight
  let b = fight('elaris', 'bloomTyrant'); for (let t = 1; t < 9 && !(enemyPlan(b, b.turn).damage > 0); t++) b.turn++; const tw0 = !!bossTwist(b), full = enemyPlan(b).damage; b.hand = [make('noonshadeVeil')]; playCard(0);
  o.ward = { before: tw0, after: !!bossTwist(b), full, sapped: enemyPlan(b).damage };
  for (let t = 0; t < 9 && !(enemyPlan(b, b.turn + 1).damage > 0); t++) b.turn++; o.ward.later = enemyPlan(b, b.turn + 1).damage; o.ward.laterFull = (() => { const s = b.counterSap; b.counterSap = 0; const v = enemyPlan(b, b.turn + 1).damage; b.counterSap = s; return v; })();
  // halve: Mooring Spike, the Tidebound Warden's next move deals half
  b = fight('wilds', 'tideboundWarden'); for (let t = 1; t < 9 && !(enemyPlan(b, b.turn).damage > 0); t++) b.turn++; const f2 = enemyPlan(b).damage; b.hand = [make('mooringSpike')]; playCard(0); o.halve = { full: f2, half: enemyPlan(b).damage };
  // double + strip: Sunpiercer against him and against someone else
  b = fight('elaris', 'bloomTyrant'); b.enemy.guard = 0; let hp = b.enemy.hp; b.hand = [make('sunpiercer')]; playCard(0); const vs = hp - b.enemy.hp, armor = b.enemy.armor; hp = b.enemy.hp; b.enemy.guard = 0; b.hand = [make('sunpiercer')]; playCard(0); const again = hp - b.enemy.hp;
  b = fight('elaris', 'galeSovereign'); b.enemy.armor = 0; b.enemy.guard = 0; hp = b.enemy.hp; b.hand = [make('sunpiercer')]; playCard(0); o.double = { vs, other: hp - b.enemy.hp, armor, again };
  // stun: it skips its next move
  b = fight('elaris', 'galeSovereign'); b.hand = [make('bellSilencer')]; playCard(0); const hp0 = state.hp; b.block = 0; b.hand = []; endTurn(); o.stun = { lost: hp0 - state.hp, log: b.logs.some(l => /Frozen/.test(l)) };
  // draw / energy
  b = fight('sky', 'stormbellWarden'); b.hand = [make('groundingRod')]; b.energy = 3; const n0 = b.hand.length; playCard(0); o.extra = { hand: b.hand.length, energy: b.energy };
  return JSON.stringify(o); })()`));
assert.deepStrictEqual(r.missing, [], 'every boss of worlds 2-6 has a counter');
assert.deepStrictEqual(r.loot, [], 'counters are loot in their world');
assert.deepStrictEqual(r.text, [], 'counters say ⚑ on the card');
assert(r.unique, 'every counter is its own card');
assert.deepStrictEqual(r.clash, [], 'no counter takes another card\'s id or name');
assert(r.ward.before && !r.ward.after && r.ward.sapped === Math.max(1, Math.round(r.ward.full * 0.75)), 'ward + sap: ' + JSON.stringify(r.ward));
assert(r.ward.later === Math.max(1, Math.round(r.ward.laterFull * 0.75)), 'sap lasts the fight: ' + JSON.stringify(r.ward));
assert(r.halve.half === Math.max(1, Math.round(r.halve.full / 2)), 'halve: ' + JSON.stringify(r.halve));
assert(r.double.armor === 0 && r.double.vs >= 2 * r.double.other - 1, 'double + strip: ' + JSON.stringify(r.double));
assert(r.double.again === r.double.other, 'the second play is the plain card: ' + JSON.stringify(r.double));
assert(r.stun.lost === 0 && r.stun.log, 'stun: ' + JSON.stringify(r.stun));
assert(r.extra.hand === 0 && r.extra.energy === 4, 'draw and energy: ' + JSON.stringify(r.extra));
console.log('counter-cards ok', JSON.stringify(r));

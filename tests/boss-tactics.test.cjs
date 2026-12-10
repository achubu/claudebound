'use strict';
// Round 687: non-duel bosses pick each move by rules (assets/boss-tactics.js) instead of walking a fixed loop; a move is
// decided once (when first forecast) and then kept, so the battle screen's "next turn" stays true.
process.env.HARNESS_ONLY = '1'; process.env.TACTICS = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  newGame(); configureRegion('elaris'); state.region = 'elaris';
  const fight = type => { state.battle = null; state.bosses = []; state.cleared = []; state.bossBackAt = {}; state.hp = state.maxHp = 400;
    const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === type)); state.room = k; startBattle(roomSpawns(k).find(s => s.type === type).uid); return state.battle; };
  // full health: it starts with 95% of its usual health
  let b = fight('bloomTyrant'); const full = Math.round(b.enemy.maxHp / 0.95); o.hp = { max: b.enemy.maxHp, full: b.enemy.hp === b.enemy.maxHp };
  // a long fight: charge is always followed by its charged strike, nothing three times running, forecasts kept
  const kinds = [], kept = []; b.enemy.hp = b.enemy.maxHp = 100000;
  for (let i = 0; i < 24 && state.battle === b; i++) { const next = enemyPlan(b, b.turn + 1).kind; state.hp = 400; b.block = 999; kinds.push(enemyPlan(b).kind); endTurn(); kept.push(enemyPlan(b).kind === next); }
  o.kinds = kinds; o.kept = kept.every(Boolean);
  o.unleash = kinds.every((k, i) => i === 0 || kinds[i - 1] !== 'charge' || k === 'elemental');
  o.noTriple = kinds.every((k, i) => i < 2 || !(k === kinds[i - 1] && k === kinds[i - 2]));
  o.pattern = JSON.stringify(BOSS_PATTERNS.bloomTyrant);
  // hurt: it braces (guards) if it hasn't guarded in its last three moves
  b = fight('bloomTyrant'); b.tactics = { kinds: { 1: 'attack', 2: 'charge', 3: 'elemental' }, why: {}, cursor: 0 }; b.turn = 4; b.enemy.hp = Math.floor(b.enemy.maxHp * 0.4);
  o.brace = [enemyPlan(b, 4).kind, enemyPlan(b, 4).tactic];
  // you are low: no guarding or gathering energy, it strikes
  b = fight('bloomTyrant'); state.hp = 100; b.tactics = { kinds: { 1: 'guard', 2: 'attack' }, why: {}, cursor: 1 }; b.turn = 3;
  const k3 = enemyPlan(b, 3); o.kill = [k3.kind, k3.tactic]; b.block = 999; endTurn(); o.killLog = b.logs.some(l => /goes for the kill/.test(l));
  // duel bosses and the harness default are left alone
  o.thorn = (() => { configureRegion('city'); state.region = 'city'; globalThis.NO_DUEL = 0; const t = fight('thornWarden'); return !!t.duel && !t.tacticsHp && enemyPlan(t).kind === 'hidden'; })();
  globalThis.NO_DUEL = 1; /* (Round 699: every boss duels; tactics are for fights without a duel) */ globalThis.NO_TACTICS = 1; configureRegion('elaris'); state.region = 'elaris'; b = fight('bloomTyrant'); o.off = !b.tactics && !b.tacticsHp && enemyPlan(b).kind === BOSS_PATTERNS.bloomTyrant[0];
  return JSON.stringify(o); })()`));
assert(r.hp.full, 'starts at full health: ' + JSON.stringify(r.hp));
assert(r.kept, 'a forecast move is kept: ' + JSON.stringify(r.kinds));
assert(r.unleash && r.noTriple, 'charge then its strike; nothing three times running: ' + JSON.stringify(r.kinds));
assert(new Set(r.kinds).size >= 3, 'it varies its moves: ' + JSON.stringify(r.kinds));
assert(r.pattern === JSON.stringify(['guard', 'charge', 'elemental', 'attack', 'charge', 'elemental']), 'the pattern table is restored: ' + r.pattern);
assert.deepStrictEqual(r.brace, ['guard', 'brace'], 'a hurt boss braces');
assert(r.kill[0] === 'attack' && r.kill[1] === 'kill' && r.killLog, 'a low player is struck, not waited on: ' + JSON.stringify(r));
assert(r.thorn, 'the Thorn Warden keeps its card duel');
assert(r.off, 'NO_TACTICS turns it off');
console.log('boss-tactics ok', JSON.stringify(r));

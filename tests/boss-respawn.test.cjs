'use strict';
// Round 644 (owner: "enemies should respawn, so should bosses"): a beaten boss or mini-boss comes back ten minutes
// after its defeat (BOSS_RESPAWN_MS); it still counts as beaten (portals, gates, deck slots), and its first-kill rewards
// (the mini-boss's Upgrade Crystal, its unique card) are not given again. A comeback never starts a fight on arrival.
const assert = require('assert');
process.env.HARNESS_ONLY = '1';
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { newGame(); configureRegion('city');
  const findRoom = t => Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === t));
  const fight = t => { state.room = findRoom(t); const s = roomSpawns(state.room).find(s => s.type === t);
    state.battle = null; startBattleBeforeRematch(s.uid); const b = state.battle; b.enemy.hp = 0; winBattle(); state.battle = null; return { b, s }; };
  const out = {};
  const m0 = materials(), pool0 = state.pool.length;
  const first = fight('crownSentinel');
  out.firstCrystal = materials() - m0; out.firstUnique = !!first.b.uniqueDrop; out.firstRematch = first.b.rematch;
  out.goneAfterWin = !spawnAvailable(first.s); out.beaten = state.bosses.includes('crownSentinel');
  out.tenMinutes = BOSS_RESPAWN_MS === 600000; for (let i = 0; i < 30; i++) tickCooldowns(); out.stillGone = !spawnAvailable(first.s);
  const now = Date.now, t0 = now(); Date.now = () => t0 + BOSS_RESPAWN_MS - 1000; out.stillGone = out.stillGone && !spawnAvailable(first.s);
  Date.now = () => t0 + BOSS_RESPAWN_MS + 1000; out.back = spawnAvailable(first.s); Date.now = now; state.bossBackAt.crownSentinel = 0;
  const m1 = materials(); const again = fight('crownSentinel');
  out.rematch = again.b.rematch; out.rematchCrystal = materials() - m1 - (again.b.lootType === 'crystal' ? 1 : 0);
  out.rematchUnique = !!again.b.uniqueDrop; out.rematchXp = again.b.xpGain; out.bossesOnce = state.bosses.filter(x => x === 'crownSentinel').length;
  state.bossBackAt.crownSentinel = 0;
  // arrival grace: entering the room and touching the boss at once does not start a rematch
  state.room = findRoom('crownSentinel'); renderWorld(); const s = roomSpawns(state.room).find(s => s.type === 'crownSentinel');
  startBattle(s.uid); out.graceBlocked = !state.battle;
  const fw = fight('thornWarden'); out.wardenGone = !spawnAvailable(fw.s);
  state.bossBackAt.thornWarden = Date.now() - 1; out.wardenBack = spawnAvailable(fw.s);
  out.portalStill = state.bosses.includes('thornWarden');
  return JSON.stringify(out); })()`));
assert.strictEqual(r.firstCrystal, 1, 'first kill gives the mini-boss crystal');
assert(r.firstUnique && r.firstRematch === false, 'first kill gives the unique card');
assert(r.goneAfterWin && r.beaten, 'beaten boss is gone and counted');
assert(r.tenMinutes && r.stillGone && r.back, 'it comes back after ten minutes, not after room moves');
assert(r.rematch === true && r.rematchCrystal === 0 && !r.rematchUnique, 'a rematch gives no first-kill rewards');
assert(r.rematchXp > 0, 'a rematch still gives XP');
assert.strictEqual(r.bossesOnce, 1, 'state.bosses lists it once');
assert(r.graceBlocked, 'no rematch on arrival');
assert(r.wardenGone && r.wardenBack && r.portalStill, 'final bosses come back too and the portal stays open');
console.log('boss-respawn ok', JSON.stringify(r));

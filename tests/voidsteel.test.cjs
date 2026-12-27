'use strict';
// Round 885: the Voidsteel set (assets/voidsteel.js). Off in the game until its pictures exist (VOIDSTEEL_LIVE); this test
// installs it and checks: six pieces, one per slot, never door pieces; a piece drops from a Chronospire boss or mini-boss only
// after its final boss has fallen; the set bonus at 2, 4 and 6 pieces; Void Surge once per fight.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  o.live = VOIDSTEEL_LIVE; o.beforeInstall = Object.keys(GEAR).filter(k => GEAR[k].set).length;
  const ids = voidsteelInstall(); o.slots = ids.map(id => GEAR[id].slot).sort().join();
  newGame(); state.region = 'chronospire'; configureRegion('chronospire');
  o.doors = gearOf('chronospire').filter(id => GEAR[id].set);
  // set bonus
  const base = { armor: gearStat('armor'), attack: gearStat('attack') };
  state.relics.push(...ids); ensureGear();
  const wear = n => { for (const s of GEAR_SLOTS) state.gear[s] = null; ids.slice(0, n).forEach(id => { state.gear[GEAR[id].slot] = id; }); };
  o.bonus = [0, 2, 4, 6].map(n => { wear(n); return [voidsteelWorn(), gearStat('armor'), gearStat('attack')]; });
  o.text = (wear(6), gearText('voidsteelGauntlets'));
  // drops: a boss win before and after the final boss has fallen
  state.relics = state.relics.filter(id => !GEAR[id] || !GEAR[id].set); ensureGear();
  const boss = WORLD_BOSS_ROOMS.chronospire[1];
  const fight = () => { state.battle = null; state.bossBackAt = {}; state.hp = state.maxHp = 200; const room = WORLD_BOSS_ROOMS.chronospire[0]; state.room = room;
    const s = roomSpawns(room).find(x => x.boss); startBattle(s.uid); const b = state.battle; b.enemy.hp = 1; b.phase = 'fight'; winBattle(); return b; };
  state.bosses = (state.bosses || []).filter(x => x !== boss); fight(); o.firstWin = voidsteelMissing().length;
  const got = []; for (let i = 0; i < 7; i++) { const b = fight(); got.push((b.gearWon || []).filter(id => GEAR[id].set).length); }
  o.got = got; o.missingAfter = voidsteelMissing().length;
  // elsewhere: no drop
  o.elsewhereOpen = voidsteelOpen();
  // Void Surge: start a turn below half health with six pieces worn
  wear(6); state.region = 'chronospire'; configureRegion('chronospire');
  state.battle = null; const room = Object.keys(rooms).find(k => roomSpawns(k).some(x => !x.boss)); state.room = room; state.hp = state.maxHp = 200;
  startBattle(roomSpawns(room).find(x => !x.boss).uid); const b = state.battle; b.enemy.hp = b.enemy.maxHp = 500; state.hp = 60;
  const e0 = b.enemy.hp; endTurn(); o.surge = { fired: !!b.voidSurge, dealt: e0 - b.enemy.hp, block: b.block, hp: state.hp };
  const e1 = b.enemy.hp; state.hp = 50; endTurn(); o.surgeOnce = b.logs.filter(l => l.includes('Void Surge')).length;
  return JSON.stringify(o); })()`));
assert.strictEqual(r.live, false, 'off in the game until its pictures exist');
assert.strictEqual(r.beforeInstall, 0, 'not in GEAR while off');
assert.strictEqual(r.slots, 'belt,boots,gloves,helmet,pants,shirt', 'six pieces, one per slot');
assert.deepStrictEqual(r.doors, [], 'never a door piece');
assert.deepStrictEqual(r.bonus.map(x => x[0]), [0, 2, 4, 6], 'pieces worn counted');
const [b0, b2, b4, b6] = r.bonus;
assert(b2[1] >= b0[1] + 1, '2 pieces: +1 Armor (' + JSON.stringify(r.bonus) + ')');
assert(b4[2] >= b2[2] + 2, '4 pieces: +2 attack-card damage (' + JSON.stringify(r.bonus) + ')');
assert(/Voidsteel set \(6\/6 worn\)/.test(r.text) && /Void Surge/.test(r.text), 'the Gear screen shows the set bonus: ' + r.text);
assert.strictEqual(r.firstWin, 6, "the final boss's first win drops nothing");
assert.deepStrictEqual(r.got, [1, 1, 1, 1, 1, 1, 0], 'one piece a win after that, until the set is complete');
assert.strictEqual(r.missingAfter, 0, 'the whole set collected');
assert(r.surge.fired && r.surge.dealt >= 12 && r.surge.block >= 12, 'Void Surge fires below half health: ' + JSON.stringify(r.surge));
assert.strictEqual(r.surgeOnce, 1, 'Void Surge once per fight');
console.log('PASS voidsteel: six pieces, set bonus 2/4/6, drops after the Chronospire falls (' + r.got.join('') + '), Void Surge ' + r.surge.dealt);

// Round 890: Leaders (shown to players as Vanguards), a card outside the deck that opens each fight, strengthens its own world's cards (the loose rule) and acts
// once a turn for 1 energy; the Wayfarer from the start, each world's Leader from its final boss.
const assert = require('node:assert');
const { run } = require('./expansion.test.cjs');
const out = run(`(() => {
const realRandom = Math.random; Math.random = () => 0.99;
function fight(leader) {
  newGame(); state.playerLevel = 10; state.talents = {}; syncTalentVitals(false); state.hp = 60; state.maxHp = 100; state.cooldowns = {};
  if (leader) { state.leaders.push(leader); assert(chooseLeader(leader), 'can choose ' + leader); }
  state.room = '1,5'; state.battle = null; state.bossBackAt = {};
  startBattle(roomSpawns(state.room).find(s => !s.boss).uid);
  const b = state.battle; b.enemy = { ...b.enemy, element: null, armor: 0, guard: 0, hp: 500, maxHp: 500, boss: false, elite: false };
  return b;
}
// a new journey starts with the Wayfarer, and only it
newGame(); assert.deepEqual(state.leaders, ['wayfarer']); assert.equal(state.leader, 'wayfarer');
assert(!chooseLeader('city'), 'a Leader not yet earned cannot be chosen');
// the Wayfarer: no opening, no bonus, Steady Footing for 1 energy once a turn
let b = fight(); assert.equal(b.leader, 'wayfarer'); assert.equal(b.block, 0, 'no opening');
b.hand = [make('strike')]; let hp = b.enemy.hp; playCard(0); assert.equal(hp - b.enemy.hp, stat(make('strike')).damage, 'no world bonus');
let e = b.energy; assert(useLeader(), 'the ability works'); assert.equal(b.energy, e - 1, 'for 1 energy'); assert.equal(b.block, 5, 'Steady Footing: 5 Block');
assert(!useLeader(), 'once a turn'); assert.equal(b.block, 5);
assert(!b.hand.concat(b.draw, b.discard, b.exhaust).some(c => /^__leader/.test(c.id)), 'the Leader never enters a pile');
assert(!Object.keys(defs).some(k => /^__leader/.test(k)), 'and is no card in the game');
b.turn++; assert(leaderReady(b), 'ready again next turn');
b.energy = 0; assert(!useLeader(), 'not without energy');
// Vex (Neon Aftermath): opening Hack 2; Neon Aftermath cards +2; other worlds' cards unchanged
b = fight('city'); assert.equal(b.glitch, 2, 'Vex opens with Hack 2');
const cityCard = expansionCardIds('city').find(id => defs[id].tiers[0].damage && !defs[id].tiers[0].hits && !defs[id].tiers[0].modes && !defs[id].tiers[0].amplify && !defs[id].tiers[0].follow && defs[id].cost <= 2);
assert.equal(cardHomeWorld(cityCard), 'city');
b.hand = [make(cityCard)]; b.energy = 5; hp = b.enemy.hp; const base = defs[cityCard].tiers[0].damage + attackBonus();
playCard(0); assert.equal(hp - b.enemy.hp, base + LEADER_BONUS, 'a Neon Aftermath attack gets +' + LEADER_BONUS);
const skyGuard = expansionCardIds('sky').find(id => defs[id].kind === 'Defense' && defs[id].tiers[0].block && !defs[id].tiers[0].tailwind && !defs[id].tiers[0].bind && !defs[id].tiers[0].shock);
if (skyGuard) { b.hand = [make(skyGuard)]; b.energy = 5; const bl = b.block; playCard(0); assert.equal(b.block - bl, defs[skyGuard].tiers[0].block, 'a Sky Isles card gets no bonus with Vex'); }
const cityGuard = expansionCardIds('city').find(id => id === 'proxyShield');
b.hand = [make(cityGuard)]; b.energy = 5; let bl = b.block; playCard(0); assert.equal(b.block - bl, defs[cityGuard].tiers[0].block + LEADER_BONUS, 'a Neon Aftermath defence gets +' + LEADER_BONUS + ' Block');
b.energy = 5; hp = b.enemy.hp; const g = b.glitch || 0; useLeader(); assert(hp - b.enemy.hp >= 4, 'Backdoor Jab deals damage');
// every Leader's opening and ability play without error
for (const id of Object.keys(LEADERS)) { b = fight(id === 'wayfarer' ? null : id); b.energy = 5; b.turn = 2; assert(useLeader(), id + ' acts'); assert(Number.isFinite(b.enemy.hp)); assert.equal(state.battle, b); }
// earned from each world's final boss, once, and waiting until chosen
newGame(); state.battle = null;
for (const [w, room] of Object.entries(WORLD_BOSS_ROOMS)) {
  state.battle = { id: room[1], enemy: { ...enemies[room[1]], boss: true, hp: 0 }, phase: 'fight', hand: [], draw: [], discard: [], exhaust: [], logs: [], special: [] };
  try { winBattle(); } catch (err) { }
  assert(state.leaders.includes(w), w + "'s final boss gives its Leader");
}
assert.equal(state.leader, 'wayfarer', 'a new Leader waits until chosen');
assert.equal(new Set(state.leaders).size, state.leaders.length, 'each once');
// old saves get the Wayfarer
const old = { ...state }; delete old.leaders; delete old.leader; leaderEnsure(old); assert.deepEqual(old.leaders, ['wayfarer']);
Math.random = realRandom;
return Object.keys(LEADERS).length;
})()`);
console.log('PASS: Leaders (' + out + '): opening, loose world bonus, once-a-turn ability, earned from final bosses');

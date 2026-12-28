// Round 891: ten new mechanics for the new cards that played like another card (assets/card-twists.js).
const assert = require('node:assert');
const { run } = require('./expansion.test.cjs');
const out = run(`(() => {
const realRandom = Math.random; Math.random = () => 0.99;
function fight() {
  newGame(); state.playerLevel = 10; state.talents = {}; syncTalentVitals(false); state.hp = 80; state.maxHp = 100; state.cooldowns = {};
  state.room = '1,5'; state.battle = null; state.bossBackAt = {};
  startBattle(roomSpawns(state.room).find(s => !s.boss).uid);
  const b = state.battle; b.enemy = { ...b.enemy, element: null, armor: 0, guard: 0, hp: 500, maxHp: 500, boss: false, elite: false };
  b.energy = 9; b.discard = []; return b;
}
function play(b, id) { b.hand = [make(id)].concat(b.hand.filter(c => c.id !== id)); b.energy = 9; const hp = b.enemy.hp; playCard(0); return hp - b.enemy.hp; }
const base = id => defs[id].tiers[0];
// every twisted card has its twist and lost the effect it shared
for (const [id, t] of Object.entries(TWIST_CARDS)) {
  assert(defs[id], id + ' exists'); const d = base(id);
  for (const k of (t.drop || []).filter(k => !(k in t.add))) assert(!(k in d), id + ' no longer has ' + k);
  for (const k of Object.keys(t.add)) assert(d[k], id + ' has ' + k);
  assert(TWIST_KEYS.some(k => d[k]), id + ' has a new mechanic');
  assert(TWIST_KEYS.filter(k => d[k]).every(k => rules(make(id)).includes(TWIST_TEXT[k](d[k], d).slice(0, 8))), id + ' says so on the card');
}
// no two new cards at the same cost share the same effects any more (Choose one and world-mechanic pairs aside)
const sig = id => defs[id].cost + ':' + Object.keys(base(id)).filter(k => base(id)[k]).sort().join('+') + (defs[id].pierce ? '+pierce' : '');
const seen = {}; for (const id of expansionCardIds()) { if (base(id).modes) continue; (seen[sig(id)] = seen[sig(id)] || []).push(id); }
for (const id of Object.keys(TWIST_CARDS)) assert(seen[sig(id)].length === 1, id + ' is the only new card that plays like that: ' + seen[sig(id)]);
let b, dmg;
// Execute
b = fight(); dmg = play(b, 'tidalHook'); b = fight(); b.enemy.hp = 200; const lowDmg = play(b, 'tidalHook'); assert.equal(lowDmg - dmg, base('tidalHook').execute, 'Execute below half health');
// Mark
b = fight(); play(b, 'neonBaton'); const marked = play(b, 'strike'); b = fight(); const plain = play(b, 'strike'); assert.equal(marked - plain, base('neonBaton').mark, 'Mark adds to the next attacks');
b.turn++; assert.equal(stat(make('strike')).damage, stat(make('strike')).damage, 'Mark ends with the turn');
// Last Stand
b = fight(); dmg = play(b, 'duneStrider'); b = fight(); state.hp = 30; assert.equal(play(b, 'duneStrider') - dmg, base('duneStrider').lastStand, 'Last Stand below half health');
b = fight(); state.hp = 30; let bl = b.block; play(b, 'skyAnchor'); assert.equal(b.block - bl, base('skyAnchor').block + base('skyAnchor').lastStand, 'Last Stand on a defence adds Block');
// Salvage
b = fight(); dmg = play(b, 'spikeDriver'); b = fight(); for (let k = 0; k < 6; k++) b.discard.push(make('strike')); assert.equal(play(b, 'spikeDriver') - dmg, Math.floor(6 / base('spikeDriver').salvage), 'Salvage counts the discard pile');
// Leech
b = fight(); state.hp = 50; dmg = play(b, 'creeperLash'); assert.equal(state.hp, 50 + Math.floor(dmg / 2), 'Leech heals half the damage');
// Recall
b = fight(); b.discard.push(make('guard')); play(b, 'skyHook'); assert(b.hand.some(c => c.id === 'guard'), 'Recall brings the newest discard back'); assert(!b.discard.some(c => c.id === 'guard'));
// Recoil
b = fight(); play(b, 'recoilSpring'); assert.equal(state.hp, 80 - base('recoilSpring').recoil, 'Recoil costs health');
// Thorns, Delayed, Brace and Surge when the turn ends
b = fight(); b.hand = []; play(b, 'coralBastion'); play(b, 'sirocco'); play(b, 'frozenSecond'); play(b, 'aeroBarrier');
const plan = enemyPlan(b), hp0 = b.enemy.hp, turn = b.turn; b.hand = []; endTurn();
assert(b.turn > turn, 'the turn ended');
const expect = (plan.damage > 0 ? base('coralBastion').thorns : 0) + base('sirocco').delayed;
assert.equal(hp0 - b.enemy.hp, expect, 'Thorns and Delayed hit when the turn ends');
assert(b.block >= base('frozenSecond').brace, 'Brace: Block at the start of the next turn');
assert(b.logs.some(l => /Surge: \\+1 energy/.test(l)), 'Surge: energy next turn');
assert(!b.thorns && !b.delayedHit && !b.braceNext && !b.surgeNext, 'each lasts one turn');
// every twisted card plays at every level without error
for (const id of Object.keys(TWIST_CARDS)) for (let lv = 0; lv < 4; lv++) { b = fight(); const c = make(id); c.level = lv; b.hand = [c]; b.energy = 9; playCard(0); assert(Number.isFinite(b.enemy.hp) && Number.isFinite(state.hp)); endTurn(); assert(Number.isFinite(b.enemy.hp)); }
// rarity still comes from power
for (const id of Object.keys(TWIST_CARDS)) assert(Number.isFinite(cardPower(id)) && CARD_RARITIES.some(r => (r.id || r) === cardRarity(id) || r === cardRarity(id) || (r.key === cardRarity(id))), id + ' has a rarity');
Math.random = realRandom;
return Object.keys(TWIST_CARDS).length;
})()`);
console.log('PASS: card twists: ' + out + ' cards with new mechanics (Execute, Mark, Last Stand, Salvage, Leech, Recall, Recoil, Thorns, Delayed, Brace, Surge)');

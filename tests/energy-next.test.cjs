// Round 901: new ways to start next turn with 4 energy (assets/energy-next.js; cards in EXPANSION_WAVE_4, the side deck's Charge Cell).
const assert = require('node:assert');
const { run } = require('./expansion.test.cjs');
const out = run(`(() => {
const realRandom = Math.random; Math.random = () => 0.99;
function fight() {
  newGame(); state.playerLevel = 10; state.talents = {}; syncTalentVitals(false); state.hp = 80; state.maxHp = 100; state.cooldowns = {};
  state.room = '1,5'; state.battle = null; state.bossBackAt = {}; state.gear = state.gear || {};
  startBattle(roomSpawns(state.room).find(s => !s.boss).uid);
  const b = state.battle; b.enemy = { ...b.enemy, element: null, armor: 0, guard: 0, hp: 500, maxHp: 500, attack: 0, boss: false, elite: false };
  b.discard = []; b.drained = false; return b;
}
function give(b, id, level) { const c = make(id); c.level = level || 0; b.hand.unshift(c); return c; }
function playId(b, id, level) { give(b, id, level); playCard(0); }
function next(b) { const t = b.turn; endTurn(); assert(b.turn > t, 'the turn passed'); return b.energy; }
const base = maxEnergy(), res = {};
// every new card is in its world, says what it does, and has art
for (const [w, list] of Object.entries(EXPANSION_WAVE_4)) for (const [id] of list) {
  assert(VARIETY_POOLS[w].includes(id), id + ' is found in ' + w);
  const d = defs[id].tiers[0], txt = rules(make(id));
  assert(ENERGY_NEXT_KEYS.some(k => d[k]) || d.surgeNext, id + ' gives energy next turn');
  assert(/energy/.test(txt), id + ' says so: ' + txt);
  assert(cardArtPath(id, 0), id + ' has art');
}
let b = fight(); res.plain = next(b);
// Reserve: unspent energy carries over, up to its number
b = fight(); b.energy = 3; playId(b, 'powerBank'); res.bank = next(b);
b = fight(); b.energy = 0; give(b, 'powerBank'); playCard(0); res.bankEmpty = next(b);
// Charged Guard: needs the Block at the end of the turn
b = fight(); b.energy = 3; playId(b, 'solarCell'); b.block = 10; res.guard = next(b);
b = fight(); b.energy = 3; playId(b, 'solarCell'); b.block = 6; res.guardShort = next(b);
// Momentum: only after two other cards this turn
b = fight(); b.energy = 9; playId(b, 'updraftRhythm'); res.momentumFirst = next(b);
b = fight(); b.energy = 9; playId(b, 'strike'); playId(b, 'strike'); playId(b, 'updraftRhythm'); res.momentum = next(b);
// Dormant: held, not played
b = fight(); give(b, 'dormantSeed'); res.dormant = next(b);
b = fight(); b.energy = 3; playId(b, 'dormantSeed'); res.dormantPlayed = next(b);
// Surge 2 with Recoil
b = fight(); b.energy = 3; const hp = state.hp; playId(b, 'stormcellOverload'); res.overloadHp = hp - state.hp; res.overload = next(b);
// Wind-up: +1 on each of the next two turns, then nothing
b = fight(); b.energy = 3; playId(b, 'mainspringCoil'); res.wind = [next(b), next(b), next(b)];
// the side deck's Charge Cell
assert(SIDE_CARDS.chargeCell && sidePoolFor(1).includes('chargeCell') && !sidePoolFor(0).includes('chargeCell'), 'Charge Cell drops from Solaris on');
b = fight(); const hand0 = b.hand.length; sideEffect(b, 'chargeCell'); res.cell = next(b); res.cellHand = b.hand.length;
Math.random = realRandom;
return { base, res };
})()`);
const { base, res } = out;
assert.equal(res.plain, base, 'a plain turn gives the usual energy');
assert.equal(res.bank, base + 1, 'Reserve carries one unspent energy');
assert.equal(res.bankEmpty, base, 'Reserve carries nothing when nothing is left');
assert.equal(res.guard, base + 1, 'Charged Guard with 10 Block');
assert.equal(res.guardShort, base, 'no Charged Guard with too little Block');
assert.equal(res.momentumFirst, base, 'no Momentum as the first card');
assert.equal(res.momentum, base + 1, 'Momentum as the third card');
assert.equal(res.dormant, base + 1, 'Dormant held in hand');
assert.equal(res.dormantPlayed, base, 'Dormant played gives nothing next turn');
assert.equal(res.overload, base + 2, 'Stormcell Overload: Surge 2'); assert.equal(res.overloadHp, 4, 'and its Recoil');
assert.deepEqual(res.wind, [base + 1, base + 1, base], 'Wind-up on the next two turns');
assert.equal(res.cell, base + 1, 'Charge Cell: +1 energy next turn');
console.log('PASS: energy next turn', JSON.stringify(res));

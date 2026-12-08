'use strict';
// Round 686: Neon Aftermath's mini-bosses (the Lunar Enforcer and the Crown Sentinel) fight as card duels too, with their
// own decks; a card whose kind the boss's usual pattern lacks still makes that move; their counters' snatch takes a card.
process.env.HARNESS_ONLY = '1'; process.env.DUEL = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  newGame(); configureRegion('city'); state.region = 'city';
  const fight = type => { state.battle = null; state.bosses = []; state.cleared = []; state.bossBackAt = {}; state.hp = state.maxHp = 300;
    const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === type)); state.room = k; startBattle(roomSpawns(k).find(s => s.type === type).uid); return state.battle; };
  for (const type of ['moonKnight', 'crownSentinel']) {
    const b = fight(type), B = DUEL_BOSSES[type];
    o[type] = { duel: !!duelOf(b), hand: b.duel.hand.length, own: B.deck.every(e => defs[e.id]), gifts: B.gifts.filter(id => id === 'strike' || id === 'guard').length, nGifts: B.gifts.length,
      hidden: enemyPlan(b).kind === 'hidden', kinds: {} };
    // every card in the deck makes its own kind of move, even one the boss's usual pattern lacks
    for (const e of B.deck) o[type].kinds[e.id] = duelPlanFor(b, { uid: 'k', id: e.id }).kind === e.kind;
    o[type].pattern = JSON.stringify(BOSS_PATTERNS[type]);
    const before = b.duel.hand.length + b.duel.draw.length + b.duel.discard.length, hp0 = state.hp; endTurn();
    o[type].turn = { played: b.duel.played, total: b.duel.hand.length + b.duel.draw.length + b.duel.discard.length === before, hand: b.duel.hand.length, log: b.logs.some(l => /🂠 .* plays /.test(l)) };
  }
  // snatch: the strongest card leaves the duel hand
  let b = fight('moonKnight'); b.duel.hand = [{ uid: 'a', id: 'guard' }, { uid: 'b', id: 'tidalSurge' }, { uid: 'c', id: 'strike' }]; b.energy = 3; b.hand = [make('silverMirror')]; playCard(0);
  o.snatch = { hand: b.duel.hand.map(c => c.id), discard: b.duel.discard.map(c => c.id), rules: rules(make('silverMirror')) };
  // stun from Crownbreaker: the Sentinel plays nothing on its next turn
  b = fight('crownSentinel'); b.energy = 3; b.hand = [make('crownbreaker')]; const n0 = b.duel.played; playCard(0); b.block = 0; const hp1 = state.hp; endTurn(); o.stun = { played: b.duel.played - n0, lost: hp1 - state.hp };
  return JSON.stringify(o); })()`));
for (const type of ['moonKnight', 'crownSentinel']) {
  const x = r[type];
  assert(x.duel && x.hand === 5 && x.own && x.hidden, type + ' fights as a duel: ' + JSON.stringify(x));
  assert(x.gifts === 0 && x.nGifts >= 5, type + ' gives one of its own cards, never a Strike or Guard: ' + JSON.stringify(x));
  assert(Object.values(x.kinds).every(Boolean), type + ' every card makes its own move: ' + JSON.stringify(x.kinds));
  assert(x.pattern !== '["guard"]' && x.pattern !== '["heavy"]', type + ' the usual pattern is restored: ' + x.pattern);
  assert(x.turn.played === 1 && x.turn.total && x.turn.hand === 5 && x.turn.log, type + ' plays one card a turn: ' + JSON.stringify(x.turn));
}
assert.deepStrictEqual(r.snatch.hand.sort(), ['guard', 'strike'], 'snatch takes the strongest card: ' + JSON.stringify(r.snatch));
assert(r.snatch.discard.includes('tidalSurge') && /discards its strongest card/.test(r.snatch.rules), 'snatch: ' + JSON.stringify(r.snatch));
assert(r.stun.played === 0 && r.stun.lost === 0, 'stun: the Sentinel skips a card: ' + JSON.stringify(r.stun));
console.log('duel-minis ok', JSON.stringify(r));

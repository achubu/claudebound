'use strict';
// Round 686: Neon Aftermath's mini-bosses (the Lunar Enforcer and the Crown Sentinel) fight as card duels too, with their
// own decks; a card whose kind the boss's usual pattern lacks still makes that move; (Round 852: their city counters answer quick attacks and Block, as on any boss.)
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
    const before = b.duel.hand.length + b.duel.draw.length + b.duel.discard.length, hp0 = state.hp, kinds0 = b.duel.hand.map(c => (duelSpec(b, c.id) || {}).draw ? 'draw' : duelPlanFor(b, c).kind); endTurn();
    o[type].turn = { played: b.duel.played, total: b.duel.hand.length + b.duel.draw.length + b.duel.discard.length === before, hand: b.duel.hand.length, drawCard: kinds0.includes('draw') /* Round 852: a draw card gives him one more next turn */, log: b.logs.some(l => /🂠 .* plays /.test(l)) };
  }
  // Round 852: Silver Mirror (quick attacks) cuts the Lunar Enforcer's attack cards a quarter; Crownbreaker (Block) strips the Sentinel's
  let b = fight('moonKnight'); const atk = DUEL_BOSSES.moonKnight.deck.find(e => e.kind === 'attack').id, a0 = duelPlanFor(b, { uid: 'x', id: atk }).damage;
  b.energy = 3; b.hand = [make('silverMirror')]; playCard(0); o.mirror = { a0, a1: duelPlanFor(b, { uid: 'x', id: atk }).damage, rules: rules(make('silverMirror')) };
  b = fight('crownSentinel'); b.enemy.guard = 12; b.energy = 3; b.hand = [make('crownbreaker')]; playCard(0);
  b.duel.hand = [{ uid: 'g', id: 'sentinelAegis' }]; b.block = 999; endTurn(); o.breaker = { guard: b.enemy.guard };
  return JSON.stringify(o); })()`));
for (const type of ['moonKnight', 'crownSentinel']) {
  const x = r[type];
  assert(x.duel && x.hand === 3 && x.own && x.hidden, type + ' fights as a duel: ' + JSON.stringify(x));
  assert(x.gifts === 0 && x.nGifts >= 5, type + ' gives one of its own cards, never a Strike or Guard: ' + JSON.stringify(x));
  assert(Object.values(x.kinds).every(Boolean), type + ' every card makes its own move: ' + JSON.stringify(x.kinds));
  assert(x.pattern !== '["guard"]' && x.pattern !== '["heavy"]', type + ' the usual pattern is restored: ' + x.pattern);
  assert(x.turn.played === 1 && x.turn.total && (x.turn.hand === 3 || x.turn.hand === 4 && x.turn.drawCard) && x.turn.log, type + ' plays one card a turn: ' + JSON.stringify(x.turn));
}
assert(r.mirror.a1 < r.mirror.a0 && Math.abs(r.mirror.a1 - r.mirror.a0 * 0.75) <= 1.5 && /⚑ Counters quick attacks/.test(r.mirror.rules), 'Silver Mirror: ' + JSON.stringify(r.mirror));
assert.strictEqual(r.breaker.guard, 0, 'Crownbreaker: his Block cards give none: ' + JSON.stringify(r.breaker));
console.log('duel-minis ok', JSON.stringify(r));

'use strict';
// Round 682: after losing a boss fight you choose the card you lose. Round 827 (owner): after ANY defeat, lose either the
// random card or 3 cards of your choice from the active deck; a defeat pays no XP. Round 828: the random card is a gamble, not shown.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  const lose = (boss, deck) => { newGame(); configureRegion('city');
    if (deck) { state.pool = deck.map(id => make(id)); state.deck = state.pool.map(c => c.uid); }
    const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => boss ? s.type === 'thornWarden' : !s.boss)); state.room = k;
    startBattle(roomSpawns(k).find(s => boss ? s.type === 'thornWarden' : !s.boss).uid); state.hp = 0; loseBattle(); return state.battle; };
  for (const boss of [true, false]) {
    const D = ['strike', 'cleave', 'guard', 'bastion', 'focus', 'riposte'];
    let b = lose(boss, D); const L = b.lossChoice, pool0 = state.pool.length + 1, deck0 = state.deck.length + 1;
    o[boss ? 'boss' : 'regular'] = { offered: !!L, phase: b.phase, randomGone: L && !state.pool.includes(L.removed), xp: state.xp, level: state.playerLevel };
    renderBattle(); { const h = document.getElementById('battleModal').innerHTML; o.firstScreen = /Choose your loss/.test(h) && /Lose 1 random card/.test(h); o.hidden = !h.includes(stat(L.removed).name) && !/class="card/.test(h); }
    // three of your choice: the random card comes back, the three go
    const three = L.cands.filter(u => u !== L.removed.uid).slice(0, 3);
    o.badPick = lossChooseCards(three.slice(0, 2)) || lossChooseCards([three[0], three[0], three[1]]);
    o['pick' + boss] = lossChooseCards(three);
    o['after' + boss] = { threeGone: three.every(u => !state.pool.some(c => c.uid === u) && !state.deck.includes(u)), randomBack: state.pool.includes(L.removed) && state.deck.includes(L.removed.uid),
      pool: state.pool.length === pool0 - 3, deck: state.deck.length === deck0 - 3, lost: b.lostCards.length === 3, again: lossKeepRandom() || lossChooseCards(three) };
    renderBattle(); o['report' + boss] = (document.getElementById('battleModal').innerHTML.match(/defeat-card/g) || []).length;
    // keeping the random loss
    b = lose(boss, D); o['keep' + boss] = lossKeepRandom() && !state.pool.includes(b.lossChoice.removed) && state.pool.length === pool0 - 1;
  }
  // with fewer than three cards to give, the loss stays random
  const b = lose(false, ['strike', 'guard']); o.small = { offered: !!b.lossChoice, lost: !!b.lostCard };
  return JSON.stringify(o); })()`));
for (const k of ['boss', 'regular']) {
  assert(r[k].offered && r[k].phase === 'lost' && r[k].randomGone, k + ': a defeat offers the choice: ' + JSON.stringify(r[k]));
  assert.equal(r[k].xp, 0, k + ': a defeat pays no XP'); assert.equal(r[k].level, 1);
}
assert(r.firstScreen, 'the defeat screen asks first');
assert(r.hidden, 'Round 828: the first screen does not show which card the random loss takes');
assert(!r.badPick, 'two cards, or a card twice, is not a pick');
for (const boss of [true, false]) {
  assert(r['pick' + boss], 'three cards can be chosen');
  const a = r['after' + boss]; assert(a.threeGone && a.randomBack && a.pool && a.deck && a.lost && !a.again, 'the three chosen cards go instead: ' + JSON.stringify(a));
  assert.equal(r['report' + boss], 3, 'the loss report shows all three');
  assert(r['keep' + boss], 'keeping the random card loses only it');
}
assert(!r.small.offered && r.small.lost, 'two cards in the deck: the random loss stands');
console.log('boss-loss ok');
// Round 832 (owner: "the card loss can never impact soulbound cards"): over many defeats, neither the random loss nor the
// three-card choice ever takes a Soulbound card, whether it is Soulbound by its card (Glacial Covenant) or bought at the Cardsmith.
const sb = JSON.parse(run(`(() => { const out = { tries: 0, soulTaken: 0, offeredSoul: 0, pickRefused: 0, randomOnly: 0 };
  for (let i = 0; i < 60; i++) { newGame(); configureRegion('city');
    state.pool = ['strike', 'cleave', 'guard', 'bastion', 'focus', 'glacial'].map(id => make(id)); state.pool[0].soulbound = true;
    state.deck = state.pool.map(c => c.uid); const soul = state.pool.filter(c => c.soulbound).map(c => c.uid);
    const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => !s.boss)); state.room = k;
    startBattle(roomSpawns(k).find(s => !s.boss).uid); state.hp = 0; loseBattle(); const b = state.battle, L = b.lossChoice; out.tries++;
    if (L) { if (L.cands.some(u => soul.includes(u))) out.offeredSoul++;
      if (lossChooseCards([soul[0], ...L.cands.filter(u => !soul.includes(u)).slice(0, 2)])) out.soulTaken += 100;
      else out.pickRefused++;
      if (i % 2) lossKeepRandom(); else lossChooseCards(L.cands.slice(0, 3)); } else out.randomOnly++;
    out.soulTaken += soul.filter(u => !state.pool.some(c => c.uid === u)).length; }
  return JSON.stringify(out); })()`));
assert.strictEqual(sb.soulTaken, 0, 'no defeat ever takes a Soulbound card ' + JSON.stringify(sb));
assert.strictEqual(sb.offeredSoul, 0, 'Soulbound cards are never offered among the three');
assert.strictEqual(sb.pickRefused, sb.tries - sb.randomOnly, 'a pick naming a Soulbound card is refused');
console.log('PASS: no defeat, random or chosen, ever takes a Soulbound card (' + sb.tries + ' defeats).');

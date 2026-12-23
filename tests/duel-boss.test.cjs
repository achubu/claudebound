'use strict';
// Round 681: the Thorn Warden fights as a card player: a deck, a hand shown face up, one card played each turn.
// Round 699: he draws a fresh hand of three each turn (the two he doesn't play go to his discard pile).
process.env.HARNESS_ONLY = '1'; process.env.DUEL = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  const fight = () => { newGame(); configureRegion('city'); state.hp = state.maxHp = 300;
    const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === 'thornWarden')); state.room = k;
    const s = roomSpawns(k).find(s => s.type === 'thornWarden'); startBattle(s.uid); return state.battle; };
  let b = fight(); const d = b.duel;
  o.start = { duel: !!d, hand: d.hand.length, draw: d.draw.length, deck: DUEL_BOSSES.thornWarden.deck.reduce((a, e) => a + e.n, 0) };
  const p = enemyPlan(b); o.hidden = { kind: p.kind, threat: p.damage, max: duelThreat(b), name: p.name };
  // every card in his deck is a card players can own
  o.ownable = DUEL_BOSSES.thornWarden.deck.every(e => defs[e.id] && typeof cardArtPath(e.id, 1) === 'string');
  // ending the turn plays exactly one card from his hand, discards the rest and draws a fresh three
  b.hand = []; b.block = 0; const hand0 = d.hand.map(c => c.uid), hp0 = state.hp; endTurn();
  o.turn = { hand: d.hand.length, played: d.played, discard: d.discard.length, fromHand: d.discard.every(c => hand0.includes(c.uid)), fresh: d.hand.every(c => !hand0.includes(c.uid)), last: d.last, log: b.logs.some(l => /plays /.test(l)), hpLost: hp0 - state.hp };
  // a guard card gives him Block; the healing card heals and draws an extra card
  b = fight(); b.duel.hand = [{ uid: 'g', id: 'thornCarapace' }]; b.hand = []; endTurn(); o.guard = b.enemy.guard;
  b = fight(); b.enemy.hp = 40; b.duel.hand = [{ uid: 'h', id: 'wardenBloom' }]; b.hand = []; endTurn(); o.heal = { hp: b.enemy.hp, hand: b.duel.hand.length };
  // the AI takes a lethal hit over everything else
  b = fight(); state.hp = 12; b.block = 0; b.enemy.hp = 30; b.duel.hand = [{ uid: 'a', id: 'wardenBloom' }, { uid: 'b', id: 'thornCarapace' }, { uid: 'c', id: 'wardenCrush' }];
  o.lethal = duelChoose(b).id;
  // a shown plan names the card
  b.duel.choice = { uid: 'c', id: 'wardenCrush', turn: b.turn }; o.named = enemyPlan(b).name; b.duel.choice = null;
  // each reshuffle makes his cards hit harder; Warden's Crush halves your Block first
  b = fight(); const c0 = { uid: 'z', id: 'thornJab' }; b.duel.hand = [c0]; const dmg0 = duelPlanFor(b, c0).damage; b.duel.shuffles = 1; o.ramp = [dmg0, duelPlanFor(b, c0).damage, DUEL_BOSSES.thornWarden.ramp];
  b = fight(); b.duel.hand = [{ uid: 'w', id: 'wardenCrush' }]; b.hand = []; b.block = 40; endTurn(); o.split = b.logs.some(l => /splits your Block: −20/.test(l));
  // Withering Thorn: his copy halves the healing you gain on your next two turns; yours halves the enemy's
  b = fight(); b.duel.hand = [{ uid: 't', id: 'witherThorn' }]; b.hand = []; b.block = 999; state.hp -= 50; endTurn();
  const bl1 = b.blight; const m = state.hp; state.hp += 20; b.hand = []; b.duel.hand = [{ uid: 'g2', id: 'barkWall' }]; endTurn();
  o.blight = { set: bl1, cut: m + 20 - state.hp, left: b.blight };
  b = fight(); b.hand = [make('witherThorn')]; b.energy = 3; playCard(0); const eb = b.enemyBlight; b.enemy.hp -= 30; const eh = b.enemy.hp;
  b.duel.hand = [{ uid: 'h2', id: 'wardenBloom' }]; b.hand = []; endTurn(); o.enemyBlight = { set: eb, healed: b.enemy.hp - eh, full: Math.round(b.enemy.maxHp * 0.06) };
  o.rule = rules(make('witherThorn'));
  // Round 683: counter cards. Pruning Shears strips his Block, ends his ramp and hits him twice as hard; Thornproof Bark halves his next card
  b = fight(); b.enemy.guard = 9; b.duel.shuffles = 2; const hp1 = b.enemy.hp; b.hand = [make('pruningShears')]; b.energy = 3; playCard(0);
  o.prune = { guard: b.enemy.guard, shuffles: b.duel.shuffles, dealt: hp1 - b.enemy.hp, base: stat(make('pruningShears')).damage, armor: b.enemy.armor || 0 };
  b = fight(); const c2 = { uid: 'k', id: 'thornJab' }; b.duel.hand = [c2]; const full = duelPlanFor(b, c2).damage; b.hand = [make('thornproofBark')]; b.energy = 3; playCard(0);
  o.bark = { full, half: duelPlanFor(b, c2).damage, block: b.block };
  b.duel.hand = [{ uid: 'w2', id: 'wardenCrush' }]; b.hand = []; const blk = b.block; endTurn(); o.bark.noSplit = !b.logs.some(l => /splits your Block/.test(l));
  o.loot = COUNTER_CARDS.city.every(id => VARIETY_POOLS.city.includes(id)); o.ruleP = rules(make('pruningShears')); o.ruleB = rules(make('thornproofBark'));
  // the reward is a card from his deck
  b = fight(); b.enemy.hp = 0; const before = state.pool.length; winBattle();
  o.gift = { id: b.duelGift, inDeck: DUEL_BOSSES.thornWarden.deck.some(e => e.id === b.duelGift), added: state.pool.length - before >= 1, line: (b.special || []).some(l => /deck/.test(l)) };
  return JSON.stringify(o); })()`));
assert(r.start.duel && r.start.hand === 3 && r.start.draw === r.start.deck - 3, 'he starts with three cards in hand: ' + JSON.stringify(r.start));
assert(r.hidden.kind === 'hidden' && r.hidden.threat === r.hidden.max, 'his plan stays hidden, showing the most he can deal (a hand of three may hold no attack): ' + JSON.stringify(r.hidden));
assert(r.ownable, 'every card in his deck is a real card');
assert(r.turn.hand === 3 && r.turn.played === 1 && r.turn.discard === 3 && r.turn.fromHand && r.turn.fresh && r.turn.log, 'one card played from his hand, the rest discarded, a fresh three drawn: ' + JSON.stringify(r.turn));
assert(r.guard > 0, 'Thorn Carapace gives him Block');
assert(r.heal.hp > 40 && r.heal.hand === 3, 'Warden Bloom heals (Round 852: no draw; his approach is afflictions backed by healing): ' + JSON.stringify(r.heal));
assert.strictEqual(r.lethal, 'wardenCrush', 'he takes a lethal hit');
assert(/Warden's Crush/.test(r.named), 'a chosen plan is named after its card: ' + r.named);
assert(r.ramp[1] === Math.round(r.ramp[0] * (1 + r.ramp[2])) || Math.abs(r.ramp[1] - r.ramp[0] * (1 + r.ramp[2])) <= 1, 'a reshuffle ramps his damage: ' + r.ramp);
assert(r.split, 'Warden\'s Crush halves your Block');
assert(r.blight.set === 2 && r.blight.cut === 10 && r.blight.left === 1, 'his Withering Thorn halves your healing: ' + JSON.stringify(r.blight));
assert(r.enemyBlight.set === 2 && r.enemyBlight.healed > 0 && r.enemyBlight.healed <= Math.ceil(r.enemyBlight.full / 2), 'your Withering Thorn halves his healing: ' + JSON.stringify(r.enemyBlight));
assert(/Blight 2/.test(r.rule), 'the card says Blight: ' + r.rule);
assert(r.prune.guard === 0 && r.prune.shuffles === 0, 'Pruning Shears strips Block and ends the ramp (Round 852: no double damage against one boss): ' + JSON.stringify(r.prune));
assert(r.bark.block > 0, 'Thornproof Bark blocks (Round 852: its counter answers afflictions, counter-cards.test.cjs): ' + JSON.stringify(r.bark));
assert(r.loot && /⚑ Counters healing/.test(r.ruleP) && /⚑ Counters afflictions/.test(r.ruleB), 'counters are city loot and say what they answer: ' + r.ruleP + ' | ' + r.ruleB);
assert(r.gift.inDeck && r.gift.added && r.gift.line, 'the reward is a card from his deck: ' + JSON.stringify(r.gift));
console.log('duel-boss ok', JSON.stringify(r));
// Before the side deck opens (the first fight), his cards carry no afflictions.
{ const { execFileSync } = require('child_process');
  const out = execFileSync('node', ['-e', `process.env.HARNESS_ONLY='1';process.env.DUEL='1';process.env.SIDE_LOCK='1';const {run}=require('./tests/expansion.test.cjs');
    console.log(run("(() => { newGame(); configureRegion('city'); const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === 'thornWarden')); state.room = k; startBattle(roomSpawns(k).find(s => s.type === 'thornWarden').uid); const b = state.battle; b.duel.hand = [{ uid: 'x', id: 'briarLash' }]; b.duel.choice = { uid: 'x', id: 'briarLash', turn: b.turn }; const p = enemyPlan(b); return String(!!sideUnlocked()) + ':' + String(p.rider); })()"))`], { cwd: __dirname + '/..' }).toString().trim().split('\n').pop();
  assert.strictEqual(out, 'false:null', 'no afflictions on his cards before the side deck: ' + out); }
console.log('duel-boss locked ok');

'use strict';
// Round 867 (owner): each defeat of a boss makes its next fight 2% stronger (health, attack, Armor, compounded) and adds
// one new card to its duel deck: one it doesn't hold, from another boss of its world, then copies of its own.
process.env.HARNESS_ONLY = '1'; process.env.DUEL = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  newGame();
  const fight = (w, type) => { configureRegion(w); state.region = w; state.battle = null; state.cleared = []; state.bossBackAt = {}; state.hp = state.maxHp = 900;
    const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === type)); state.room = k; startBattle(roomSpawns(k).find(s => s.type === type).uid); return state.battle; };
  const look = b => ({ hp: b.enemy.maxHp, atk: b.enemy.attack, armor: b.enemy.armor || 0, cards: b.duel ? b.duel.draw.length + b.duel.hand.length : 0, ids: b.duel ? [...b.duel.draw, ...b.duel.hand].map(c => c.id) : [] });
  const rnd = Math.random; Math.random = () => 0.5;
  state.bosses = []; state.bossWins = {};
  const b0 = fight('chronospire', 'clockwarden'), first = look(b0);
  b0.enemy.hp = 0; winBattle(); o.wins1 = bossWins('clockwarden');
  state.bossWins.clockwarden = 0; const base = look(fight('chronospire', 'clockwarden')); // (a beaten boss may differ for other reasons: compare like with like)
  state.bossWins.clockwarden = 1; const second = look(fight('chronospire', 'clockwarden'));
  state.bossWins.clockwarden = 5; const sixth = look(fight('chronospire', 'clockwarden'));
  o.first = base; o.zero = first; o.second = second; o.sixth = sixth;
  o.added = bossReturnCards('clockwarden', 1).map(e => e.id);
  o.own = DUEL_BOSSES.clockwarden.deck.map(e => e.id);
  o.world = bossReturnCards('clockwarden', 40).map(e => e.id).filter(id => !DUEL_BOSSES.clockwarden.deck.some(e => e.id === id)).every(id => Object.entries(DUEL_BOSSES).some(([k, B]) => k !== 'clockwarden' && duelBossWorld(k) === 'chronospire' && B.deck.some(e => e.id === id)));
  o.long = bossReturnCards('clockwarden', 40).length;
  o.cityAdd = bossReturnCards('thornWarden', 2).map(e => e.id);
  o.thornOwn = DUEL_BOSSES.thornWarden.deck.map(e => e.id);
  // a fight not won counts nothing
  state.bossWins.thornWarden = 0; fight('city', 'thornWarden'); state.battle.phase = 'lost'; o.lossWins = bossWins('thornWarden');
  // the added card plays with its own numbers
  const b2 = fight('chronospire', 'clockwarden'); const add = o.added[0]; o.spec = !!duelSpec(b2, add);
  Math.random = rnd;
  return JSON.stringify(o); })()`));
assert.strictEqual(r.wins1, 1, 'a win counts');
assert.strictEqual(r.zero.cards, r.first.cards, 'no extra card before a defeat');
const near = (a, b) => Math.abs(a - b) <= 1;
assert(near(r.second.hp, r.first.hp * 1.02) && near(r.second.atk, r.first.atk * 1.02), 'one defeat: +2% ' + JSON.stringify([r.first, r.second]));
assert(near(r.sixth.hp, r.first.hp * Math.pow(1.02, 5)), 'five defeats compound: ' + r.sixth.hp + ' vs ' + r.first.hp);
assert(r.first.armor === 0 || near(r.second.armor, r.first.armor * 1.02), 'Armor grows: ' + r.first.armor + ' -> ' + r.second.armor);
assert.strictEqual(r.second.cards, r.first.cards + 1, 'one more card after one defeat');
assert.strictEqual(r.sixth.cards, r.first.cards + 5, 'five more after five');
assert(r.added.length === 1 && !r.own.includes(r.added[0]) && r.second.ids.includes(r.added[0]) && !r.first.ids.includes(r.added[0]), 'the first added card is new to it: ' + r.added);
assert(r.world, 'new cards come from its own world\'s bosses');
assert.strictEqual(r.long, 40, 'once its world runs out it adds copies of its own cards');
assert(r.cityAdd.length === 2 && r.cityAdd.every(id => !r.thornOwn.includes(id)) && new Set(r.cityAdd).size === 2, 'the Thorn Warden adds city cards: ' + r.cityAdd);
assert.strictEqual(r.lossWins, 0, 'no wins counted without a win');
assert(r.spec, 'the added card has its numbers');
console.log('boss-return ok', JSON.stringify({ first: r.first.hp, second: r.second.hp, sixth: r.sixth.hp, added: r.added, cityAdd: r.cityAdd }));

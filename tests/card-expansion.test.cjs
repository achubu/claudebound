// Round 878: 62 new cards, Round 889: 72 more, and Round 892: 68 more, so every world holds 56 cards you can find there; each plays and does what its text says.
const fs = require('node:fs'), path = require('node:path');
const { run } = require('./expansion.test.cjs');
const out = run(`(() => {
const realRandom = Math.random; Math.random = () => 0.99; // no crits
function setup(hand, opts = {}) {
  newGame(); state.playerLevel = 10; state.talents = {}; syncTalentVitals(false); state.hp = 50; state.maxHp = 100;
  state.room = '1,5'; state.cooldowns = {};
  startBattle(roomSpawns(state.room).find(s => !s.boss).uid);
  const b = state.battle; b.id = 'thornling';
  b.enemy = { ...b.enemy, element: null, armor: 0, guard: 0, hp: 500, maxHp: 500, attack: 10, boss: false, elite: false, ...(opts.enemy || {}) };
  b.hand = hand.map(h => make(h)); b.draw = Array.from({ length: 12 }, () => make('guard')); b.discard = []; b.exhaust = [];
  b.energy = opts.energy ?? 5; b.block = 0; b.turn = 1; b.aether = 0;
  ENEMY_AFFLICTIONS.thornling = [];
  return b;
}
const ids = expansionCardIds(), home = {};
assert.equal(ids.length, 208, '208 new cards (62 + 72 + 68 + 6)');
assert.equal(new Set(ids).size, 208, 'no id twice');
for (const id of Object.values(EXPANSION_WAVE_2).flat().map(c => c[0])) assert.equal(Object.values(defs).filter(d => d.name === defs[id].name).length, 1, defs[id].name + ' is the only card with its name (Round 889 wave)');
for (const w of WORLD_ORDER) for (const id of packWorldPool(w)) home[id] ||= w;
const PACK = { city: 37, elaris: 51, sky: 51, wilds: 51, vespera: 51, chronospire: 49 }; // the city's 37 include Counter and Sift, which every world shares
for (const w of WORLD_ORDER) assert.equal(Object.keys(home).filter(id => home[id] === w).length, PACK[w], w + ' has ' + PACK[w] + ' pack cards of its own');
// Round 892 (owner: "make sure we have the same number of cards in each world"): pack cards, counters and its bosses' cards, each counted in the first world that gives it
const found = new Set(['counter', 'sift']), perWorld = {};
for (const w of WORLD_ORDER) {
  const bossCards = Object.keys(DUEL_BOSSES).filter(id => (DUEL_DECKS[id] ? DUEL_DECKS[id][0] : 'city') === w).flatMap(id => DUEL_BOSSES[id].gifts || DUEL_BOSSES[id].deck.map(e => e.id));
  const fresh = [...packWorldPool(w), ...(COUNTER_CARDS[w] || []), ...bossCards].filter(id => defs[id] && !found.has(id));
  fresh.forEach(id => found.add(id)); perWorld[w] = new Set(fresh).size;
}
for (const w of WORLD_ORDER) assert.equal(perWorld[w], 57, w + ' holds 57 cards: ' + JSON.stringify(perWorld)); // Round 901: one energy-next-turn card each
// no card of the third wave plays like any other card at its cost
const sig = id => { const t = (attackBoostBase[id] || defs[id].tiers)[0]; return defs[id].cost + ':' + Object.keys(t).filter(k => t[k] && k !== 'element').sort().join('+') + (defs[id].pierce ? '+pierce' : ''); };
const every = Object.keys(defs).filter(id => defs[id].tiers && !defs[id].hidden);
for (const id of Object.values(EXPANSION_WAVE_3).flat().map(c => c[0])) {
  assert.deepEqual(every.filter(x => x !== id && sig(x) === sig(id)), [], defs[id].name + ' plays like no other card (' + sig(id) + ')');
  assert.equal(Object.values(defs).filter(d => d.name === defs[id].name).length, 1, defs[id].name + ' is the only card with its name (Round 892 wave)');
}
for (const id of ids) {
  const w = NEW_CARD_WORLD[id];
  assert(VARIETY_POOLS[w].includes(id) && worldLootPool(w).includes(id), id + ' is loot in ' + w);
  assert(CARD_RARITIES.includes(cardRarity(id)), id + ' has a rarity');
  for (let l = 0; l < 4; l++) { assert(defs[id].tiers[l], id + ' has 4 levels'); assert(rules({ id, level: l }).length > 8, id + ' has rules text'); assert.equal(cardArtPath(id, l), 'assets/cards/level0/' + id + '.webp', id + ' shows its stand-in art'); }
  // every card plays at every level without error and leaves the battle sane
  for (let l = 0; l < 4; l++) {
    const b = setup([id]); b.hand[0].level = l; const hp = b.enemy.hp, e = b.energy;
    if (defs[id].suspend) { suspendCard(b.hand[0].uid); assert.equal(b.suspended.length, 1, id + ' can be suspended'); continue; }
    playCard(0);
    assert(!b.hand.some(c => c.id === id), id + ' level ' + l + ' was played');
    assert(Number.isFinite(b.enemy.hp) && b.enemy.hp <= hp, id + ' leaves the enemy\\'s health a number');
    assert(b.energy <= e + (defs[id].tiers[l].energy || 0), id + ' costs what it says (or less)');
  }
}
// spot checks of what the text says
let b = setup(['firewallBreaker'], { enemy: { armor: 3 } }); playCard(0); assert.equal(b.glitch, 2, 'Firewall Breaker: Hack 2'); assert.equal(b.enemy.armor, 2, 'and Breach 1');
b = setup(['systemOverload']); b.glitch = 1; playCard(0); assert.equal(b.freeze, 1, 'System Overload: Hack 4 crashes an enemy at 1 Glitch');
b = setup(['solarFlare']); playCard(0); assert.equal(b.burn, 3, 'Solar Flare: Burn 3'); assert(/Burn 3 for 2 turns/.test(rules(make('solarFlare'))), 'and says so');
b = setup(['emberDash', 'pulseCannon']); playCard(0); assert.equal(b.heat, 1); let hp = b.enemy.hp; playCard(0); assert.equal(hp - b.enemy.hp, 13 + 2, 'Ember Dash heat sears the next attack');
b = setup(['strike', 'strike', 'featherDart']); playCard(0); playCard(0); hp = b.enemy.hp; playCard(0); assert.equal(hp - b.enemy.hp, 2 + 2 * 2, 'Feather Dart: +2 per card played before it');
b = setup(['canopyCrash']); hp = b.enemy.hp; playCard(0); assert.equal(hp - b.enemy.hp, 14, 'Canopy Crash hits twice');
b = setup(['voltLash']); playCard(0); assert.equal(b.stormcharge, 2, 'Volt Lash stores Stormcharge');
b = setup(['thunderRelease']); b.stormcharge = 6; hp = b.enemy.hp; playCard(0); assert.equal(hp - b.enemy.hp, 6 + 4, 'Thunder Release discharges Stormcharge + 4'); assert.equal(b.block, 4);
b = setup(['gearstorm']); hp = b.enemy.hp; playCard(0); assert.equal(hp - b.enemy.hp, 12, 'Gearstorm: 3 x 4');
b = setup(['overwind']); playCard(0); assert.equal(b.energy, 6, 'Overwind: +1 energy'); assert(b.exhaust.some(c => c.id === 'overwind'), 'and exhausts');
b = setup(['packetStorm']); hp = b.enemy.hp; playCard(0); assert.equal(hp - b.enemy.hp, 9, 'Packet Storm: 3 x 3'); assert.equal(b.glitch, 1, 'and Hack 1');
b = setup(['sunspark']); playCard(0); assert.equal(b.burn, 2, 'Sunspark: Burn 2');
b = setup(['stormLance']); hp = b.enemy.hp; playCard(0); assert.equal(hp - b.enemy.hp, 11, 'Storm Lance: 11 damage');
b = setup(['toxinBurst']); playCard(0); assert.equal(b.poison, 4, 'Toxin Burst: Poison 4');
b = setup(['overloadBurst']); b.stormcharge = 5; hp = b.enemy.hp; playCard(0); assert.equal(hp - b.enemy.hp, 5 + 8, 'Overload Burst discharges Stormcharge + 8');
b = setup(['recoilSpring']); hp = b.enemy.hp; const hpBefore891 = state.hp; playCard(0); assert.equal(hp - b.enemy.hp, 9, 'Recoil Spring: 9 damage (Round 891)'); assert.equal(b.block, 4, 'and 4 Block'); assert.equal(state.hp, hpBefore891 - 2, 'and 2 Recoil');
// the strongest card of each world is its Transcendent one and appears in packs
for (const w of WORLD_ORDER) assert(packWorldPool(w).some(id => cardRarity(id) === 'transcendent'), w + ' has a Transcendent card');
Math.random = realRandom;
const r = {}; for (const id of ids) r[cardRarity(id)] = (r[cardRarity(id)] || 0) + 1;
return JSON.stringify(r);
})()`);
const ids = JSON.parse(run('JSON.stringify(expansionCardIds())'));
for (const id of ids) { const p = path.join(__dirname, '..', 'assets/cards/level0', id + '.webp'); if (!fs.existsSync(p) || fs.statSync(p).size < 5000) throw new Error('missing stand-in art for ' + id); }
console.log('PASS: 208 new cards, 57 cards in every world; rarities of the new cards', out);

// Round 680: the Aetherbloom cards. Elaris (the fourth world) gives six cards that cost energy and Aether, each a standard
// card's job plus one side-deck effect.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`JSON.stringify((() => {
const realRandom = Math.random; Math.random = () => 0.99; // no crits
function setup(hand) {
  newGame(); state.region = 'wilds'; configureRegion('wilds'); state.playerLevel = 1; state.talents = {}; syncTalentVitals(false); state.hp = 80; state.maxHp = 200;
  state.cooldowns = {}; const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => !s.boss)); state.room = k;
  startBattle(roomSpawns(k).find(s => !s.boss).uid);
  const b = state.battle; b.id = 'thornling';
  b.enemy = { ...b.enemy, element: null, armor: 0, guard: 0, hp: 500, maxHp: 500, attack: 10, boss: false, elite: false };
  b.hand = hand.map(h => make(h)); b.draw = Array.from({ length: 12 }, () => make('guard')); b.discard = []; b.exhaust = [];
  b.energy = 9; b.block = 0; b.turn = 1; b.aether = 8; b.poison = 0; b.freeze = 0; b.growth = {}; ENEMY_AFFLICTIONS.thornling = [];
  return b;
}
const play = id => { const b = state.battle; playCard(b.hand.findIndex(c => c.id === id)); };
const out = { ids: HYBRID_CARDS.slice() };
out.defs = HYBRID_CARDS.every(id => defs[id] && defs[id].aetherCost > 0 && defs[id].tiers.length === 4);
out.pool = HYBRID_CARDS.every(id => VARIETY_POOLS.wilds.includes(id) && NEW_CARD_WORLD[id] === 'wilds' && !WORLD_ORDER.filter(w => w !== 'wilds').some(w => (VARIETY_POOLS[w] || []).includes(id)));
out.loot = HYBRID_CARDS.every(id => worldLootPool('wilds').includes(id));
out.text = HYBRID_CARDS.map(id => rules(make(id)));
// Not enough Aether: refused, nothing spent.
let b = setup(['thornbreaker']);
out.badge = cardHTML(make('thornbreaker')).includes('class="aether-cost"') && !cardHTML(make('strike')).includes('aether-cost');
b.aether = 1; play('thornbreaker');
out.refused = b.hand.length === 1 && b.energy === 9 && b.aether === 1;
// Dispel first, then the hit: the Barrier never soaks it.
b = setup(['thornbreaker']); play('thornbreaker'); out.control = 500 - b.enemy.hp;
b = setup(['thornbreaker']); b.enemy.barrier = 10; b.empower = 3; b.enemy.attack = 13; play('thornbreaker');
out.thorn = { hand: b.hand.length, energy: b.energy, aether: b.aether, dealt: 500 - b.enemy.hp, barrier: b.enemy.barrier, empower: b.empower, attack: b.enemy.attack, poison: b.poison };
b = setup(['heartwoodAegis']); play('heartwoodAegis'); out.aegis = { block: b.block, rendProof: b.rendProof, aether: b.aether };
b = setup(['mosswardPurge']); b.frail = 2; b.bleed = 3; b.draw.push(makeStatic()); b.hand.push(makeStatic()); play('mosswardPurge');
out.purge = { frail: b.frail, bleed: b.bleed, statics: [...b.hand, ...b.draw, ...b.discard].filter(c => c.id === 'static').length, hand: b.hand.length };
b = setup(['brambleMirror']); play('brambleMirror'); out.mirror = { block: b.block, mirror: b.mirror, aether: b.aether };
b = setup(['sapwellBloom']); state.hp = 50; b.bleed = 4; play('sapwellBloom'); out.bloom = { hp: state.hp, block: b.block, bleed: b.bleed };
b = setup(['rootwardAnchor']); play('rootwardAnchor'); const first = 500 - b.enemy.hp; b.hand.push(b.discard.pop()); play('rootwardAnchor'); // the same copy again: it grew
out.anchor = { first, second: 500 - b.enemy.hp - first, anchor: b.anchor, aether: b.aether };
// End turn glows when the only card left can't be paid for.
b = setup(['heartwoodAegis']); b.aether = 0; out.glow = uiNothingPlayable(b); b.aether = 2; out.noGlow = !uiNothingPlayable(b);
Math.random = realRandom;
return out;
})())`));
assert(r.defs, 'six cards that cost Aether, four levels each');
assert(r.pool, 'they belong to Elaris alone');
assert(r.loot, 'and are its loot (quests, vault, hidden chests)');
for (const [i, t] of r.text.entries()) assert(!/Aether/.test(t) && t.length > 10, r.ids[i] + ': the Aether cost is on the badge, not in the text: ' + t);
assert(r.text[0].startsWith('First strips all Empower and Barrier'), 'Thornbreaker explains its Dispel: ' + r.text[0]);
assert(r.badge, 'the card face shows the Aether cost');
assert(r.refused, 'without the Aether the card is not played and nothing is spent');
assert.deepStrictEqual(r.thorn, { hand: 0, energy: 7, aether: 6, dealt: r.control, barrier: 0, empower: 0, attack: 10, poison: 3 }, 'Thornbreaker: 2 energy and 2 Aether; strips Empower and Barrier, then hits in full and poisons');
assert(r.control >= 14, 'Thornbreaker hits for at least its printed 14 (' + r.control + ')');
assert.deepStrictEqual(r.aegis, { block: 11, rendProof: true, aether: 6 }, 'Heartwood Aegis: 11 Block, Rend-proof');
assert.deepStrictEqual(r.purge, { frail: 0, bleed: 0, statics: 0, hand: 2 }, 'Mossward Purge: debuffs cleansed, Static purged, draws 2');
assert.deepStrictEqual(r.mirror, { block: 8, mirror: true, aether: 5 }, 'Bramble Mirror: 8 Block, mirror armed, 3 Aether');
assert.deepStrictEqual(r.bloom, { hp: 57, block: 4, bleed: 0 }, 'Sapwell Bloom: heals 7, 4 Block, Bleed cleansed');
assert(r.anchor.first >= 9 && r.anchor.second > r.anchor.first && r.anchor.anchor && r.anchor.aether === 4, 'Rootward Anchor: 9+ damage, grows, anchors: ' + JSON.stringify(r.anchor));
assert(r.glow && r.noGlow, 'End turn glows when the Aether is short');
console.log('PASS Aetherbloom cards: six Elaris cards paying energy and Aether, each with a side-deck effect');

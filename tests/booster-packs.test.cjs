// Round 869: card power and rarity, and booster packs as quest rewards.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');

const r = run(`(() => {
  newGame();
  const t = cardRarityTable(), out = { worlds: {}, problems: [] };
  for (const w of WORLD_ORDER) {
    const ids = Object.keys(t.home).filter(id => t.home[id] === w), by = {};
    for (const id of ids) (by[t.table[id]] = by[t.table[id]] || []).push(cardPower(id));
    out.worlds[w] = { n: ids.length, legendary: (by.legendary || []).length, minLeg: Math.min(...(by.legendary || [99])), maxCommon: Math.max(...(by.common || [-99])) };
  }
  // packs: size, worlds, no counters, the last card at least uncommon, rarer cards rarer
  const cnt = { common: 0, uncommon: 0, rare: 0, legendary: 0 }, last = { ...cnt }, bad = [];
  let seed = 1; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 3000; i++) {
    const p = packContents('sky', rand);
    if (p.length !== PACK_SIZE) bad.push('size ' + p.length);
    if (cardRarity(p[p.length - 1]) === 'common') bad.push('last common');
    p.forEach((id, j) => { if (j < p.length - 1) cnt[cardRarity(id)]++; else last[cardRarity(id)]++; if (!['city', 'elaris', 'sky'].includes(cardHomeWorld(id))) bad.push('world ' + id); if (isCounterCard(id)) bad.push('counter ' + id); });
  }
  out.cnt = cnt; out.last = last; out.bad = bad.slice(0, 5);
  out.cityOnly = [...new Set(Array.from({ length: 300 }, () => packContents('city', rand)).flat().map(cardHomeWorld))];
  // quests: elite and species pay a pack, the hunt doesn't
  state.quests = state.quests || { taken: {}, done: [] }; ensureQuests();
  const before = (state.packs || []).length, pool0 = state.pool.length;
  finishQuest({ id: 'city:elite', kind: 'elite', world: 'city', xp: 10, card: null, text: 'test' }, null);
  finishQuest({ id: 'city:hunt', kind: 'hunt', world: 'city', xp: 10, card: null, text: 'test' }, null);
  out.packsEarned = state.packs.length - before;
  out.rewardText = questReward({ kind: 'species', xp: 10, card: null });
  const torn = tearPack();
  out.tornCards = torn.cards.length; out.poolGrew = state.pool.length - pool0; out.packsLeft = state.packs.length;
  out.tornWorld = torn.pack.world;
  return out;
})()`);

for (const [w, v] of Object.entries(r.worlds)) {
  assert.ok(v.n >= 8, w + ' has a pack pool');
  assert.ok(v.legendary >= 1, w + ' has a legendary');
  assert.ok(v.minLeg >= v.maxCommon, w + ': every legendary scores at least as high as every common');
}
assert.strictEqual(r.bad.length, 0, JSON.stringify(r.bad) + ': ' + 'packs hold PACK_SIZE (3) cards from this world and earlier, no counters, the last at least uncommon');
assert.ok(r.cnt.common > r.cnt.uncommon && r.cnt.uncommon > r.cnt.rare && r.cnt.rare > r.cnt.legendary, 'rarer cards come less often (the open slots): ' + JSON.stringify(r.cnt));
assert.ok(r.last.uncommon > r.last.rare && r.last.rare > r.last.legendary, 'and in the last, at-least-uncommon slot: ' + JSON.stringify(r.last));
const legShare = (r.cnt.legendary + r.last.legendary) / (3000 * 3);
assert.ok(legShare > 0.015 && legShare < 0.05, 'about 3% legendary: ' + legShare);
assert.strictEqual(r.cityOnly.join(), 'city', 'a pack from the first world holds only its cards');
assert.strictEqual(r.packsEarned, 1, 'the elite quest pays a pack, the hunt does not');
assert.ok(/booster pack/.test(r.rewardText), 'the species quest names its pack');
assert.strictEqual(r.tornCards, 3); assert.strictEqual(r.poolGrew, 3, 'a torn pack puts its cards in the collection'); assert.strictEqual(r.packsLeft, 0);
assert.strictEqual(r.tornWorld, 'city');
console.log('booster packs ok', JSON.stringify(r.cnt));

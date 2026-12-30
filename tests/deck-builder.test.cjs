// Round 906 (owner: "Building a deck is tedious and there's a lot of scrolling"): the Deck screen as a deck builder,
// assets/deck-builder.js. The layout itself is checked in the browser by tests/deck-builder-browser.cjs.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const out = run(`(() => {
  const r = {};
  r.loaded = typeof deckBuilderLayout === 'function' && typeof showDeckBeforeBuilder === 'function';
  r.inDeck = [deckStackInDeck('2 of 3 copies in deck'), deckStackInDeck('In your active deck'), deckStackInDeck('Not in your deck'), deckStackInDeck('')];
  r.search = [deckSearchMatch('Ember Blade Deal 6 damage.', 'ember'), deckSearchMatch('Ember Blade Deal 6 damage.', 'blade damage'),
    deckSearchMatch('Ember Blade Deal 6 damage.', 'block'), deckSearchMatch('Anything', '')];
  const rows = [
    { name: 'Zeta', cost: 2, kind: 'ATTACK', inDeck: 0, fresh: 0, i: 0 },
    { name: 'Alpha', cost: 1, kind: 'SKILL', inDeck: 1, fresh: 0, i: 1 },
    { name: 'Mid', cost: 0, kind: 'ATTACK', inDeck: 0, fresh: 1, i: 2 },
    { name: 'Beta', cost: 1, kind: 'DEFENSE', inDeck: 2, fresh: 0, i: 3 }];
  r.sorts = {};
  for (const s of ['default', 'cost', 'name', 'kind', 'deck']) r.sorts[s] = deckSortRows(rows, s).map(x => x.name).join(',');
  newGame();
  const deck = state.pool.filter(c => state.deck.includes(c.uid));
  r.summary = deckSummary(deck);
  r.deckLen = state.deck.length;
  return JSON.stringify(r);
})()`);
const r = JSON.parse(out);
assert(r.loaded, 'the deck builder wraps showDeck');
assert.deepStrictEqual(r.inDeck, [2, 1, 0, 0], 'reads how many copies of a stack are in the deck');
assert.deepStrictEqual(r.search, [true, true, false, true], 'search matches every word, in any order, ignoring case');
assert.strictEqual(r.sorts.default, 'Zeta,Alpha,Mid,Beta', 'the default order is the one the screen drew');
assert.strictEqual(r.sorts.cost, 'Mid,Alpha,Beta,Zeta', 'cost sort: new cards first, then cheapest');
assert.strictEqual(r.sorts.name, 'Mid,Alpha,Beta,Zeta', 'name sort keeps new cards first');
assert.strictEqual(r.sorts.kind, 'Mid,Zeta,Beta,Alpha', 'type sort');
assert.strictEqual(r.sorts.deck, 'Mid,Alpha,Beta,Zeta', 'cards in the deck first');
assert.strictEqual(r.summary.n, r.deckLen, 'the summary counts the whole deck');
assert.strictEqual(r.summary.attacks + r.summary.defences + r.summary.other, r.summary.n, 'every card is counted once');
console.log('deck-builder: ok', JSON.stringify(r.summary));

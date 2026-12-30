// Round 906: the Deck screen as a deck builder, in the real page (serve the repo on :8123 first:
// python3 -m http.server 8123). Seventy cards in the collection: the collection fills the width (at least three cards a row
// at 1280px), the page is far shorter than the old single column, a click on a card adds a copy without losing your place,
// − on a deck row takes one out, search and List view work, and nothing throws.
const assert = require('assert');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(2500);
  await p.evaluate(() => { localStorage.removeItem('aethercede-deck-view'); newGame(); document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
    Object.keys(defs).filter(k => !defs[k].enemyOnly && defs[k].tiers).slice(0, 70).forEach((id, i) => { const c = make(id); c.soulbound = i % 3 === 0; state.pool.push(c); });
    state.seenCards = state.pool.map(c => c.uid); showDeck(); });
  await p.waitForTimeout(800);
  const m = () => p.evaluate(() => { const mm = document.getElementById('menuModal'); return { h: mm.scrollHeight, top: mm.scrollTop, deck: state.deck.length,
    cols: getComputedStyle(document.getElementById('poolCards')).gridTemplateColumns.split(' ').length }; });
  const a = await m();
  assert(a.cols >= 3, 'the collection fills the width: ' + a.cols + ' columns');
  assert(a.h < 12000, 'seventy cards no longer make a 30,000px page: ' + a.h);
  // make room in the deck, then click a card lower down: it goes in and the screen stays where it was
  await (await p.$$('#deckList .db-minus'))[0].click(); await p.waitForTimeout(300);
  assert.strictEqual((await m()).deck, a.deck - 1, '− takes a copy out of the deck');
  await p.evaluate(() => { document.getElementById('menuModal').scrollTop = 1500; }); await p.waitForTimeout(200);
  const before = await m();
  const target = await p.evaluateHandle(() => { const top = document.getElementById('menuModal').getBoundingClientRect().top;
    return [...document.querySelectorAll('#poolCards .card-wrap:not(.db-on) > .card')].find(c => c.getBoundingClientRect().top > top + 200); });
  await target.asElement().click(); await p.waitForTimeout(400);
  const after = await m();
  assert.strictEqual(after.deck, before.deck + 1, 'a click on a card adds a copy');
  assert(Math.abs(after.top - before.top) < 150, 'adding a card keeps your place: ' + before.top + ' -> ' + after.top);
  await p.fill('#deckSearch', 'block'); await p.waitForTimeout(200);
  const shown = await p.$$eval('#poolCards .card-wrap:not(.db-filtered)', e => e.length), all = await p.$$eval('#poolCards .card-wrap', e => e.length);
  assert(shown > 0 && shown < all, 'search narrows the collection: ' + shown + ' of ' + all);
  await p.fill('#deckSearch', ''); await p.click('.db-views button[data-view=list]'); await p.waitForTimeout(500);
  const l = await m();
  assert(l.h < a.h, 'List view is shorter than Cards view: ' + l.h + ' < ' + a.h);
  assert.strictEqual(await p.evaluate(() => localStorage.getItem('aethercede-deck-view')), 'list', 'the view is remembered');
  await p.evaluate(() => { closeMenu(); showMap && showMap(); });
  assert(!(await p.evaluate(() => document.getElementById('menuModal').classList.contains('deck-builder'))), 'other screens drop the deck layout');
  assert.deepStrictEqual(errs, [], 'no page errors');
  console.log('deck-builder-browser: ok', JSON.stringify({ cards: a, list: l.h }));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });

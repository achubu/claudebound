// Round 906 (owner: "Building a deck is tedious and there's a lot of scrolling, can you look into an improvement in the design"):
// the Deck screen is laid out as a deck builder. Since Round 890 the Vanguard panel took the workshop grid's narrow first column,
// which pushed the whole collection into a 256px column, one card a row with three tall buttons under each (76 cards made a page
// about 30,000px tall), and every add or remove rebuilt the screen. Now:
// - two panes: the active deck on the left, pinned while the collection scrolls, with a − on every row and a short summary;
//   the Vanguard and the side deck fold under it (`<details>`, open state kept);
// - the collection fills the rest of the width, with a search box, sorting and a Cards / List view (`deckBuilderView`, saved);
// - clicking a card adds a copy (the + button's own rules and messages); the buttons under a card are one small row;
// - adding or removing keeps your place (the modal's scroll position and the search box's focus survive the redraw).
// Everything is done to the screen the earlier showDeck wrappers drew, so their rules (deck size, copies, Soulbound, NEW cards,
// presets, Vanguards, side deck) all still apply.
let deckBuilderSearch = '', deckBuilderSort = 'default', deckBuilderOpen = { leader: false, side: false };
let deckBuilderView = (() => { try { return localStorage.getItem('aethercede-deck-view') === 'list' ? 'list' : 'cards'; } catch (e) { return 'cards'; } })();
const DECK_SORTS = [['default', 'Newest first'], ['cost', 'Cost'], ['name', 'Name'], ['kind', 'Type'], ['deck', 'In deck first']];

// how many copies of a stack are in the active deck, read from the line the deck screen writes under it
function deckStackInDeck(text) {
  const t = String(text || ''), m = t.match(/^(\d+) of (\d+)/);
  return m ? +m[1] : /^In your active deck/.test(t) ? 1 : 0;
}
// a stack matches the search when every word of it is in the card's name or rules
function deckSearchMatch(text, q) {
  const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean), t = String(text || '').toLowerCase();
  return words.every(w => t.includes(w));
}
// the order a sort puts stacks in: rows are { cost, name, kind, inDeck, fresh, i } (i: the order the screen drew them)
function deckSortRows(rows, by) {
  const cmp = {
    cost: (a, b) => a.cost - b.cost || a.name.localeCompare(b.name),
    name: (a, b) => a.name.localeCompare(b.name),
    kind: (a, b) => a.kind.localeCompare(b.kind) || a.cost - b.cost || a.name.localeCompare(b.name),
    deck: (a, b) => (b.inDeck > 0) - (a.inDeck > 0) || a.i - b.i
  }[by];
  const out = rows.slice();
  if (cmp) out.sort((a, b) => (b.fresh - a.fresh) || cmp(a, b) || a.i - b.i);
  return out;
}
// the active deck at a glance: card count, average cost and how many attacks, defences and others
function deckSummary(cards) {
  const st = cards.map(c => stat(c)), n = st.length;
  const att = st.filter(d => /attack|strike/i.test(d.kind)).length, def = st.filter(d => /defen|guard|block/i.test(d.kind)).length;
  const avg = n ? st.reduce((s, d) => s + (+d.cost || 0), 0) / n : 0;
  return { n, avg: Math.round(avg * 10) / 10, attacks: att, defences: def, other: n - att - def };
}
function deckRemoveOne(group) {
  const inDeck = group.cards.filter(c => state.deck.includes(c.uid)); if (!inDeck.length) return false;
  if (state.deck.length <= MIN_DECK) { toast('Keep at least ' + MIN_DECK + ' active cards.'); return false; }
  const drop = inDeck[inDeck.length - 1]; state.deck = state.deck.filter(id => id !== drop.uid); save(); return true;
}

function deckBuilderLayout() {
  const modal = typeof $ === 'function' && $('menuModal'); if (!modal || !modal.querySelector) return;
  const ws = modal.querySelector('.workshop'), pool = $('poolCards'), list = $('deckList'); if (!ws || !pool || !list) return;
  const deckPanel = list.closest('.panel'), poolPanel = pool.closest('.panel');
  const leader = ws.querySelector('.leader-workshop'), side = ws.querySelector('.side-workshop');
  modal.classList.add('deck-builder');
  const intro = [...modal.children].find(n => n.tagName === 'P' && n.classList.contains('muted'));
  const h2 = modal.querySelector(':scope > h2');
  if (intro && h2) { intro.classList.add('db-intro'); const i = document.createElement('span'); i.className = 'db-info'; i.textContent = 'ⓘ'; i.title = intro.textContent; h2.append(' ', i); }

  // left pane: the active deck, then the Vanguard and side deck folded
  const left = document.createElement('div'); left.className = 'db-left';
  left.append(deckPanel);
  const groups = stackCards(active());
  [...list.children].forEach((row, k) => {
    const g = groups[k]; if (!g) return;
    const minus = document.createElement('button'); minus.type = 'button'; minus.className = 'db-minus'; minus.textContent = '−';
    minus.title = 'Take a copy out of your deck'; minus.setAttribute('aria-label', 'Remove ' + stat(g.cards[0]).name + ' from your deck');
    minus.onclick = () => { if (deckRemoveOne(g)) showDeck(); };
    row.append(minus);
  });
  const sum = deckSummary(active()), head = deckPanel.querySelector('b');
  const sumEl = document.createElement('div'); sumEl.className = 'db-summary';
  sumEl.textContent = 'Avg cost ' + sum.avg + ' · ' + sum.attacks + ' attack' + (sum.attacks === 1 ? '' : 's') + ' · ' + sum.defences + ' defence' + (sum.defences === 1 ? '' : 's') + ' · ' + sum.other + ' other';
  if (head) head.after(sumEl);
  const deckHint = deckPanel.querySelector('p.muted'); if (deckHint) deckHint.textContent = 'Click a card to add a copy; − takes one out. Minimum ' + MIN_DECK + ' · maximum ' + maxDeckSize() + ' · ' + maxCopies() + ' copies of a card.';
  const fold = (panel, key, label) => {
    if (!panel) return;
    const d = document.createElement('details'); d.className = 'db-fold db-fold-' + key; d.open = !!deckBuilderOpen[key];
    d.ontoggle = () => { deckBuilderOpen[key] = d.open; };
    const s = document.createElement('summary'); s.textContent = label; d.append(s, panel); left.append(d);
  };
  const chosen = leader && leader.querySelector('.leader-pick.on b');
  fold(leader, 'leader', '⚑ Vanguard' + (chosen ? ' · ' + chosen.textContent : ''));
  const sideHead = side && side.querySelector('b');
  fold(side, 'side', '◈ ' + (sideHead ? sideHead.textContent : 'Side deck'));

  // right pane: a toolbar, then the collection
  const right = document.createElement('div'); right.className = 'db-right'; right.append(poolPanel);
  const bar = document.createElement('div'); bar.className = 'db-toolbar';
  const search = document.createElement('input'); search.type = 'search'; search.id = 'deckSearch'; search.placeholder = 'Search cards…';
  search.value = deckBuilderSearch; search.setAttribute('aria-label', 'Search your cards');
  const sort = document.createElement('select'); sort.id = 'deckSort'; sort.setAttribute('aria-label', 'Sort cards');
  for (const [v, t] of DECK_SORTS) { const o = document.createElement('option'); o.value = v; o.textContent = t; sort.append(o); }
  sort.value = deckBuilderSort;
  const views = document.createElement('div'); views.className = 'db-views';
  for (const [v, t] of [['cards', '▦ Cards'], ['list', '☰ List']]) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.view = v; b.textContent = t; b.classList.toggle('selected', deckBuilderView === v);
    b.onclick = () => { deckBuilderView = v; try { localStorage.setItem('aethercede-deck-view', v); } catch (e) {} showDeck(); };
    views.append(b);
  }
  const filters = $('filters'); const legend = poolPanel.querySelector('p'); if (legend && legend.querySelector('.soul-legend')) legend.classList.add('db-legend');
  bar.append(search, sort, views); if (filters) bar.append(filters);
  poolPanel.prepend(bar);
  poolPanel.classList.toggle('db-list', deckBuilderView === 'list');
  ws.replaceChildren(left, right); ws.classList.add('db-grid');

  // the cards: click to add, one compact row of buttons, an in-deck chip
  const rows = [...pool.querySelectorAll(':scope > .card-wrap')].map((wrap, i) => {
    const card = wrap.querySelector('.card'), info = wrap.querySelector('.stack-info'), acts = wrap.querySelector('.actions');
    const btns = acts ? [...acts.querySelectorAll('button')] : [];
    const add = btns.find(b => /^\+/.test(b.textContent.trim())), rem = btns.find(b => /^−/.test(b.textContent.trim()));
    const destroy = btns.find(b => b.classList.contains('danger')), up = btns.find(b => b !== add && b !== rem && b !== destroy);
    const inDeck = deckStackInDeck(info && info.textContent);
    if (add) { add.title = add.textContent.trim(); add.textContent = '+'; add.setAttribute('aria-label', add.title); }
    if (rem) { rem.title = rem.textContent.trim(); rem.textContent = '−'; rem.setAttribute('aria-label', rem.title); }
    if (up) { up.title = up.textContent.trim(); if (!up.disabled) up.innerHTML = '⬆<span class="db-word"> Upgrade</span>'; }
    if (destroy) { destroy.title = destroy.textContent.trim(); const m = destroy.title.match(/\+◇\s*\d+/); if (!destroy.disabled) destroy.textContent = '🗑' + (m ? ' ' + m[0] : ''); else destroy.classList.add('info-only'); }
    if (card) {
      card.title = add && !add.disabled ? 'Click to add a copy to your deck' : (add ? add.title : '');
      card.onclick = () => { if (add && !add.disabled) add.click(); };
    }
    wrap.classList.toggle('db-on', inDeck > 0);
    if (info) info.classList.add('db-hidden-info');
    const name = wrap.querySelector('.card-name'), cost = wrap.querySelector('.cost'), type = wrap.querySelector('.type'), rules = wrap.querySelector('.rules');
    const row = { wrap, i, inDeck, fresh: wrap.classList.contains('deck-new') ? 1 : 0, name: name ? name.textContent : '', cost: cost ? +cost.textContent || 0 : 0,
      kind: type ? type.textContent : '', text: (name ? name.textContent : '') + ' ' + (rules ? rules.textContent : '') };
    if (inDeck > 0) { const chip = document.createElement('span'); chip.className = 'db-chip'; chip.textContent = 'In deck ×' + inDeck; wrap.append(chip); }
      const tl = type; if (inDeck > 0 && tl) { const t = document.createElement('span'); t.className = 'db-chip-inline'; t.textContent = 'In deck ×' + inDeck; tl.append(t); }
    return row;
  });
  for (const r of deckSortRows(rows, deckBuilderSort)) pool.append(r.wrap);
  const empty = document.createElement('p'); empty.className = 'muted db-empty'; empty.textContent = 'No cards match your search.'; pool.after(empty);
  const applySearch = () => { let shown = 0; for (const r of rows) { const on = deckSearchMatch(r.text, deckBuilderSearch); r.wrap.classList.toggle('db-filtered', !on); shown += on; } empty.hidden = shown > 0; };
  search.oninput = () => { deckBuilderSearch = search.value; applySearch(); };
  sort.onchange = () => { deckBuilderSort = sort.value; showDeck(); };
  applySearch();
  // List view: the name keeps clear of the buttons beside it, however many there are
  if (deckBuilderView === 'list') for (const r of rows) { const a = r.wrap.querySelector('.actions'); if (a && a.offsetWidth) r.wrap.style.setProperty('--db-acts', (a.offsetWidth + 8) + 'px'); }
}

const showDeckBeforeBuilder = showDeck;
showDeck = function () {
  const modal = typeof $ === 'function' && $('menuModal'), overlay = typeof $ === 'function' && $('menuOverlay');
  const redraw = !!(modal && overlay && overlay.classList && !overlay.classList.contains('hidden') && $('poolCards') && modal.classList && modal.classList.contains('deck-builder'));
  const top = redraw ? modal.scrollTop : 0, focused = redraw && document.activeElement && document.activeElement.id === 'deckSearch';
  if (!redraw) deckBuilderSearch = '';
  if (modal && modal.classList) modal.classList.remove('deck-builder');
  const out = showDeckBeforeBuilder.apply(this, arguments);
  try {
    deckBuilderLayout();
    if (redraw) { modal.scrollTop = top; if (focused && $('deckSearch')) { const s = $('deckSearch'); s.focus(); try { s.setSelectionRange(s.value.length, s.value.length); } catch (e) {} } }
  } catch (e) { if (typeof console !== 'undefined') console.warn('deck builder', e); }
  return out;
};
// other screens share #menuModal: they don't get the deck builder's layout
if (typeof openMenu === 'function') {
  const openMenuBeforeBuilder = openMenu;
  openMenu = function () { const m = typeof $ === 'function' && $('menuModal'); if (m && m.classList) m.classList.remove('deck-builder'); return openMenuBeforeBuilder.apply(this, arguments); };
}
if (typeof $ === 'function' && $('deckBtn')) $('deckBtn').onclick = () => showDeck();

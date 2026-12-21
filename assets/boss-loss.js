'use strict';
// =====================================================================
// Round 682 (owner: "on boss fights let players choose the card you lose on defeat"); Round 827 (owner: "if you lose to a
// boss or a regular enemy, lose either 3 cards of your choice or 1 random card").
// Every defeat first destroys one random non-Soulbound card from the active deck (so a closed page keeps that loss). When the
// active deck holds at least LOSS_PICK such cards, the defeat screen then offers the trade: keep the random loss, or put that
// card back and give up LOSS_PICK cards of your own choosing from the active deck instead. Soulbound cards are never offered.
// =====================================================================
const LOSS_PICK = 3;
const loseBattleBeforeBossLoss = loseBattle;
loseBattle = function () {
  const b = state && state.battle;
  const before = state.pool.slice(), deckBefore = state.deck.slice(), cands = active().filter(c => !c.soulbound).map(c => c.uid);
  const out = loseBattleBeforeBossLoss.apply(this, arguments);
  if (b && state.battle === b && b.phase === 'lost' && b.lostCard) {
    const gone = before.find(c => !state.pool.includes(c));
    if (gone && cands.length >= LOSS_PICK) b.lossChoice = { removed: gone, wasActive: deckBefore.includes(gone.uid), at: deckBefore.indexOf(gone.uid), cands, picks: [], choosing: false, done: false };
  }
  return out;
};
// Keep the random loss.
function lossKeepRandom() { const b = state && state.battle, L = b && b.lossChoice; if (!L || L.done) return false; L.done = true; save(); return true; }
// Give up LOSS_PICK chosen cards instead: the random card comes back first.
function lossChooseCards(uids) {
  const b = state && state.battle, L = b && b.lossChoice; if (!L || L.done || !Array.isArray(uids)) return false;
  const pick = [...new Set(uids)]; if (pick.length !== LOSS_PICK || pick.some(u => !L.cands.includes(u))) return false;
  if (pick.some(u => u !== L.removed.uid && !state.pool.some(c => c.uid === u && !c.soulbound))) return false;
  const back = L.removed; state.pool.push(back);
  if (L.wasActive) L.at >= 0 && L.at <= state.deck.length ? state.deck.splice(L.at, 0, back.uid) : state.deck.push(back.uid);
  const cards = pick.map(u => state.pool.find(c => c.uid === u));
  state.pool = state.pool.filter(c => !pick.includes(c.uid)); state.deck = state.deck.filter(u => !pick.includes(u));
  b.lostCards = cards.map(c => ({ id: c.id, name: stat(c).name, level: c.level, uses: c.uses }));
  b.lostCard = b.lostCards[0]; b.lost = b.lostCards.map(c => c.name).join(', ');
  if (b.defeatSummary) b.defeatSummary.deckCount = state.deck.length;
  L.done = true; L.three = true; save(); return true;
}
// Round 682's name, kept for one-card calls: picking the random card keeps it lost.
function bossLossPick(uid) { const L = state && state.battle && state.battle.lossChoice; return !!L && uid === L.removed.uid && lossKeepRandom(); }
const renderDefeatBeforeBossLoss = renderDefeat;
renderDefeat = function (b, m) {
  const L = b && b.lossChoice;
  if (!L || L.done) return renderDefeatBeforeBossLoss.apply(this, arguments);
  const head = '<section class="defeat-summary" role="alert" aria-labelledby="defeatTitle"><div class="eyebrow">' + (b.enemy && b.enemy.boss ? 'BOSS ' : '') + 'ENCOUNTER LOST</div>';
  if (!L.choosing) {
    // Round 828 (owner: "don't show them the random card they will lose, it's a gamble"): the random card stays hidden until chosen
    m.innerHTML = head + '<h2 id="defeatTitle">Choose your loss</h2><p class="muted">Gamble on 1 random card from your active deck, or choose ' + LOSS_PICK + ' cards to lose instead. Soulbound cards are protected.</p>'
      + '<div class="poi-actions"><button id="lossKeep" class="primary">Lose 1 random card</button><button id="lossPick">Choose ' + LOSS_PICK + ' cards</button></div></section>';
    document.getElementById('lossKeep').onclick = () => { if (lossKeepRandom()) renderBattle(); };
    document.getElementById('lossPick').onclick = () => { L.choosing = true; L.picks = []; renderBattle(); };
    return;
  }
  const cards = L.cands.map(u => u === L.removed.uid ? L.removed : state.pool.find(c => c.uid === u)).filter(Boolean);
  m.innerHTML = head + '<h2 id="defeatTitle">Choose ' + LOSS_PICK + ' cards to lose</h2><p class="muted">' + L.picks.length + ' of ' + LOSS_PICK + ' chosen. Tap a card again to keep it.</p>'
    + '<div class="cards" id="lossChoice"></div><div class="poi-actions"><button id="lossConfirm" class="primary"' + (L.picks.length === LOSS_PICK ? '' : ' disabled') + '>Lose these ' + LOSS_PICK + '</button><button id="lossBack">Back</button></div></section>';
  const host = document.getElementById('lossChoice');
  for (const c of cards) {
    const el = cardElement(c, () => { const i = L.picks.indexOf(c.uid); if (i >= 0) L.picks.splice(i, 1); else if (L.picks.length < LOSS_PICK) L.picks.push(c.uid); renderBattle(); });
    if (L.picks.includes(c.uid) && el && el.classList) el.classList.add('loss-picked');
    host.append(el);
  }
  document.getElementById('lossConfirm').onclick = () => { if (lossChooseCards(L.picks)) renderBattle(); };
  document.getElementById('lossBack').onclick = () => { L.choosing = false; renderBattle(); };
};
if (typeof document !== 'undefined' && document.head && document.createElement) { const st = document.createElement('style'); st.textContent = '.loss-picked{outline:3px solid #e0524f;outline-offset:2px;opacity:.75}'; document.head.append(st); }

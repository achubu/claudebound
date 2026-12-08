'use strict';
// =====================================================================
// Round 682 (owner: "on boss fights let players choose the card they lose on defeat").
// Losing a fight still destroys one non-Soulbound card from the active deck (Round 297, intended). After a BOSS or mini-boss
// fight the defeat screen lets you pick which one: the random loss happens first (so a closed page keeps it), and choosing
// another card puts the first one back and takes the chosen one instead. Any other loss stays random.
// =====================================================================
const loseBattleBeforeBossLoss = loseBattle;
loseBattle = function () {
  const b = state && state.battle, boss = !!(b && b.enemy && b.enemy.boss);
  const before = boss ? state.pool.slice() : null, deckBefore = boss ? state.deck.slice() : null;
  const cands = boss ? active().filter(c => !c.soulbound).map(c => c.uid) : null;
  const out = loseBattleBeforeBossLoss.apply(this, arguments);
  if (boss && state.battle === b && b.phase === 'lost' && b.lostCard) {
    const gone = before.find(c => !state.pool.includes(c));
    if (gone && cands.length > 1) b.lossChoice = { removed: gone, wasActive: deckBefore.includes(gone.uid), cands, done: false };
  }
  return out;
};
function bossLossPick(uid) {
  const b = state && state.battle, L = b && b.lossChoice; if (!L || L.done || !L.cands.includes(uid)) return false;
  if (uid !== L.removed.uid) {
    const c = state.pool.find(x => x.uid === uid); if (!c || c.soulbound) return false;
    const at = state.deck.indexOf(uid);
    state.pool = state.pool.filter(x => x.uid !== uid); state.deck = state.deck.filter(x => x !== uid);
    state.pool.push(L.removed); if (L.wasActive) at >= 0 ? state.deck.splice(at, 0, L.removed.uid) : state.deck.push(L.removed.uid);
    b.lostCard = { id: c.id, name: stat(c).name, level: c.level, uses: c.uses }; b.lost = b.lostCard.name;
    if (b.defeatSummary) b.defeatSummary.deckCount = state.deck.length;
  }
  L.done = true; save(); return true;
}
const renderDefeatBeforeBossLoss = renderDefeat;
renderDefeat = function (b, m) {
  const L = b && b.lossChoice;
  if (!L || L.done) return renderDefeatBeforeBossLoss.apply(this, arguments);
  const seen = new Set(), cards = L.cands.map(u => u === L.removed.uid ? L.removed : state.pool.find(c => c.uid === u)).filter(Boolean)
    .filter(c => { const k = c.id + '|' + c.level + '|' + c.uses; if (seen.has(k)) return false; seen.add(k); return true; }); // (identical copies shown once)
  m.innerHTML = '<section class="defeat-summary" role="alert" aria-labelledby="defeatTitle"><div class="eyebrow">BOSS ENCOUNTER LOST</div><h2 id="defeatTitle">Choose the card you lose</h2>'
    + '<p class="muted">A boss defeat costs one Impermanent card from your active deck. You choose which. Soulbound cards are protected.</p><div class="cards" id="lossChoice"></div></section>';
  const host = document.getElementById('lossChoice');
  for (const c of cards) host.append(cardElement(c, () => { if (bossLossPick(c.uid)) renderBattle(); }));
};

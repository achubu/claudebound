'use strict';
// =====================================================================
// Round 854 (owner: "lets add cool effects such as blind, which hides the enemy cards from being visible for 1 or 2 turns,
// maybe a card that disables the side deck from 1 or 2 turns"; "dont overlap, if it already exists no need to mess with it"):
// two new afflictions that boss cards carry (riders in DUEL_DECKS). The third idea, halving your damage for a turn, is
// Enfeeble (Frail) already, so it was left alone.
//   🕶 Blind        for your next 2 turns his hand is face down: you see how many cards he holds, not what they are
//   ⊘ Aether Seal  for your next 2 turns you can't draw or play side-deck cards (Pitch still turns cards into Aether)
// Both are afflictions: ⚓ Anchor prevents them, Cleanse (cleanseOne) clears them, and a counter that answers afflictions
// (counter-cards.js) stops his cards inflicting them.
// =====================================================================
const BLIND_TURNS = 2, SEAL_TURNS = 2;
Object.assign(AFFLICTIONS, {
  blind: { name: 'Blind', icon: '🕶', type: 'hex', desc: () => 'Blind: for your next ' + BLIND_TURNS + ' turns his hand is face down.', answer: ['purify', 'anchor'] },
  seal: { name: 'Aether Seal', icon: '⊘', type: 'hex', desc: () => 'Aether Seal: for your next ' + SEAL_TURNS + ' turns you can\'t draw or play side-deck cards.', answer: ['anchor'] }
});
if (typeof COUNTER_AFFLICT !== 'undefined') { COUNTER_AFFLICT.add('blind'); COUNTER_AFFLICT.add('seal'); }

const applyHexBeforeBlind = applyHex;
applyHex = function (b, id) {
  if (id === 'blind') { b.blind = BLIND_TURNS; b.logs.push('🕶 Blind: his hand is hidden from you for ' + BLIND_TURNS + ' turns.'); return; }
  if (id === 'seal') { b.sideSealed = SEAL_TURNS; b.logs.push('⊘ Aether Seal: your side deck is sealed for ' + SEAL_TURNS + ' turns.'); return; }
  return applyHexBeforeBlind.apply(this, arguments);
};
// They count down at the end of your turn, before his card lands (as Frail does), so a fresh one covers your next two turns.
const endTurnBeforeBlind = endTurn;
endTurn = function () {
  const b = state && state.battle;
  if (b && b.phase === 'fight') { if (b.blind > 0) b.blind--; if (b.sideSealed > 0) b.sideSealed--; }
  return endTurnBeforeBlind.apply(this, arguments);
};
function blinded(b = state && state.battle) { return !!(b && b.blind > 0); }
function sideSealed(b = state && state.battle) { return !!(b && b.sideSealed > 0); }

// Blind: his hand is drawn face down, and the forecast says only that he plays one of them.
if (typeof duelPanelHTML === 'function') {
  const duelPanelBeforeBlind = duelPanelHTML;
  duelPanelHTML = function (b) {
    if (!blinded(b)) return duelPanelBeforeBlind.apply(this, arguments);
    const d = b.duel, back = '<div class="duel-card duel-blind" title="Blind: you can\'t see this card"><div class="duel-back">🕶</div><div><b>Hidden</b><span>Blind for ' + b.blind + ' more turn' + (b.blind > 1 ? 's' : '') + '</span></div></div>';
    return '<div class="duel-head"><b>🕶 ' + b.enemy.name + '\'s hand: Blind</b><span>' + d.hand.length + ' in hand · ' + d.draw.length + ' in deck · ' + d.discard.length + ' played</span></div>'
      + '<div class="duel-hand">' + d.hand.map(() => back).join('') + '</div>';
  };
}
const enemyPlanBeforeBlind = enemyPlan;
enemyPlan = function (b = state.battle) {
  const p = enemyPlanBeforeBlind.apply(this, arguments);
  return p && p.hidden && blinded(b) ? { ...p, name: '🕶 Blind: you can\'t see his hand', blind: true } : p;
};

// Aether Seal: no side-deck draws or plays.
const playSideCardBeforeSeal = playSideCard;
playSideCard = function () { if (sideSealed()) return toast('⊘ Aether Seal: your side deck is sealed for ' + state.battle.sideSealed + ' more turn' + (state.battle.sideSealed > 1 ? 's' : '') + '.'); return playSideCardBeforeSeal.apply(this, arguments); };
const drawSideBeforeSeal = drawSide;
drawSide = function () { if (sideSealed()) return toast('⊘ Aether Seal: your side deck is sealed.'); return drawSideBeforeSeal.apply(this, arguments); };
const sideUsableBeforeSeal = sideUsable;
sideUsable = function (b) { return sideSealed(b) ? false : sideUsableBeforeSeal.apply(this, arguments); };

// Cleanse clears them too (after the older afflictions).
if (typeof cleanseOne === 'function') {
  const cleanseOneBeforeBlind = cleanseOne;
  cleanseOne = function (b) {
    const out = cleanseOneBeforeBlind.apply(this, arguments); if (out) return out;
    if (b.blind > 0) { b.blind = 0; return 'Blind'; }
    if (b.sideSealed > 0) { b.sideSealed = 0; return 'Aether Seal'; }
    return out;
  };
}
if (typeof document !== 'undefined' && document.head && typeof document.head.appendChild === 'function') {
  const st = document.createElement('style');
  st.textContent = '.duel-blind .duel-back{display:flex;align-items:center;justify-content:center;font-size:22px;background:repeating-linear-gradient(45deg,#1b2238,#1b2238 6px,#232c47 6px,#232c47 12px);border-radius:4px;min-height:34px;min-width:34px}'
    + '.duel-blind{opacity:.85}#sidePanel.sealed,.side-sealed{filter:grayscale(1) brightness(.7)}';
  document.head.appendChild(st);
}

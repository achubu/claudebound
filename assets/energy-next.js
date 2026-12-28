'use strict';
// =====================================================================
// Round 901 (owner: "add new ways that allow you to get to 4 energy on your next turn if possible" and "maybe a side deck
// card can have that effect as well"). Each new card (EXPANSION_WAVE_4 in assets/card-expansion.js) reaches next turn's extra
// energy its own way:
//   🔋 Reserve N        up to N energy you leave unspent this turn carries over (Power Bank, Neon Aftermath).
//   🔆 Charged Guard N  end your turn with N+ Block: +1 energy next turn (Solar Cell, Solaris).
//   🪶 Momentum N       played after 2+ other cards this turn: +N energy next turn (Updraft Rhythm, Sky Isles).
//   🌱 Dormant N        still in your hand when your turn ends: +N energy next turn; played, it is a Skill like any other
//                       (Dormant Seed, Elaris).
//   ⏱ Wind-up N        +1 energy on each of your next N turns (Mainspring Coil, Chronospire).
//   ⚡ Surge N           +N energy next turn (assets/card-twists.js; Stormcell Overload, Vespera).
// The side deck's 🔋 Charge Cell (SIDE_CARDS.chargeCell): +1 energy and +1 card next turn.
// =====================================================================
const ENERGY_NEXT_TEXT = {
  bank: n => '🔋 Reserve: up to ' + n + ' unspent energy carries over to your next turn.',
  guardCharge: n => '🔆 Charged Guard: if you end your turn with ' + n + '+ Block, +1 energy next turn.',
  momentum: n => '🪶 Momentum: if you already played 2 cards this turn, +' + n + ' energy next turn.',
  dormant: n => '🌱 Dormant: if this card is in your hand when your turn ends, +' + n + ' energy next turn.',
  windUp: n => '⏱ Wind-up: +1 energy on each of your next ' + n + ' turns.'
};
const ENERGY_NEXT_KEYS = Object.keys(ENERGY_NEXT_TEXT);
const MOMENTUM_AT = 2;
// Worth per point in the card-power score (assets/booster-packs.js), so rarity follows power like every other card.
const ENERGY_NEXT_POWER = { bank: 4, guardCharge: 0.3, momentum: 3.5, dormant: 4, windUp: 4.5 };
if (typeof CARD_POWER_WEIGHTS === 'object') Object.assign(CARD_POWER_WEIGHTS, ENERGY_NEXT_POWER);
if (typeof cardRarityCache !== 'undefined') cardRarityCache = null;

function energyNextTier(c) { return c && defs[c.id] && defs[c.id].tiers && (defs[c.id].tiers[c.level || 0] || defs[c.id].tiers[0]); }

const rulesBeforeEnergyNext = rules;
rules = function (c) {
  const base = rulesBeforeEnergyNext(c), d = energyNextTier(c);
  if (!d) return base;
  const extra = ENERGY_NEXT_KEYS.filter(k => d[k]).map(k => ENERGY_NEXT_TEXT[k](d[k]));
  return extra.length ? (base + ' ' + extra.join(' ')).trim() : base;
};

// Playing the card arms its effect for the end of this turn.
const cardEffectBeforeEnergyNext = cardEffect;
cardEffect = function (c) {
  const b = state.battle, d = energyNextTier(c);
  const links = typeof chainLinks === 'function' ? chainLinks(b) : 0; // cards already played this turn
  const r = cardEffectBeforeEnergyNext.apply(this, arguments);
  if (!b || state.battle !== b || !d) return r;
  if (d.bank) b.bankNext = (b.bankNext || 0) + d.bank;
  if (d.guardCharge) b.guardCharge = b.guardCharge ? Math.min(b.guardCharge, d.guardCharge) : d.guardCharge;
  if (d.momentum && links >= MOMENTUM_AT) { b.surgeNext = (b.surgeNext || 0) + d.momentum; b.logs.push('🪶 Momentum: +' + d.momentum + ' energy next turn.'); }
  if (d.windUp) b.windUp = (b.windUp || 0) + d.windUp;
  return r;
};

// The side deck's Charge Cell.
if (typeof SIDE_CARDS === 'object') {
  SIDE_CARDS.chargeCell = { name: 'Charge Cell', icon: '🔋', cost: 0, tier: 1, kind: 'Tempo', text: () => 'Next turn: +1 energy and draw 1 more card.' };
  const sideEffectBeforeEnergyNext = sideEffect;
  sideEffect = function (b, id) {
    if (id !== 'chargeCell') return sideEffectBeforeEnergyNext.apply(this, arguments);
    b.surgeNext = (b.surgeNext || 0) + 1; b.drawNext = (b.drawNext || 0) + 1;
    b.logs.push(SIDE_CARDS.chargeCell.name + ': +1 energy and +1 card next turn.');
  };
}

// The turn ends: read what is left (energy, Block, the hand) before the enemy acts and the hand is discarded.
const endTurnBeforeEnergyNext = endTurn;
endTurn = function () {
  const b = state.battle; if (!b || b.phase !== 'fight') return endTurnBeforeEnergyNext.apply(this, arguments);
  const turn = b.turn, spare = Math.max(0, b.energy || 0);
  const banked = Math.min(spare, b.bankNext || 0);
  const guard = b.guardCharge && (b.block || 0) >= b.guardCharge ? 1 : 0;
  const dormant = (b.hand || []).reduce((n, c) => { const d = energyNextTier(c); return n + (d && d.dormant || 0); }, 0);
  const wind = b.windUp > 0 ? 1 : 0;
  b.bankNext = 0; b.guardCharge = 0;
  if (wind) b.windUp -= 1;
  const r = endTurnBeforeEnergyNext.apply(this, arguments);
  if (state.battle !== b || b.phase !== 'fight' || !(b.turn > turn)) return r;
  const parts = [];
  if (banked) { b.energy += banked; parts.push('🔋 Reserve +' + banked); }
  if (guard) { b.energy += 1; parts.push('🔆 Charged Guard +1'); }
  if (dormant) { b.energy += dormant; parts.push('🌱 Dormant +' + dormant); }
  if (wind) { b.energy += 1; parts.push('⏱ Wind-up +1'); }
  if (parts.length) { b.logs.push(parts.join(', ') + ' energy.'); if (typeof save === 'function') save(); if (typeof renderBattle === 'function') renderBattle(); }
  return r;
};

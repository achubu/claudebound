'use strict';
// =====================================================================
// Round 891 (owner: "i know you made more cards but a lot are the same, try to add new mechanics to duplicates"): ten new
// mechanics, each given to cards that had the same effects as another card at the same cost, so every new card plays its own way.
//   ✦ Execute N      +N damage while the enemy is below half health.
//   ⌖ Mark N         your other attacks this turn deal +N damage.
//   ❤ Last Stand N   +N damage (or Block on a defence) while you are below half health.
//   ♻ Salvage N      +1 damage for every N cards in your discard pile.
//   ⚕ Leech          heal half the damage this card deals.
//   ↩ Recall         put the newest other card of your discard pile into your hand.
//   ⚠ Recoil N       you lose N health.
//   ✳ Thorns N       if the enemy attacks you this turn, it takes N damage.
//   ⏲ Delayed N      deal N damage when your next turn begins.
//   ⛨ Brace N / ⚡ Surge N   start your next turn with N Block / N more energy.
// A card's twist replaces the effect it shared with its look-alikes, or is added to it (TWIST_CARDS); no two new cards at one
// cost play alike any more (tests/card-twists.test.cjs).
// =====================================================================
const TWIST_CARDS = {
  // Attacks that were all "damage + Follow-through"
  neonBaton:      { drop: ['follow'], add: { mark: [2, 2, 3, 3] } },
  duneStrider:    { drop: ['follow'], add: { lastStand: [5, 6, 7, 9] } },
  sirocco:        { drop: ['follow'], add: { delayed: [5, 6, 7, 9] } },
  skyHook:        { drop: ['follow'], add: { recall: [1, 1, 1, 1] } },
  creeperLash:    { drop: ['follow'], add: { leech: [1, 1, 1, 1] } },
  tidalHook:      { drop: ['follow'], add: { execute: [5, 6, 7, 9] } },
  // Defences that were all "Block + Bind" at 2 energy
  aeroBarrier:    { drop: ['bind'], add: { surgeNext: [1, 1, 1, 1] } },
  skyAnchor:      { drop: ['bind'], add: { lastStand: [6, 7, 8, 10] } },
  coralBastion:   { drop: ['bind'], add: { thorns: [6, 7, 8, 10] } },
  frozenSecond:   { add: { brace: [4, 5, 6, 7] } },
  sandshroud:     { drop: ['bind'], add: { brace: [4, 5, 6, 7] } },
  // "damage + Breach" at 1 energy
  spikeDriver:    { drop: ['breach'], add: { salvage: [3, 3, 2, 2] } },
  obsidianEdge:   { add: { execute: [3, 4, 5, 6] } },
  ripCurrent:     { add: { recall: [1, 1, 1, 1] } },
  causalityBreak: { drop: ['breach'], add: { delayed: [6, 7, 8, 10] } },
  // "damage + Amplify"
  overchargedShot:{ drop: ['amplify'], add: { damage: [10, 12, 14, 16], recoil: [3, 3, 3, 3] } },
  highAltitude:   { add: { execute: [4, 5, 6, 7] } },
  pendulumSwing:  { add: { delayed: [4, 5, 6, 7] } },
  // One look-alike each
  pulseCannon:    { add: { mark: [3, 3, 4, 4] } },
  entropyRay:     { drop: ['poison'], add: { salvage: [2, 2, 2, 1] } },
  overwind:       { add: { recoil: [2, 2, 2, 2], surgeNext: [1, 1, 1, 1] } },
  temporalEcho:   { drop: ['drawNext'], add: { recall: [1, 1, 1, 1], delayed: [4, 4, 5, 6] } },
  brineWall:      { drop: ['heal'], add: { thorns: [4, 5, 6, 7] } },
  conduit:        { drop: ['block'], add: { surgeNext: [1, 1, 1, 1] } },
  gearstorm:      { add: { salvage: [4, 4, 3, 3] } },
  recoilSpring:   { add: { damage: [9, 11, 13, 16], recoil: [2, 2, 2, 2] } },
  surgeTide:      { drop: ['heal'], add: { leech: [1, 1, 1, 1] } },
  jetstream:      { drop: ['draw'], add: { draw: [1, 1, 2, 2], surgeNext: [1, 1, 1, 1] } },
  paradoxShield:  { drop: ['mirrorBlock'], add: { brace: [6, 7, 8, 10] } },
  gearGuard:      { drop: ['drawNext'], add: { recall: [1, 1, 1, 1] } },
  seedVault:      { drop: ['draw'], add: { brace: [3, 3, 4, 5] } },
  dawnMend:       { drop: ['heat'], add: { recall: [1, 1, 1, 1] } },
  cirrusStep:     { drop: ['draw'], add: { mark: [2, 2, 3, 3] } },
  staticTap:      { add: { leech: [1, 1, 1, 1] } },
  escapement:     { add: { thorns: [3, 4, 5, 6] } }
};
const TWIST_TEXT = {
  execute: n => '✦ Execute: +' + n + ' damage while the enemy is below half health.',
  mark: n => '⌖ Mark: your other attacks this turn deal +' + n + ' damage.',
  lastStand: (n, d) => '❤ Last Stand: +' + n + (d.block && !d.damage ? ' Block' : ' damage') + ' while you are below half health.',
  salvage: n => '♻ Salvage: +1 damage for every ' + n + ' cards in your discard pile.',
  leech: () => '⚕ Leech: heal half the damage dealt.',
  recall: () => '↩ Recall: put the newest other card in your discard pile into your hand.',
  recoil: n => '⚠ Recoil: you lose ' + n + ' health.',
  thorns: n => '✳ Thorns: if the enemy attacks you this turn, it takes ' + n + ' damage.',
  delayed: n => '⏲ Delayed: deal ' + n + ' damage when your next turn begins.',
  brace: n => '⛨ Brace: start your next turn with ' + n + ' Block.',
  surgeNext: n => '⚡ Surge: +' + n + ' energy next turn.'
};
const TWIST_KEYS = Object.keys(TWIST_TEXT);
// Worth per point in the card-power score (assets/booster-packs.js), so rarity still follows power.
const TWIST_POWER = { execute: 0.5, mark: 1.5, lastStand: 0.5, salvage: 0, leech: 3, recall: 3, recoil: -1.2, thorns: 0.7, delayed: 0.9, brace: 0.8, surgeNext: 5 };
const TWIST_SALVAGE_WORTH = 3; // salvage's usual damage in a fight, for the score

function twistTiers(tiers, t) {
  return tiers.map((tier, lv) => {
    const out = { ...tier };
    for (const k of t.drop || []) delete out[k];
    for (const [k, v] of Object.entries(t.add || {})) out[k] = v[lv];
    return out;
  });
}
function twistApply() {
  let boosted = false;
  for (const [id, t] of Object.entries(TWIST_CARDS)) {
    const def = defs[id]; if (!def || !def.tiers || def.twisted) continue;
    // Attack cards are rescaled per world from their printed tiers (assets/attack-boost.js): twist the printed tiers.
    if (typeof attackBoostBase === 'object' && attackBoostBase[id]) { attackBoostBase[id] = twistTiers(attackBoostBase[id], t); boosted = true; }
    else def.tiers.splice(0, def.tiers.length, ...twistTiers(def.tiers, t)); // in place: other code keeps references to the array
    def.twisted = true;
    // A card that lost its world mechanic (Dawn Mend's Heat) leaves that mechanic's card list.
    if (typeof WORLD_MECHANICS === 'object') for (const m of Object.values(WORLD_MECHANICS)) if (m && Array.isArray(m.cards) && m.cards.includes(id) && (t.drop || []).some(k => !def.tiers[0][k] && m.cards)) {
      const keys = Object.keys(def.tiers[0]); if (!keys.some(k => typeof EXPANSION_MECH_KEY === 'object' && EXPANSION_MECH_KEY[k] && WORLD_MECHANICS[EXPANSION_MECH_KEY[k]] === m)) m.cards.splice(m.cards.indexOf(id), 1);
    }
  }
  if (boosted && typeof applyAttackBoost === 'function') { const was = attackBoosted; attackBoosted = null; applyAttackBoost(was ? 'elaris' : 'city'); }
  if (typeof CARD_POWER_WEIGHTS === 'object') Object.assign(CARD_POWER_WEIGHTS, TWIST_POWER);
  if (typeof cardRarityCache !== 'undefined') cardRarityCache = null;
  if (typeof cardPower === 'function' && !cardPower.twisted) {
    const before = cardPower;
    cardPower = function (id) { const p = before.apply(this, arguments), d = defs[id] && defs[id].tiers && defs[id].tiers[0]; return d && d.salvage ? p + TWIST_SALVAGE_WORTH / Math.max(1, defs[id].cost || 1) : p; };
    cardPower.twisted = true;
  }
}
twistApply();

function twistBelowHalf(hp, max) { return max > 0 && hp < max / 2; }
// Numbers that depend on the fight go through stat(), like every other bonus, so the card face shows them live.
const statBeforeTwist = stat;
stat = function (c) {
  const d = statBeforeTwist(c), b = state && state.battle;
  if (!d || !b || !b.enemy) return d;
  const mark = b.markTurn === b.turn && b.markUid !== c.uid && d.damage ? b.mark || 0 : 0;
  const exec = d.execute && d.damage && twistBelowHalf(b.enemy.hp, b.enemy.maxHp) ? d.execute : 0;
  const stand = d.lastStand && twistBelowHalf(state.hp, state.maxHp) ? d.lastStand : 0;
  const salv = d.salvage && d.damage ? Math.floor((b.discard || []).filter(x => x !== c).length / d.salvage) : 0;
  if (!mark && !exec && !stand && !salv) return d;
  const out = { ...d };
  if (out.damage) out.damage += mark + exec + salv + (stand && out.damage ? stand : 0);
  else if (stand && out.block) out.block += stand;
  return out;
};

const rulesBeforeTwist = rules;
rules = function (c) {
  const base = rulesBeforeTwist(c), d = defs[c.id] && defs[c.id].tiers && defs[c.id].tiers[c.level || 0];
  if (!d) return base;
  const extra = TWIST_KEYS.filter(k => d[k]).map(k => TWIST_TEXT[k](d[k], d));
  return extra.length ? (base + ' ' + extra.join(' ')).trim() : base;
};

const cardEffectBeforeTwist = cardEffect;
cardEffect = function (c) {
  const b = state.battle, d = stat(c), hpBefore = b && b.enemy ? b.enemy.hp : 0;
  const r = cardEffectBeforeTwist.apply(this, arguments);
  if (!b || state.battle !== b) return r;
  if (d.leech && b.enemy) { const dealt = Math.max(0, hpBefore - b.enemy.hp), heal = Math.floor(dealt / 2); if (heal > 0) { state.hp = Math.min(state.maxHp, state.hp + heal); b.logs.push('⚕ Leech: +' + heal + ' health.'); } }
  if (d.recall) {
    for (let k = b.discard.length - 1; k >= 0; k--) { const x = b.discard[k]; if (x !== c && x.uid !== c.uid && !(defs[x.id] && defs[x.id].hidden)) { b.discard.splice(k, 1); b.hand.push(x); b.logs.push('↩ Recall: ' + defs[x.id].name + ' back to your hand.'); break; } }
  }
  if (d.recoil) { state.hp = Math.max(1, state.hp - d.recoil); b.logs.push('⚠ Recoil: −' + d.recoil + ' health.'); }
  if (d.mark) { b.mark = (b.markTurn === b.turn ? b.mark || 0 : 0) + d.mark; b.markTurn = b.turn; b.markUid = c.uid; }
  if (d.thorns) b.thorns = (b.thorns || 0) + d.thorns;
  if (d.delayed) b.delayedHit = (b.delayedHit || 0) + d.delayed;
  if (d.brace) b.braceNext = (b.braceNext || 0) + d.brace;
  if (d.surgeNext) b.surgeNext = (b.surgeNext || 0) + d.surgeNext;
  return r;
};

// A hit that isn't a card (Thorns, Delayed): the enemy's Armor takes its share, as on any hit.
function twistHit(b, n, label) {
  if (!b || !b.enemy || !(n > 0) || !(b.enemy.hp > 0)) return 0;
  const dmg = Math.max(0, n - (b.enemy.armor || 0));
  b.enemy.hp = Math.max(0, b.enemy.hp - dmg); b.logs.push(label + ' ' + dmg + ' damage.');
  return dmg;
}
const endTurnBeforeTwist = endTurn;
endTurn = function () {
  const b = state.battle; if (!b || b.phase !== 'fight') return endTurnBeforeTwist.apply(this, arguments);
  const turn = b.turn, plan = typeof enemyPlan === 'function' ? enemyPlan(b) : null;
  const attacks = !!(plan && plan.damage > 0 && !(b.freeze > 0) && plan.kind !== 'silenced');
  const thorns = b.thorns || 0, delayed = b.delayedHit || 0, brace = b.braceNext || 0, surge = b.surgeNext || 0;
  b.thorns = 0; b.delayedHit = 0; b.braceNext = 0; b.surgeNext = 0; b.mark = 0;
  const r = endTurnBeforeTwist.apply(this, arguments);
  if (state.battle !== b) return r;
  if (thorns && attacks) twistHit(b, thorns, '✳ Thorns:');
  if (b.phase === 'fight' && b.turn > turn) {
    if (delayed) twistHit(b, delayed, '⏲ Delayed:');
    if (brace) { b.block = (b.block || 0) + brace; b.logs.push('⛨ Brace: +' + brace + ' Block.'); }
    if (surge) { b.energy += surge; b.logs.push('⚡ Surge: +' + surge + ' energy.'); }
  }
  if (b.phase === 'fight' && b.enemy && !b.enemy.hp) winBattle();
  if (typeof save === 'function') save();
  if (typeof renderBattle === 'function' && state.battle) renderBattle();
  return r;
};

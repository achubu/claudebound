'use strict';
// =====================================================================
// Round 685: counter cards for the bosses of Solaris, the Sky Isles, Elaris, Vespera and the Chronospire (owner: "a card or
// 2 or 3 in the game that do this for each bosses, but not always the same card"; "with counter cards we want win to be
// above 50%"). The Thorn Warden's are in duel-boss.js (Round 683); world 1's mini-bosses get theirs with their duels.
//
// A counter card is an ordinary card anywhere; against the boss it names (counterTo) it also does its ⚑ effects (cx):
//   ward    breaks that boss's twist for the rest of the fight (no Eclipse, Undertow, Mirror, Rewind, charged blow...)
//   double  the hit deals double damage to it
//   strip   strips its Block and Armor for the rest of the fight
//   stun    it skips its next move
//   halve   its next move deals half damage
//   sap N   it deals N% less for the rest of the fight
//   draw / energy   extra cards or energy when played against it
//   snatch  in a card duel (duel-boss.js), it discards the strongest card in its hand
// The ⚑ effects work on the card's first play each fight (b.counterDone); played again it is the plain card. Round 685 lab
// (BOSS_TWISTS=1 COUNTERS=1, the bot plays a counter as soon as it can): every boss above 50% typical with one counter.
// Each counter is loot in its boss's own world (COUNTER_WORLD → VARIETY_POOLS).
// =====================================================================
const COUNTER_DEFS = [
  // Neon Aftermath's mini-bosses (Round 686: they fight as card duels; snatch takes a card from the duel hand)
  ['silverMirror', 'Silver Mirror', 1, 'Defense', '◐', { block: [8, 9, 11, 13] }, 'moonKnight', { snatch: 1, sap: 20 }, 'city'],
  ['nightbreaker', 'Nightbreaker', 1, 'Attack', '☄', { damage: [6, 7, 9, 11] }, 'moonKnight', { sap: 25, double: 1 }, 'city'],
  ['crownbreaker', 'Crownbreaker', 1, 'Attack', '⛏', { damage: [6, 7, 9, 11] }, 'crownSentinel', { stun: 1, double: 1 }, 'city'],
  ['insulatedCloak', 'Insulated Cloak', 1, 'Defense', '⛨', { block: [8, 9, 11, 13] }, 'crownSentinel', { sap: 25, snatch: 1 }, 'city'],
  // Solaris
  ['noonshadeVeil', 'Noonshade Veil', 1, 'Defense', '☂', { block: [9, 10, 12, 14] }, 'bloomTyrant', { ward: 1, sap: 25 }, 'elaris'],
  ['sunpiercer', 'Sunpiercer', 1, 'Attack', '☀', { damage: [7, 8, 10, 12] }, 'bloomTyrant', { double: 1, strip: 1, stun: 1 }, 'elaris'],
  ['anchorChain', 'Anchor Chain', 0, 'Skill', '⚓', { draw: [1, 1, 1, 2] }, 'tidewardenElaris', { ward: 1, draw: 2 }, 'elaris'],
  ['bellSilencer', 'Bell Silencer', 1, 'Attack', '🔕', { damage: [6, 7, 9, 11] }, 'galeSovereign', { ward: 1, stun: 1 }, 'elaris'],
  // Sky Isles
  ['smokedGlass', 'Smoked Glass', 1, 'Skill', '◐', { draw: [1, 1, 2, 2] }, 'zenithRoc', { ward: 1, sap: 25 }, 'sky'],
  ['rocSnare', 'Roc-Snare Bolt', 1, 'Attack', '➶', { damage: [7, 8, 10, 12] }, 'zenithRoc', { stun: 1, double: 1 }, 'sky'],
  ['groundingRod', 'Grounding Rod', 0, 'Skill', '⏚', { energy: [1, 1, 1, 2] }, 'stormbellWarden', { ward: 1 }, 'sky'],
  ['pluckingHook', 'Plucking Hook', 1, 'Attack', '⚲', { damage: [6, 7, 9, 11] }, 'featherMatriarch', { strip: 1, double: 1 }, 'sky'],
  // Elaris
  ['rootCutter', 'Root Cutter', 1, 'Attack', '🪓', { damage: [7, 8, 10, 12] }, 'elarisTyrant', { ward: 1, sap: 25 }, 'wilds'],
  ['seedOfDefiance', 'Seed of Defiance', 1, 'Defense', '🌰', { block: [8, 9, 11, 13] }, 'elarisTyrant', { sap: 25, draw: 1 }, 'wilds'],
  ['mooringSpike', 'Mooring Spike', 1, 'Defense', '⚓', { block: [7, 8, 10, 12] }, 'tideboundWarden', { ward: 1, halve: 1 }, 'wilds'],
  ['calmEye', 'Calm Eye', 0, 'Skill', '◎', { draw: [1, 1, 1, 2] }, 'galeSovereignElaris', { ward: 1, sap: 25 }, 'wilds'],
  // Vespera
  ['groundWire', 'Ground Wire', 1, 'Defense', '⚡', { block: [9, 10, 12, 14] }, 'stormTyrant', { sap: 25, halve: 1 }, 'vespera'],
  ['eyeOfTheStorm', 'Eye of the Storm', 1, 'Attack', '🌀', { damage: [8, 9, 11, 13] }, 'stormTyrant', { ward: 1, sap: 25 }, 'vespera'],
  ['arcBreaker', 'Arc Breaker', 1, 'Attack', '⌁', { damage: [7, 8, 10, 12] }, 'arcSentinel', { strip: 1, sap: 25 }, 'vespera'],
  ['dampeningField', 'Dampening Field', 1, 'Defense', '≋', { block: [6, 7, 9, 11] }, 'resonantPhantom', { ward: 1, sap: 25 }, 'vespera'],
  // Chronospire
  ['spannerInTheWorks', 'Spanner in the Works', 1, 'Attack', '🔧', { damage: [8, 9, 11, 13] }, 'mainspringColossus', { ward: 1, sap: 25 }, 'chronospire'],
  ['fixedMoment', 'Fixed Moment', 1, 'Defense', '⌛', { block: [10, 11, 13, 15] }, 'clockwarden', { ward: 1, sap: 40, draw: 1 }, 'chronospire'],
  ['causalLock', 'Causal Lock', 1, 'Attack', '⛓', { damage: [7, 8, 10, 12] }, 'paradoxTwin', { ward: 1 }, 'chronospire'],
  ['borrowedHour', 'Borrowed Hour', 1, 'Skill', '⏳', { energy: [1, 1, 2, 2] }, 'hollowHour', { ward: 1, draw: 1 }, 'chronospire'],
  ['hourglassShard', 'Hourglass Shard', 2, 'Attack', '⧗', { damage: [12, 14, 17, 20] }, 'hollowHour', { double: 1, sap: 25 }, 'chronospire'],
  ['steadfastSecond', 'Steadfast Second', 1, 'Defense', '⏱', { block: [10, 11, 13, 15] }, 'chronarch', { ward: 1, halve: 1 }, 'chronospire']
];
const COUNTER_WORLD = {};
for (const [id, name, cost, kind, icon, stats, boss, cx, world] of COUNTER_DEFS) {
  if (defs[id]) { console.error('counter-cards: card id already taken: ' + id); continue; } // never overwrite another card
  const tiers = [0, 1, 2, 3].map(i => Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, v[i]])));
  tieredCard(id, name, cost, kind, icon, tiers, { counterTo: boss, cx });
  COUNTER_WORLD[id] = world;
}
if (typeof VARIETY_POOLS !== 'undefined') for (const [id, w] of Object.entries(COUNTER_WORLD)) if (VARIETY_POOLS[w] && !VARIETY_POOLS[w].includes(id)) VARIETY_POOLS[w].push(id);
if (typeof COUNTER_CARDS === 'object') for (const [id, w] of Object.entries(COUNTER_WORLD)) (COUNTER_CARDS[w] = COUNTER_CARDS[w] || []).push(id);

function counterText(d) {
  const n = enemies[d.counterTo] ? enemies[d.counterTo].name : d.counterTo, cx = d.cx || {}, t = [];
  const tw = typeof BOSS_TWISTS === 'object' && BOSS_TWISTS[d.counterTo];
  // Round 699: every boss fights as a card duel, which has no twist: there ward breaks its finisher instead
  const duelFin = typeof DUEL_BOSSES === 'object' && DUEL_BOSSES[d.counterTo] && !globalThis.NO_DUEL && DUEL_BOSSES[d.counterTo].finisher;
  // Round 832 (owner: "this card is strange, doesn't make sense for a player to use"): one plain sentence that says when
  // the bonus works (against that boss, the card's first play each fight) and what it does, double damage first
  if (cx.double) t.push('deals double damage');
  if (cx.ward) t.push('breaks its ' + (duelFin && defs[duelFin.id] ? 'finisher (' + defs[duelFin.id].name + ')' : tw ? tw.name : 'twist'));
  if (cx.strip) t.push('strips its Block and Armor');
  if (cx.stun) t.push('makes it skip its next move');
  if (cx.halve) t.push('halves its next attack');
  if (cx.sap) t.push('weakens its attacks by ' + cx.sap + '% for the fight');
  if (cx.snatch) t.push('makes it discard its best card');
  if (cx.draw) t.push('draws ' + cx.draw + ' more');
  if (cx.energy) t.push('gives +' + cx.energy + ' energy');
  const list = t.length > 1 ? t.slice(0, -1).join(', ') + ' and ' + t[t.length - 1] : t[0];
  return '⚑ Against the ' + n.replace(/^The /, '') + ', the first time each fight: also ' + list + '.';
}
const rulesBeforeCounters = rules;
rules = function (c) { const out = rulesBeforeCounters.apply(this, arguments), d = stat(c); return d && d.cx && d.counterTo ? out + ' ' + counterText(d) : out; };

const cardEffectBeforeCounters = cardEffect;
cardEffect = function (c) {
  const b = state && state.battle, d = stat(c), args = [...arguments];
  if (b && d && d.cx && d.counterTo === b.id && b.enemy && !(b.counterDone || []).includes(c.id)) {
    const cx = d.cx, n = b.enemy.name;
    (b.counterDone = b.counterDone || []).push(c.id); // the ⚑ effects work on the card's first play each fight
    if (cx.ward && !b.twistWarded) { b.twistWarded = true; const D = b.duel && typeof DUEL_FIN_UID === 'string' ? b.duel : null;
      if (D) { D.hand = D.hand.filter(x => x.uid !== DUEL_FIN_UID); D.fin = D.fin || { ready: Infinity }; D.fin.done = true; b.logs.push('⚑ ' + d.name + ': ' + n + '\'s finisher is broken for this fight.'); }
      else b.logs.push('⚑ ' + d.name + ': ' + n + '\'s twist is broken for this fight.'); }
    if (cx.strip) { b.enemy.guard = 0; b.enemy.armor = 0; b.logs.push('⚑ ' + d.name + ': ' + n + ' loses its Block, and its Armor for this fight.'); }
    if (cx.double && d.damage) { args[2] = true; b.logs.push('⚑ ' + d.name + ' hits ' + n + ' twice as hard.'); }
    if (cx.stun) { b.freeze = Math.max(b.freeze || 0, 1); b.logs.push('⚑ ' + d.name + ': ' + n + ' will skip its next move.'); }
    if (cx.sap && !(b.counterSap >= cx.sap)) { b.counterSap = cx.sap; b.logs.push('⚑ ' + d.name + ': ' + n + ' deals ' + cx.sap + '% less for the rest of the fight.'); }
    if (cx.snatch && b.duel && b.duel.hand.length && typeof duelPlanFor === 'function') {
      const hit = x => { const p = duelPlanFor(b, x); return (p.damage || 0) * (p.hits || 1) + (p.rider ? 5 : 0); }, top = b.duel.hand.reduce((m, x) => hit(x) > hit(m) ? x : m);
      b.duel.hand = b.duel.hand.filter(x => x !== top); b.duel.discard.push(top); b.logs.push('⚑ ' + d.name + ': ' + n + ' discards ' + defs[top.id].name + '.');
    }
    if (cx.halve) { b.counterHalf = b.turn; b.logs.push('⚑ ' + d.name + ': ' + n + '\'s next move deals half damage.'); }
    const out = cardEffectBeforeCounters.apply(this, args);
    if (cx.draw && state.battle === b) drawCards(cx.draw);
    if (cx.energy && state.battle === b) b.energy += cx.energy;
    return out;
  }
  return cardEffectBeforeCounters.apply(this, args);
};
if (typeof bossTwist === 'function') { const bossTwistBeforeCounters = bossTwist; bossTwist = function (b = state && state.battle) { return b && b.twistWarded ? null : bossTwistBeforeCounters.apply(this, arguments); }; }
const enemyPlanBeforeCounters = enemyPlan;
enemyPlan = function (b = state.battle, turn = b?.turn) {
  const p = enemyPlanBeforeCounters.apply(this, arguments);
  if (!b || !p || !(p.damage > 0)) return p;
  let m = 1;
  if (b.counterSap) m *= 1 - b.counterSap / 100;
  if (b.counterHalf === turn) m *= 0.5;
  return m === 1 ? p : { ...p, damage: Math.max(1, Math.round(p.damage * m)) };
};
if (typeof intent === 'function') intent = function () { const p = enemyPlan(); return (p.damage || 0) * (p.hits || 1); };

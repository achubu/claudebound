'use strict';
// =====================================================================
// Round 685: counter cards (owner: "a card or 2 or 3 in the game that do this for each bosses, but not always the same card";
// "with counter cards we want win to be above 50%").
// Round 852 (owner: "the card should counter the bosses deck but still be functional against other bosses ... the cards in
// game should never be designed only to work fully against a specific enemy"; "make each boss deck unique in its
// approach"): a counter no longer names a boss. It answers a KIND of card (COUNTER_VS), and once played it works for the
// rest of the fight against any enemy, boss or not: it is strongest against a deck that leans on that kind. Every boss deck
// leans on its own pair of kinds (DUEL_APPROACH in duel-boss.js), and each world's counters answer its bosses' kinds.
//   heavy     his heavy hits (finishers too) deal half, with no Crushing Blow or Barrage
//   strike    his other attacks deal 25% less
//   guard     he loses his Block and Armor now, and his cards give no Block
//   heal      he can't heal
//   draw      his cards draw nothing extra and he holds one card fewer (a duel boss: two instead of three)
//   afflict   his cards inflict no afflictions on you, and those that would have deal 25% less
//   finisher  his finisher is broken (outside a duel, a boss's twist)
// A counter is an ordinary card anywhere; its ⚑ part starts the first time it is played in a fight (b.counterVs).
// Each counter is loot in its world (COUNTER_WORLD → VARIETY_POOLS).
// =====================================================================
const COUNTER_VS = {
  heavy: { name: 'heavy hits', text: 'the enemy\'s heavy hits (finishers too) deal half', m: 0.5 },
  strike: { name: 'quick attacks', text: 'the enemy\'s other attacks deal 25% less', m: 0.75 },
  guard: { name: 'Block', text: 'the enemy loses its Block and Armor, and its cards give no Block', m: 0 },
  heal: { name: 'healing', text: 'the enemy can\'t heal', m: 0 },
  draw: { name: 'card draw', text: 'the enemy draws nothing extra and holds one card fewer' },
  afflict: { name: 'afflictions', text: 'the enemy\'s cards inflict no afflictions on you, and those that would have deal 25% less', m: 0.75 },
  finisher: { name: 'finishers', text: 'the enemy\'s finisher is broken' }
};
// Riders that are afflictions on the player (the rest buff the enemy or its hit: barrier, empower, crush, barrage).
const COUNTER_AFFLICT = new Set(['bleed', 'frail', 'shackle', 'fog', 'static', 'entomb', 'rewind', 'scorch', 'venom', 'siphon', 'rend', 'dampen', 'sunstroke', 'headwind', 'firewall', 'blight']);
// The kinds a duel card (its spec in DUEL_BOSSES) belongs to; tests and the sim bot read it.
function counterKindsOf(spec) {
  const out = []; if (!spec) return out;
  if (spec.kind === 'heavy') out.push('heavy');
  if (spec.kind === 'attack' || spec.kind === 'elemental') out.push('strike');
  if (spec.guard) out.push('guard');
  if (spec.heal) out.push('heal');
  if (spec.draw) out.push('draw');
  if ((spec.rider && COUNTER_AFFLICT.has(spec.rider)) || spec.blight) out.push('afflict');
  return out;
}
const COUNTER_DEFS = [
  // Neon Aftermath's mini-bosses (Round 686: they fight as card duels; snatch takes a card from the duel hand)
  ['silverMirror', 'Silver Mirror', 1, 'Defense', '◐', { block: [8, 9, 11, 13] }, 'strike', 'city'],
  ['nightbreaker', 'Nightbreaker', 1, 'Attack', '☄', { damage: [6, 7, 9, 11] }, 'draw', 'city'],
  ['crownbreaker', 'Crownbreaker', 1, 'Attack', '⛏', { damage: [6, 7, 9, 11] }, 'guard', 'city'],
  ['insulatedCloak', 'Insulated Cloak', 1, 'Defense', '⛨', { block: [8, 9, 11, 13] }, 'heavy', 'city'],
  // Solaris
  ['noonshadeVeil', 'Noonshade Veil', 1, 'Defense', '☂', { block: [9, 10, 12, 14] }, 'heavy', 'elaris'],
  ['sunpiercer', 'Sunpiercer', 1, 'Attack', '☀', { damage: [7, 8, 10, 12] }, 'draw', 'elaris'],
  ['anchorChain', 'Anchor Chain', 0, 'Skill', '⚓', { draw: [1, 1, 1, 2] }, 'heal', 'elaris'],
  ['bellSilencer', 'Bell Silencer', 1, 'Attack', '🔕', { damage: [6, 7, 9, 11] }, 'strike', 'elaris'],
  // Sky Isles
  ['smokedGlass', 'Smoked Glass', 1, 'Skill', '◐', { draw: [1, 1, 2, 2] }, 'strike', 'sky'],
  ['rocSnare', 'Roc-Snare Bolt', 1, 'Attack', '➶', { damage: [7, 8, 10, 12] }, 'heavy', 'sky'],
  ['groundingRod', 'Grounding Rod', 0, 'Skill', '⏚', { energy: [1, 1, 1, 2] }, 'afflict', 'sky'],
  ['pluckingHook', 'Plucking Hook', 1, 'Attack', '⚲', { damage: [6, 7, 9, 11] }, 'heal', 'sky'],
  // Elaris
  ['rootCutter', 'Root Cutter', 1, 'Attack', '🪓', { damage: [7, 8, 10, 12] }, 'heal', 'wilds'],
  ['seedOfDefiance', 'Seed of Defiance', 1, 'Defense', '🌰', { block: [8, 9, 11, 13] }, 'heavy', 'wilds'],
  ['mooringSpike', 'Mooring Spike', 1, 'Defense', '⚓', { block: [7, 8, 10, 12] }, 'guard', 'wilds'],
  ['calmEye', 'Calm Eye', 0, 'Skill', '◎', { draw: [1, 1, 1, 2] }, 'draw', 'wilds'],
  // Vespera
  ['groundWire', 'Ground Wire', 1, 'Defense', '⚡', { block: [9, 10, 12, 14] }, 'afflict', 'vespera'],
  ['eyeOfTheStorm', 'Eye of the Storm', 1, 'Attack', '🌀', { damage: [8, 9, 11, 13] }, 'strike', 'vespera'],
  ['arcBreaker', 'Arc Breaker', 1, 'Attack', '⌁', { damage: [7, 8, 10, 12] }, 'guard', 'vespera'],
  ['dampeningField', 'Dampening Field', 1, 'Defense', '≋', { block: [6, 7, 9, 11] }, 'draw', 'vespera'],
  // Chronospire
  ['spannerInTheWorks', 'Spanner in the Works', 1, 'Attack', '🔧', { damage: [8, 9, 11, 13] }, 'heavy', 'chronospire'],
  ['fixedMoment', 'Fixed Moment', 1, 'Defense', '⌛', { block: [10, 11, 13, 15] }, 'guard', 'chronospire'],
  ['causalLock', 'Causal Lock', 1, 'Attack', '⛓', { damage: [7, 8, 10, 12] }, 'draw', 'chronospire'],
  ['borrowedHour', 'Borrowed Hour', 1, 'Skill', '⏳', { energy: [1, 1, 2, 2] }, 'afflict', 'chronospire'],
  ['hourglassShard', 'Hourglass Shard', 2, 'Attack', '⧗', { damage: [12, 14, 17, 20] }, 'finisher', 'chronospire'],
  ['steadfastSecond', 'Steadfast Second', 1, 'Defense', '⏱', { block: [10, 11, 13, 15] }, 'heal', 'chronospire'],
];
const COUNTER_WORLD = {};
for (const [id, name, cost, kind, icon, stats, vs, world] of COUNTER_DEFS) {
  if (defs[id]) { console.error('counter-cards: card id already taken: ' + id); continue; } // never overwrite another card
  const tiers = [0, 1, 2, 3].map(i => Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, v[i]])));
  tieredCard(id, name, cost, kind, icon, tiers, { counterVs: vs });
  COUNTER_WORLD[id] = world;
}
// Round 852: the Thorn Warden's two counters (duel-boss.js) answer kinds too
if (defs.pruningShears) defs.pruningShears.counterVs = 'heal';
if (defs.thornproofBark) defs.thornproofBark.counterVs = 'afflict';
if (typeof VARIETY_POOLS !== 'undefined') for (const [id, w] of Object.entries(COUNTER_WORLD)) if (VARIETY_POOLS[w] && !VARIETY_POOLS[w].includes(id)) VARIETY_POOLS[w].push(id);
if (typeof COUNTER_CARDS === 'object') for (const [id, w] of Object.entries(COUNTER_WORLD)) (COUNTER_CARDS[w] = COUNTER_CARDS[w] || []).push(id);

function counterText(d) { const v = COUNTER_VS[d.counterVs]; return v ? '⚑ Counters ' + v.name + ': once played, ' + v.text + ' for the rest of the fight.' : ''; }
const rulesBeforeCounters = rules;
rules = function (c) { const out = rulesBeforeCounters.apply(this, arguments), d = stat(c); return d && d.counterVs ? out + ' ' + counterText(d) : out; };
function counterOn(b, kind) { return !!(b && b.counterVs && b.counterVs[kind]); }

const cardEffectBeforeCounters = cardEffect;
cardEffect = function (c) {
  const b = state && state.battle, d = stat(c), vs = d && d.counterVs;
  if (b && vs && b.enemy && !counterOn(b, vs)) {
    (b.counterVs = b.counterVs || {})[vs] = true;
    const n = b.enemy.name;
    if (vs === 'guard') { b.enemy.guard = 0; b.enemy.armor = 0; }
    if (vs === 'finisher') { b.twistWarded = true; const D = typeof duelOf === 'function' && duelOf(b);
      if (D) { D.hand = D.hand.filter(x => x.uid !== DUEL_FIN_UID); D.fin = D.fin || { ready: Infinity }; D.fin.done = true; } }
    b.logs.push('⚑ ' + d.name + ': ' + COUNTER_VS[vs].text.replace(/^the enemy/, n) + ' for the rest of the fight.');
  }
  return cardEffectBeforeCounters.apply(this, arguments);
};
if (typeof bossTwist === 'function') { const bossTwistBeforeCounters = bossTwist; bossTwist = function (b = state && state.battle) { return b && b.twistWarded ? null : bossTwistBeforeCounters.apply(this, arguments); }; }
// A duel boss's cards, as the counters in play leave them (every duel rule reads a card through duelSpec).
if (typeof duelSpec === 'function') {
  const duelSpecBeforeCounters = duelSpec;
  duelSpec = function (b, id) {
    const spec = duelSpecBeforeCounters.apply(this, arguments); if (!spec || !b || !b.counterVs) return spec;
    const o = { ...spec }, on = k => counterOn(b, k);
    if (on('heavy') && o.kind === 'heavy') { if (o.mult) o.mult *= COUNTER_VS.heavy.m; if (o.rider === 'crush' || o.rider === 'barrage') delete o.rider; }
    if (on('strike') && (o.kind === 'attack' || o.kind === 'elemental') && o.mult) o.mult *= COUNTER_VS.strike.m;
    // Block, healing and draw are cut only when a card resolves: he chooses by his cards as printed (he can't see your
    // counter), so a countered card is a wasted turn rather than one he simply stops playing.
    if (!b.duelChoosing) {
      if (on('guard') && o.guard) { delete o.guard; if (o.rider === 'barrier') delete o.rider; }
      if (on('heal') && o.heal) delete o.heal;
      if (on('draw')) delete o.draw;
    }
    if (on('afflict') && ((o.rider && COUNTER_AFFLICT.has(o.rider)) || o.blight)) { delete o.rider; delete o.blight; if (o.mult) o.mult *= COUNTER_VS.afflict.m; }
    return o;
  };
}
// Any other enemy: its move by kind.
const enemyPlanBeforeCounters = enemyPlan;
enemyPlan = function (b = state.battle, turn = b?.turn) {
  const p = enemyPlanBeforeCounters.apply(this, arguments);
  if (!b || !p || !b.counterVs || (typeof duelOf === 'function' && duelOf(b))) return p;
  const out = { ...p };
  if (out.damage > 0) { const m = (counterOn(b, 'heavy') && p.kind === 'heavy' ? COUNTER_VS.heavy.m : 1) * (counterOn(b, 'strike') && (p.kind === 'attack' || p.kind === 'elemental') ? COUNTER_VS.strike.m : 1);
    if (m !== 1) out.damage = Math.max(1, Math.round(out.damage * m)); }
  if (counterOn(b, 'afflict') && out.rider && COUNTER_AFFLICT.has(out.rider)) { out.rider = null; if (out.damage > 0) out.damage = Math.max(1, Math.round(out.damage * COUNTER_VS.afflict.m)); }
  return out;
};
if (typeof intent === 'function') intent = function () { const p = enemyPlan(); return (p.damage || 0) * (p.hits || 1); };
// Does a counter of this kind answer anything this enemy does? (the sim bot plays one at once when it does)
function counterUseful(b, kind) {
  if (!b || counterOn(b, kind)) return false;
  const B = typeof DUEL_BOSSES === 'object' && typeof duelOf === 'function' && duelOf(b) && DUEL_BOSSES[b.id];
  if (!B) return kind === 'heavy' || kind === 'strike' || kind === 'afflict' || kind === 'guard' || (kind === 'finisher' && !!(enemies[b.id] && enemies[b.id].boss));
  if (kind === 'finisher') return !!B.finisher;
  return B.deck.some(e => counterKindsOf(e).includes(kind)) || (kind === 'heavy' && B.finisher && B.finisher.kind === 'heavy');
}
// The draw counter: a duel boss holds one card fewer (his hand is drawn in duelDraw; the extra cards go back on his pile).
if (typeof duelDraw === 'function') {
  const duelDrawBeforeCounters = duelDraw;
  duelDraw = function (b, n) {
    const out = duelDrawBeforeCounters.apply(this, arguments), d = b && b.duel;
    if (d && counterOn(b, 'draw')) while (d.hand.length > DUEL_HAND - 1) { const i = d.hand.findIndex(c => c.uid !== DUEL_FIN_UID); if (i < 0) break; d.draw.push(d.hand.splice(i, 1)[0]); }
    return out;
  };
}
if (typeof duelChoose === 'function') {
  const duelChooseBeforeCounters = duelChoose;
  duelChoose = function (b) { const was = b.duelChoosing; b.duelChoosing = true; try { return duelChooseBeforeCounters.apply(this, arguments); } finally { b.duelChoosing = was; } };
}
// The Block counter: whatever its move, the enemy ends its turn with no Block (duel or not).
const endTurnBeforeCounters = endTurn;
endTurn = function () {
  const b = state && state.battle, out = endTurnBeforeCounters.apply(this, arguments);
  if (b && state.battle === b && counterOn(b, 'guard') && b.enemy && b.enemy.guard > 0) b.enemy.guard = 0;
  return out;
};

// Round 857 (owner): "the boss counter cards should be available via quests". A quest pays its card when it is done, so each
// counter comes from the quest finished just before it is needed, in the order the bosses are met (the world's route, or the
// quests' own order): the hunt (taken at the hub) pays the counter for the first mini-boss's main kind, the first mini-boss's
// quest the second's, the second's the final boss's; the elite, species and boss quests pay counters for the bosses' second kinds.
// A counter none of those calls for goes to a quest still free. Counters are no longer chest or vault loot.
const QUEST_COUNTER_SLOTS = [['hunt', 0, 1], ['mini', 1, 1], ['mini2', 2, 1], ['elite', 0, 2], ['species', 1, 2], ['boss', 2, 2]];
function questBossOrder(world = activeRegion) {
  if (world !== activeRegion) return [];
  const R = typeof ROUTES !== 'undefined' && ROUTES[world];
  if (R) { const ids = R.targets.map(k => rooms[k] && rooms[k].enemy && rooms[k].enemy[0]).filter(Boolean); if (ids.length) return ids; }
  const B = typeof questBosses === 'function' ? questBosses() : { mini: [], boss: [] }, last = typeof WORLD_BOSS_ROOMS !== 'undefined' && WORLD_BOSS_ROOMS[world] && WORLD_BOSS_ROOMS[world][1];
  return B.mini.slice(0, 2).concat(last && B.boss.includes(last) ? [last] : B.boss.slice(-1));
}
function isCounterCard(id) { return !!(defs[id] && defs[id].counterVs); }
function questCounterPlan(world = activeRegion) {
  const seq = questBossOrder(world), have = (COUNTER_CARDS[world] || []).filter(isCounterCard), used = new Set(), out = {};
  for (const [kind, i, n] of QUEST_COUNTER_SLOTS) {
    const ap = typeof DUEL_APPROACH !== 'undefined' && DUEL_APPROACH[seq[i]]; if (!ap) continue;
    const pick = have.find(id => !used.has(id) && defs[id].counterVs === ap[n]) || (n === 1 ? have.find(id => !used.has(id) && defs[id].counterVs === ap[2]) : null);
    if (pick) { used.add(pick); out[kind] = { card: pick, boss: seq[i] }; }
  }
  // a counter no boss above calls for (the Chronospire's other bosses) goes to a quest still free, so every counter has a giver
  for (const [kind] of QUEST_COUNTER_SLOTS) if (!out[kind]) { const left = have.find(id => !used.has(id)); if (!left) break; used.add(left); out[kind] = { card: left, boss: null }; }
  return out;
}
if (typeof worldLootPool === 'function') {
  const worldLootPoolBeforeCounters = worldLootPool;
  worldLootPool = function (world) { const p = worldLootPoolBeforeCounters.apply(this, arguments), q = p.filter(id => !isCounterCard(id)); return q.length ? q : p; };
  const worldLootCardBeforeCounters = worldLootCard;
  worldLootCard = function (world, slot) {
    const kind = typeof QUEST_ORDER !== 'undefined' && slot >= 0 && slot < QUEST_ORDER.length ? QUEST_ORDER[slot] : null;
    const c = kind && state && questCounterPlan(world)[kind];
    return c ? c.card : worldLootCardBeforeCounters.apply(this, arguments);
  };
}
if (typeof questReward === 'function') {
  const questRewardBeforeCounters = questReward;
  questReward = function (q) { const t = questRewardBeforeCounters.apply(this, arguments), d = q && q.card && defs[q.card], v = d && COUNTER_VS[d.counterVs]; return v && !q.rewardText ? t + ' (⚑ counters ' + v.name + ')' : t; };
}

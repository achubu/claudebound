'use strict';
// =====================================================================
// Neural Talent Matrix — expanded trees (Round 40).
//
// Each tree roughly doubles in depth (5 -> 9 rows) and width (2-3 -> 4-6
// columns), with several distinct build paths per tree. Existing talent
// ids, ranks and prerequisites are unchanged, so saved builds stay valid;
// only their row (tier) moves to fit the deeper grid.
//
// Row thresholds (points spent in that tree): 0 1 3 5 7 10 13 16 20.
// With 29 points in total, no build can take everything.
//
// Effects hook into the battle engine through `talentMatrix` (used by
// cardEffect() in expansion.js) and by wrapping playCard / endTurn /
// enemyPlan / startBattle / loseBattle / stat below.
// =====================================================================

TALENT_TIERS.splice(0, TALENT_TIERS.length, 0, 1, 3, 5, 7, 10, 13, 16, 20);
{
  const remap = { 0: 0, 1: 1, 2: 3, 3: 5, 4: 7 };
  for (const branch of Object.values(TALENT_BRANCHES)) for (const node of branch.nodes) node.tier = remap[node.tier] ?? node.tier;
}

TALENT_BRANCHES.surge.nodes.push(
  // Critical path (from Precision Strike)
  { id: 'lethal', name: 'Lethal Focus', icon: '✶', max: 2, tier: 3, req: ['critical', 2], desc: 'Per rank: +4% critical chance, and critical strikes deal +35% more (×2 becomes ×2.35, then ×2.7).' },
  { id: 'adrenaline', name: 'Adrenaline Loop', icon: '⟳', max: 1, tier: 5, req: ['lethal', 1], desc: 'Once per turn, a critical strike refunds 1 energy.' },
  { id: 'executioner', name: 'Executioner Protocol', icon: '☠', max: 1, tier: 8, req: ['adrenaline', 1], desc: 'Your attacks deal +50% damage to enemies below 30% health.' },
  // Elemental path
  { id: 'attunement', name: 'Elemental Attunement', icon: '♨', max: 3, tier: 1, desc: 'Elemental attack cards (fire, earth, air, water, ice, lightning) deal +3 damage per rank.' },
  { id: 'kindle', name: 'Kindling Matrix', icon: '🔥', max: 2, tier: 3, req: ['attunement', 2], desc: 'Burn and Poison you apply are +2 stronger per rank.' },
  { id: 'weakpoint', name: 'Exploit Weakness', icon: '◎', max: 2, tier: 5, req: ['kindle', 1], desc: 'Hitting an elemental weakness deals +20% more per rank: +50% becomes +70%, then +90%.' },
  { id: 'stormcaller', name: 'Stormcaller', icon: 'ϟ', max: 1, tier: 8, req: ['weakpoint', 2], desc: 'The first elemental card you play each turn costs 1 less energy.' },
  // Momentum path (from Edge Calibration)
  { id: 'momentum', name: 'Momentum', icon: '»', max: 2, tier: 3, req: ['edge', 1], desc: 'Every attack after your first in a turn deals +3 damage per rank.' },
  { id: 'flurry', name: 'Flurry', icon: '≫', max: 1, tier: 7, req: ['momentum', 2], desc: 'The first 1-energy attack you play each turn costs 0.' },
  // Armor-break path
  { id: 'sunder', name: 'Sunder', icon: '⚒', max: 2, tier: 1, desc: 'Your attacks ignore 2 enemy Armor per rank.' },
  { id: 'shatterpoint', name: 'Shatterpoint', icon: '✸', max: 1, tier: 7, req: ['sunder', 2], desc: 'Pierce cards deal +6 damage.' }
);

TALENT_BRANCHES.disruption.nodes.push(
  // Suppression path (from Deep Interference)
  { id: 'suppression', name: 'Suppression Field', icon: '▼', max: 3, tier: 3, req: ['jammer', 2], desc: 'Enemy heavy attacks and charged strikes deal 10% less damage per rank.' },
  // Round 259 (owner request): the deep Disruption talents serve a large deck, deck cycling and elemental attacks.
  // They keep their old ids (silence, dominion, battery, reflux, nullField) so saved talent points stay where they are.
  { id: 'silence', name: 'Arsenal', icon: '▤', max: 1, tier: 7, req: ['deckMatrix', 3], desc: 'Your attacks deal +1 damage for every 5 cards in your deck.' },
  { id: 'reserve', name: 'Jammer Reserve', icon: '⌁', max: 2, tier: 3, req: ['jammer', 3], desc: '+1 Weaken charge per encounter for every rank (up to 3 charges). One Weaken at a time: a new charge is ready once the last one wears off.' },
  { id: 'dominion', name: 'Grand Library', icon: '📚', max: 1, tier: 8, req: ['silence', 1], desc: 'The first time each card is played in an encounter, its damage and Block are +25%.' },
  // Draw-engine path (from Predictive Draw)
  { id: 'foresight', name: 'Foresight', icon: '◈', max: 1, tier: 5, req: ['quickdraw', 1], desc: 'Draw 1 extra card at the start of each turn after the first.' },
  { id: 'cycle', name: 'Recycler', icon: '♻', max: 3, tier: 7, req: ['foresight', 1], desc: 'Playing a 0-energy card draws 1 card, once per turn per rank.' },
  // Energy path (from Flux Capacitor)
  { id: 'battery', name: 'Flow State', icon: '≈', max: 1, tier: 7, req: ['foresight', 1], desc: 'Every card you draw during your turn adds +3 damage to your next attack (up to +15).' },
  // Counter path
  { id: 'counterWeave', name: 'Counter Weave', icon: '◇', max: 3, tier: 1, desc: 'A successful Prismatic Counter deals back 10% / 20% / 40% of the strike it cancels (at least 2 / 4 / 8).' },
  { id: 'resonance', name: 'Resonant Rebound', icon: '↺', max: 1, tier: 3, req: ['counterWeave', 2], desc: 'A successful counter gives you +1 energy next turn.' },
  { id: 'reflux', name: 'Prism Shift', icon: '◇', max: 2, tier: 5, req: ['resonance', 1], desc: 'Playing an elemental attack of a different element than your last one draws 1 card and gives +1 energy (once per turn per rank).' },
  { id: 'nullField', name: 'Prismatic Cascade', icon: '✦', max: 1, tier: 8, req: ['reflux', 1], desc: 'Your elemental attacks deal +20% damage for each different element you have attacked with this encounter (up to +80%).' }
);

TALENT_BRANCHES.resolve.nodes.push(
  // Block path
  { id: 'bulwark', name: 'Bulwark Doctrine', icon: '▣', max: 3, tier: 1, desc: 'Defense cards grant +2 / +4 / +6 more Block (ranks 1-3).' },
  { id: 'thorns', name: 'Retaliation Coil', icon: '✺', max: 3, tier: 3, req: ['bulwark', 2], desc: 'When your Block absorbs an enemy hit, deal 1 / 2 / 4 damage back (ranks 1-3).' },
  { id: 'fortress', name: 'Fortress Protocol', icon: '⛫', max: 1, tier: 5, req: ['thorns', 1], desc: 'Keep half of your unused Block (up to 10) into the next turn.' },
  { id: 'unbreakable', name: 'Unbreakable', icon: '⬢', max: 1, tier: 8, req: ['fortress', 1], desc: 'Begin every encounter with 10 Block.' },
  // Sustain path (from Vital Mesh)
  { id: 'leech', name: 'Siphon Edge', icon: '❦', max: 2, tier: 3, req: ['vitality', 1], desc: 'Your first attack each turn heals 2 / 4 HP (ranks 1-2).' },
  { id: 'secondWind', name: 'Second Wind', icon: '❂', max: 1, tier: 5, req: ['leech', 2], desc: 'The first time you fall below half health in an encounter, heal 15% of your maximum health.' },
  { id: 'undying', name: 'Undying Core', icon: '✚', max: 1, tier: 8, req: ['secondWind', 1], desc: 'Once per encounter, a hit that would defeat you leaves you at 1 HP instead.' },
  // Retain path (from Memory Buffer)
  { id: 'preparation', name: 'Preparation', icon: '⌛', max: 1, tier: 3, req: ['retainCore', 1], desc: 'Your retained card gains +2 damage and +2 Block when you play it next turn.' },
  { id: 'recall', name: 'Total Recall', icon: '⧗', max: 2, tier: 5, req: ['preparation', 1], desc: 'Your retained card gains +1 damage and +1 Block per rank next turn.' },
  { id: 'steadyMind', name: 'Steady Mind', icon: '☯', max: 1, tier: 7, req: ['recall', 1], desc: 'Start every encounter with +1 energy on the first turn.' }
);

// Round 259: Weaken scales with the enemy. It takes the larger of its flat amount and 20% (+4% per Deep
// Interference rank, so 40% at rank 5) of the enemy's attack off its next attack, so early points stay
// useful in every world.
function weakenPercent() { return .2 + .04 * talentRank('jammer'); }
// Two charges from the start (Jammer Reserve adds one per rank).
weakenCharges = function () { return hasTalent('weakenCore') ? 2 + talentRank('reserve') : 0; };
weakenAmount = function () {
  const flat = 3 * (1 + scaledRank('jammer')), b = state && state.battle;
  return b && b.enemy && b.enemy.attack ? Math.max(flat, Math.round(b.enemy.attack * weakenPercent())) : flat;
};
for (const n of TALENT_BRANCHES.disruption.nodes) {
  if (n.id === 'weakenCore') n.desc = 'Unlock Weaken (2 charges per encounter): the enemy\'s next attack loses 3 or 20% of its attack, whichever is more. Jammer Reserve adds more charges.';
  if (n.id === 'reserve') n.desc = '+1 Weaken charge per encounter for every rank (up to 4 charges). One Weaken at a time: a new charge is ready once the last one wears off.';
  if (n.id === 'jammer') n.desc = 'Weaken strength: +3 / +6 / +12 / +18 / +24 flat, or +4% per rank (up to 40% of the enemy\'s attack), whichever is more.';
}
Object.assign(TALENT_BRANCHES.surge, { subtitle: 'Offense: burst turns and big hits', paths: ['Boost & Overdrive', 'Critical strikes', 'Elemental burn & poison', 'Momentum combos', 'Armor breaking'] });
Object.assign(TALENT_BRANCHES.disruption, { subtitle: 'Control: tempo, cards and enemy pressure', paths: ['Weaken & Suppression', 'Large deck', 'Deck cycling', 'Energy', 'Elements & counters'] });
Object.assign(TALENT_BRANCHES.resolve, { subtitle: 'Defense: survive, retain and recover', paths: ['Armor, Echo & Mirror', 'Block & retaliation', 'Life steal & survival', 'Retained-card tempo'] });

Object.assign(TALENT_ART, {
  lethal: 'precision', adrenaline: 'precision', executioner: 'precision', momentum: 'precision', flurry: 'precision', sunder: 'precision', shatterpoint: 'precision',
  attunement: 'power', kindle: 'power', weakpoint: 'power', stormcaller: 'power',
  suppression: 'jammer', reserve: 'jammer', silence: 'cards', dominion: 'cards', foresight: 'cards', cycle: 'cards', battery: 'cards',
  counterWeave: 'mirror', resonance: 'mirror', reflux: 'power', nullField: 'power',
  bulwark: 'aegis', thorns: 'aegis', fortress: 'aegis', unbreakable: 'aegis', leech: 'aegis', secondWind: 'aegis', undying: 'aegis',
  preparation: 'cards', recall: 'cards', steadyMind: 'clockwork'
});

const ELEMENTAL_KINDS = ['fire', 'earth', 'air', 'water', 'ice', 'lightning'];
const isElemental = d => ELEMENTAL_KINDS.includes(d.element);
const turnFlags = b => (b.tm && b.tm.turn === b.turn) ? b.tm : (b.tm = { turn: b.turn, attacks: 0, crits: 0, leech: false, flurry: false, storm: false, cycle: 0 });

// ---------------------------------------------------------------------
// Hooks used by cardEffect() in expansion.js
// ---------------------------------------------------------------------
const talentMatrix = {
  flatDamage(c, d, b) {
    if (!d.damage) return 0;
    const f = turnFlags(b);
    let bonus = 0;
    if (isElemental(d)) bonus += 3 * talentRank('attunement');
    if (f.attacks > 0) bonus += 3 * talentRank('momentum');
    if (d.pierce && hasTalent('shatterpoint')) bonus += 6;
    if (b.preparedUid === c.uid) bonus += talentRank('recall') + (hasTalent('preparation') ? 2 : 0);
    if (hasTalent('silence')) bonus += Math.floor(state.deck.length / 5); // Arsenal
    if (hasTalent('battery')) bonus += b.flow || 0; // Flow State
    return bonus;
  },
  critMultiplier() { return 2 + talentRank('lethal') * .35; }, // Round 253: was +.5 per rank
  onCrit(b) {
    const f = turnFlags(b);
    if (hasTalent('adrenaline') && !f.crits) { b.energy += 1; b.logs.push('Adrenaline Loop: +1 energy.'); }
    f.crits++;
  },
  weaknessMultiplier() { return 1.5 + talentRank('weakpoint') * .2; }, // Round 253: was +.3 per rank
  finalDamage(damage, b) {
    if (b.libraryFirst) damage = Math.round(damage * 1.25); // Grand Library
    if (b.cascadeMult > 1) damage = Math.round(damage * b.cascadeMult); // Prismatic Cascade
    if (hasTalent('executioner') && b.enemy.hp < b.enemy.maxHp * .3) { b.logs.push('Executioner Protocol: +50% damage.'); return Math.round(damage * 1.5); }
    return damage;
  },
  armorIgnore(b) { return 2 * talentRank('sunder'); },
  blockBonus(c, d, b) { return (/Defense/.test(d.kind || '') ? 2 * talentRank('bulwark') : 0) /* Round 260: was 1/2/4 */ + (b.preparedUid === c.uid ? talentRank('recall') + (hasTalent('preparation') ? 2 : 0) : 0) + (b.libraryFirst && d.block ? Math.round(d.block * .25) : 0); },
  dotBonus() { return 2 * talentRank('kindle'); },
  afterCard(c, d, b, damage) {
    const f = turnFlags(b);
    if (d.damage) {
      if (b.flow) b.flow = 0; // Flow State is spent by the attack
      // Prism Shift: a different element than the last elemental attack draws a card.
      if (isElemental(d)) {
        if (b.lastElement && b.lastElement !== d.element && (f.prism || 0) < talentRank('reflux')) { f.prism = (f.prism || 0) + 1; drawCards(1); b.energy += 1; b.logs.push('Prism Shift: drew 1 card, +1 energy.'); }
        b.lastElement = d.element; (b.elementsUsed ||= []).includes(d.element) || b.elementsUsed.push(d.element);
      }
      if (!f.leech && hasTalent('leech')) { const heal = 2 * talentRank('leech') /* Round 260: was 1/2 */; state.hp = Math.min(state.maxHp, state.hp + heal); b.logs.push('Siphon Edge: +' + heal + ' HP.'); f.leech = true; }
      f.attacks++;
    }
    checkSecondWind(b);
  }
};

function checkSecondWind(b) {
  if (hasTalent('secondWind') && !b.secondWindUsed && state.hp > 0 && state.hp < state.maxHp / 2) {
    const heal = Math.max(6, Math.round(state.maxHp * .15)); // Round 260: was a flat 6
    b.secondWindUsed = true; state.hp = Math.min(state.maxHp, state.hp + heal); b.logs.push('Second Wind: +' + heal + ' HP.');
  }
}

// ---------------------------------------------------------------------
// Cost reductions (Flurry, Stormcaller). Applied through
// stat() so the card in hand shows its real cost and every cost check
// (playCard, touch controls, the bot) agrees.
// ---------------------------------------------------------------------
function costDiscountSource(c, base) {
  const b = state && state.battle;
  if (!b || b.phase !== 'fight' || !Array.isArray(b.hand) || !b.hand.some(h => h.uid === c.uid)) return null;
  const f = turnFlags(b);
  if (hasTalent('stormcaller') && !f.storm && isElemental(base) && base.cost > 0) return 'storm';
  if (hasTalent('flurry') && !f.flurry && base.damage && base.cost === 1) return 'flurry';
  return null;
}
const statBeforeTalents = stat;
stat = function (c) {
  const d = statBeforeTalents(c);
  if (!c || c.uid == null || !state || !state.battle) return d;
  const source = costDiscountSource(c, d);
  if (!source) return d;
  return { ...d, cost: source === 'storm' ? Math.max(0, d.cost - 1) : 0 }; // Round 253: Stormcaller takes 1 off (it made 2-3 energy cards free)
};

const playCardBeforeTalents = playCard;
playCard = function (i) {
  const b = state.battle; if (!b || b.phase !== 'fight') return;
  const c = b.hand[i]; if (!c) return;
  const source = costDiscountSource(c, statBeforeTalents(c)), cost = stat(c).cost;
  const f = turnFlags(b);
  playCardBeforeTalents(i);
  if (b.hand.some(h => h.uid === c.uid)) return; // not played (e.g. not enough energy)
  if (source === 'storm') { f.storm = true; b.logs.push('Stormcaller: elemental card costs 1 less.'); }
  if (source === 'flurry') { f.flurry = true; b.logs.push('Flurry: attack played for free.'); }
  if (b.preparedUid === c.uid) b.preparedUid = null;
  if (cost === 0 && hasTalent('cycle') && f.cycle < talentRank('cycle') && b.phase === 'fight') { f.cycle++; drawCards(1); b.logs.push('Recycler: drew 1 card.'); }
  if (state.battle === b) { save(); renderBattle(); }
};

// ---------------------------------------------------------------------
// Enemy actions: Suppression Field, Static Silence
// ---------------------------------------------------------------------
const enemyPlanBeforeTalents = enemyPlan;
enemyPlan = function (b = state.battle, turn = b?.turn) {
  const plan = enemyPlanBeforeTalents(b, turn);
  if (!b) return plan;
  const rank = talentRank('suppression');
  let out = plan;
  if (rank && (plan.kind === 'heavy' || plan.kind === 'elemental') && plan.damage) out = { ...out, damage: Math.round(plan.damage * (1 - .1 * rank)) };
  return out;
};

// ---------------------------------------------------------------------
// End of turn: Retaliation Coil, Fortress, Surge Battery, Foresight,
// Counter Weave / Resonant Rebound, Preparation. Flow State counts draws only between turns' openings.
// ---------------------------------------------------------------------
const endTurnBeforeTalents = endTurn;
endTurn = function () {
  const b = state.battle; if (!b || b.phase !== 'fight') return;
  b.flowReady = false;
  const plan = enemyPlan(b), startTurn = b.turn;
  const before = { block: b.block, energy: b.energy };
  const plating = scaledRank('plating');
  const incoming = plan.kind === 'charge' || plan.kind === 'guard' || plan.kind === 'silenced' ? 0 : Math.max(0, (b.disrupted ? Math.ceil(plan.damage / 2) : plan.damage) - plating);
  const counterHit = plan.kind === 'elemental' && b.counter && COUNTERS[plan.element] === b.counter;
  const retainedUid = b.savedUid;
  b.undyingWatch = hasTalent('undying') && !b.undyingUsed;
  endTurnBeforeTalents();
  const live = state.battle === b && b.phase === 'fight' && b.turn > startTurn;
  if (state.battle !== b) return;
  if (!live) { if (b.phase === 'fight') { save(); renderBattle(); } return; }
  const absorbed = counterHit ? 0 : Math.min(before.block, incoming);
  // Retaliation Coil
  const thorns = scaledRank('thorns');
  if (thorns && absorbed > 0 && b.enemy.hp > 0) { const dmg = thorns; b.enemy.hp = Math.max(0, b.enemy.hp - dmg); b.logs.push('Retaliation Coil: ' + dmg + ' damage back.'); }
  // Counter mastery
  if (counterHit) {
    const weave = scaledRank('counterWeave');
    if (weave && b.enemy.hp > 0) { const back = Math.max(2 * weave, Math.round((plan.damage || 0) * .1 * weave)); b.enemy.hp = Math.max(0, b.enemy.hp - back); b.logs.push('Counter Weave: ' + back + ' damage back.'); } // Round 259: a share of the cancelled strike
    if (hasTalent('resonance')) { b.energy += 1; b.logs.push('Resonant Rebound: +1 energy.'); }
  }
  if (!b.enemy.hp) { winBattle(); save(); renderBattle(); return; }
  // Fortress Protocol: half of the Block left over after the hit.
  if (hasTalent('fortress')) { const kept = Math.min(10, Math.floor(Math.max(0, before.block - absorbed) / 2)); if (kept) { b.block += kept; b.logs.push('Fortress Protocol: ' + kept + ' Block carried over.'); } }
  // Foresight
  if (hasTalent('foresight')) drawCards(1);
  // Preparation / Total Recall apply to the card that was retained.
  b.preparedUid = (hasTalent('preparation') || hasTalent('recall')) && retainedUid && b.hand.some(h => h.uid === retainedUid) ? retainedUid : null;
  checkSecondWind(b);
  b.flowReady = true;
  save(); renderBattle();
};

// Undying Core: survive one lethal hit per encounter at 1 HP. endTurn
// calls loseBattle() instead of advancing the turn, so the turn advance
// is reproduced here.
const loseBattleBeforeTalents = loseBattle;
loseBattle = function () {
  const b = state.battle;
  if (b && b.phase === 'fight' && b.undyingWatch && !b.undyingUsed && hasTalent('undying')) {
    b.undyingUsed = true; state.hp = 1; b.logs.push('Undying Core: you refuse to fall (1 HP).');
    b.turn++; b.energy = Math.max(1, maxEnergy() - (b.drained ? 1 : 0)); b.drained = false; drawCards(4);
    return;
  }
  return loseBattleBeforeTalents();
};

// Encounter start: Unbreakable, Steady Mind.
const startBattleBeforeTalents = startBattle;
startBattle = function (spawnId) {
  startBattleBeforeTalents(spawnId);
  const b = state.battle;
  if (b && b.phase === 'fight' && b.turn === 1) b.flowReady = true; // after the opening hand
  if (!b || b.phase !== 'fight' || b.turn !== 1 || b.tmStarted) return;
  b.tmStarted = true;
  if (hasTalent('unbreakable')) { b.block += 10; b.logs.push('Unbreakable: 10 Block.'); } // Round 260: was 6
  if (hasTalent('steadyMind')) { b.energy += 1; b.logs.push('Steady Mind: +1 energy.'); }
  save(); renderBattle();
};

// Round 259: Grand Library and Prismatic Cascade are set for the card being played; Flow State counts
// the cards drawn during your turn (not the turn's opening draw).
const playCardBeforeLibrary = playCard;
playCard = function (i) {
  const b = state.battle, c = b && b.hand && b.hand[i];
  if (!b || b.phase !== 'fight' || !c) return playCardBeforeLibrary.apply(this, arguments);
  const d = stat(c), played = (b.playedUids ||= []);
  b.libraryFirst = hasTalent('dominion') && !played.includes(c.uid);
  const kinds = new Set([...(b.elementsUsed || []), ...(isElemental(d) && d.damage ? [d.element] : [])]);
  b.cascadeMult = hasTalent('nullField') && isElemental(d) && d.damage ? 1 + .2 * Math.min(4, kinds.size) : 1;
  try { return playCardBeforeLibrary.apply(this, arguments); }
  finally { if (!b.hand.some(h => h.uid === c.uid) && !played.includes(c.uid)) played.push(c.uid); b.libraryFirst = false; b.cascadeMult = 1; }
};
const drawCardsBeforeFlow = drawCards;
drawCards = function (n) {
  const b = state && state.battle, before = b && b.hand ? b.hand.length : 0;
  const r = drawCardsBeforeFlow.apply(this, arguments);
  if (b && b.phase === 'fight' && b.flowReady && hasTalent('battery')) b.flow = Math.min(15, (b.flow || 0) + 3 * Math.max(0, b.hand.length - before));
  return r;
};

// Round 678: one icon per talent (Canva, assets/talents/icons/<id>.webp, 200px) in place of the seven shared pictures.
// A talent missing from TALENT_ICONS keeps its shared picture. tests/talent-icons.test.cjs keeps the list and the files in step.
const TALENT_ICONS = ['adrenaline', 'amplifier', 'attunement', 'capacitor', 'critical', 'cycle', 'deckMatrix', 'dominion', 'doublePower', 'echo', 'edge', 'executioner', 'flurry', 'foresight', 'jammer', 'kindle', 'lethal', 'momentum', 'nullField', 'overcharge', 'overload', 'plating', 'powerCore', 'quickdraw', 'recovery', 'reflux', 'replication', 'reserve', 'retainCore', 'shatterpoint', 'silence', 'stormcaller', 'sunder', 'suppression', 'vitality', 'weakenCore', 'weakpoint'];
if (typeof talentArt === 'function') {
  const talentArtBeforeIcons = talentArt;
  talentArt = function (id) { return TALENT_ICONS.includes(id) ? 'assets/talents/icons/' + id + '.webp?v=678' : talentArtBeforeIcons.apply(this, arguments); };
}

'use strict';
// =====================================================================
// Round 680 (owner, Round 433 and now: "in the 4th world lets introduce cards that use both aether and energy and are more
// powerful than existing cards or combine aspects of standard cards with those of side deck cards"): the Aetherbloom cards.
//
// Elaris (the forest, the fourth world) gives six cards that cost energy AND Aether (aetherCost, paid when the card is played;
// the purple ◆ badge under the energy cost). Each does a standard card's job a little better than its world's cards and adds
// one side-deck effect: Dispel (strip Empower and Barrier first), Aegis (Rend can't cut your Block), Purify (cleanse and purge
// Static), Mirror, Restore (cleanse Bleed) or Anchor (prevent the next affliction).
// They are loot (quests, the vault, hidden chests: worldLootPool), not enemy drops. A card the player can't pay for says so.
// =====================================================================
const HYBRID_WORLD = 'wilds';
const HYBRID_CARDS = ['thornbreaker', 'heartwoodAegis', 'mosswardPurge', 'brambleMirror', 'sapwellBloom', 'rootwardAnchor'];
tieredCard('thornbreaker', 'Thornbreaker', 2, 'Poison Attack', '✸', [{ damage: 14, poison: 3 }, { damage: 16, poison: 3 }, { damage: 19, poison: 4 }, { damage: 22, poison: 5 }], { element: 'earth', aetherCost: 2, dispel: true });
tieredCard('heartwoodAegis', 'Heartwood Aegis', 1, 'Defense', '⛨', [{ block: 11 }, { block: 13 }, { block: 15 }, { block: 18 }], { aetherCost: 2, rendProof: true });
tieredCard('mosswardPurge', 'Mossward Purge', 1, 'Skill', '✚', [{ draw: 2 }, { draw: 2, block: 3 }, { draw: 3 }, { draw: 3, block: 4 }], { aetherCost: 2, purify: true });
tieredCard('brambleMirror', 'Bramble Mirror', 2, 'Defense', '◐', [{ block: 8 }, { block: 9 }, { block: 11 }, { block: 13 }], { aetherCost: 3, mirror: true });
tieredCard('sapwellBloom', 'Sapwell Bloom', 1, 'Healing', '❀', [{ heal: 7, block: 4 }, { heal: 8, block: 5 }, { heal: 10, block: 6 }, { heal: 12, block: 7 }], { aetherCost: 2, restore: true });
tieredCard('rootwardAnchor', 'Rootward Anchor', 1, 'Earth Attack', '⚓', [{ damage: 9, grow: { damage: 2 } }, { damage: 10, grow: { damage: 2 } }, { damage: 12, grow: { damage: 3 } }, { damage: 14, grow: { damage: 3 } }], { element: 'earth', aetherCost: 2, anchor: true });
if (typeof VARIETY_POOLS !== 'undefined') for (const id of HYBRID_CARDS) if (!VARIETY_POOLS[HYBRID_WORLD].includes(id)) VARIETY_POOLS[HYBRID_WORLD].push(id);
if (typeof NEW_CARD_WORLD !== 'undefined') for (const id of HYBRID_CARDS) NEW_CARD_WORLD[id] = HYBRID_WORLD;

function hybridAether(c) { const d = c && defs[c.id]; return d && d.aetherCost || 0; }
function hybridPayable(b, c) { const n = hybridAether(c); return !n || (sideUnlocked() && (b.aether || 0) >= n); }
const HYBRID_TEXT = {
  dispel: 'First strips all Empower and Barrier from the enemy.',
  rendProof: 'This turn, Rend can\'t cut through your Block.',
  purify: 'Cleanse all your debuffs and purge every Static.',
  mirror: 'The enemy\'s next damaging action is mirrored: you take half, and it takes the full amount.',
  restore: 'Cleanse Bleed.',
  anchor: 'Prevent the enemy\'s next affliction.'
};

const rulesBeforeHybrid = rules;
rules = function (c) {
  let text = rulesBeforeHybrid(c); const d = c && defs[c.id]; if (!d || !d.aetherCost) return text;
  const extra = Object.keys(HYBRID_TEXT).filter(k => d[k]).map(k => HYBRID_TEXT[k]).join(' ');
  if (d.dispel) text = extra + ' ' + text; else text += ' ' + extra;
  return text.replace(/\s+/g, ' ').trim(); // (owner: the Aether cost shows only on the ◆ badge, not in the text)
};
const cardHTMLBeforeHybrid = cardHTML;
cardHTML = function (c) {
  const html = cardHTMLBeforeHybrid.apply(this, arguments), n = hybridAether(c && ((typeof state === 'object' && state && owned(c.uid)) || c)); if (!n) return html;
  const long = Math.max(...stat(c).name.split(' ').map(w => w.length)) >= 11; // a long word can't wrap away from the badge
  return html.replace('<span class="cost">', '<span class="aether-cost" title="Also costs ' + n + ' Aether">◆' + n + '</span><span class="cost">').replace('<span class="card-name">', '<span class="card-name' + (long ? ' long-word' : '') + '">');
};

// Played: energy as usual, and the Aether when the card really leaves the hand (refunded if something stopped it).
const playCardBeforeHybrid = playCard;
playCard = function (i) {
  const b = state && state.battle, c = b && b.hand && b.hand[i], need = hybridAether(c);
  if (!need) return playCardBeforeHybrid.apply(this, arguments);
  if (!b || b.phase !== 'fight') return;
  if (typeof aetherInit === 'function') aetherInit(b);
  if (!sideUnlocked()) return toast(stat(c).name + ' needs Aether, which opens after the Thorn Warden falls.');
  if ((b.aether || 0) < need) return toast(stat(c).name + ' also costs ' + need + ' Aether. You have ' + (b.aether || 0) + '.');
  const uid = c.uid; b.aether -= need;
  const out = playCardBeforeHybrid.apply(this, arguments);
  if (state.battle === b && b.hand.some(x => x.uid === uid)) b.aether += need; // not played after all
  else if (state.battle === b) b.logs.push(stat(c).name + ': −' + need + ' Aether.');
  return out;
};

const cardEffectBeforeHybrid = cardEffect;
cardEffect = function (c) {
  const b = state && state.battle, d = c && defs[c.id];
  if (!b || !d || !d.aetherCost) return cardEffectBeforeHybrid.apply(this, arguments);
  if (d.dispel) { const stripped = (b.empower || 0) + (b.enemy.barrier || 0); b.enemy.attack -= b.empower || 0; b.empower = 0; b.enemy.barrier = 0; if (stripped) b.logs.push(d.name + ': enemy Empower and Barrier stripped.'); }
  if (d.purify) /* first, so its draws come from a purged pile */ { if (b.shackledNow) { b.energy += 1; b.shackledNow = false; } if (b.foggedNow) { drawCards(1); b.foggedNow = false; } const purged = typeof purgeStatic === 'function' ? purgeStatic(b) : 0; b.bleed = 0; b.frail = 0; b.playerBurn = 0; b.playerPoison = 0; b.drained = false; b.exposed = 0; b.logs.push(d.name + ': debuffs cleansed' + (purged ? ', ' + purged + ' Static purged' : '') + '.'); }
  const out = cardEffectBeforeHybrid.apply(this, arguments);
  if (state.battle !== b) return out;
  if (d.rendProof) { b.rendProof = true; b.logs.push(d.name + ': Rend-proof this turn.'); }
  if (d.mirror) { b.mirror = true; b.logs.push(d.name + ': the next damaging action will be mirrored.'); }
  if (d.restore) { b.bleed = 0; b.logs.push(d.name + ': Bleed cleansed.'); }
  if (d.anchor) { b.anchor = true; b.logs.push(d.name + ': the next affliction will be prevented.'); }
  return out;
};

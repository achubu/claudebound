'use strict';
// =====================================================================
// Round 684 (owner: "we are going to add battle abilities to the aetherlink such as, see enemies next move, make enemy discard a
// card, etc, these can only be acquired through aether crystals, otherwise the gauntlet has no in battle ability"; "work on adding
// the aetherlink to the battle screen, to unlock when you find your first crystal with ability").
//
// ABILITY CRYSTALS are a second kind of Aetherlink crystal (CRYSTALS[type].ability). Slotted in a socket like the others, each
// gives one use of its ability per fight, from the Aetherlink panel on the battle screen. The panel only exists once you own an
// ability crystal (aetherlinkBattleUnlocked); before that the gauntlet does nothing in battle.
//   👁 Foresight: see the enemy's next move. Against a boss playing cards it names the card he will play this turn (and he plays
//      it); against anyone else the move you saw coming lands 25% softer.
//   ✖ Disrupt: make the enemy discard a card. Against a boss playing cards you pick one from his hand; against anyone else the
//      enemy's next move loses half its damage and its affliction.
// Round 700 (owner: "a crystal that eliminates one card choice from the boss's hand as the one he will play, another will show his
// next hand of cards"; "one time per battle"): two more, for bosses playing cards only (duelOnly: their buttons show only in a duel):
//   ⛔ Veto: pick one card in his hand; he can't play it this turn (it stays there, crossed out).
//   🔮 Glimpse: see his next hand, the cards he draws when this turn ends. Neither tells you what he will play: you decide.
// Where they come from: each world boss's first defeat gives one (ABILITY_BOSS_GIFT), and a quarter of the crystals elites
// drop are ability crystals.
// =====================================================================
const ABILITY_CRYSTALS = {
  foresight: { name: 'Foresight', text: 'Battle: see the enemy\'s next move (once per fight)', icon: '👁', ability: true },
  disrupt: { name: 'Disrupt', text: 'Battle: make the enemy discard a card (once per fight)', icon: '✖', ability: true },
  veto: { name: 'Veto', text: 'Battle: rule out one card in a boss\'s hand; he can\'t play it this turn (once per fight)', icon: '⛔', ability: true, duelOnly: true },
  glimpse: { name: 'Glimpse', text: 'Battle: see a boss\'s next hand (once per fight)', icon: '🔮', ability: true, duelOnly: true }
};
Object.assign(CRYSTALS, ABILITY_CRYSTALS);
const ABILITY_BOSS_GIFT = { thornWarden: 'foresight', bloomTyrant: 'disrupt' }; // later world bosses give one at random
const ELITE_ABILITY_SHARE = 0.25;

function isAbilityCrystal(c) { return !!(c && CRYSTALS[c.type] && CRYSTALS[c.type].ability); }
function aetherlinkBattleUnlocked(s = state) { return !!(s && s.device && s.device.crystals.some(isAbilityCrystal)); }
function slottedAbilities() { return slottedCrystals().filter(isAbilityCrystal); }

// --- Getting them ---
function grantAbilityCrystal(type, b) {
  const first = !aetherlinkBattleUnlocked(), c = rollUpgradeCrystal(type); state.device.crystals.push(c);
  if (b) (b.special = b.special || []).push('◈ ' + crystalLabel(c) + ' crystal: ' + CRYSTALS[type].text.replace('Battle: ', '') + '.' + (first ? ' Your Aetherlink now works in battle: slot it in Gear → Aetherlink.' : ''));
  return c;
}
const winBattleBeforeAbilities = winBattle;
winBattle = function () {
  const b = state && state.battle, out = winBattleBeforeAbilities.apply(this, arguments);
  if (!b || b.phase !== 'reward' || b.abilityDone) return out;
  b.abilityDone = true;
  const e = enemies[b.id] || {};
  state.device.abilityGifts = state.device.abilityGifts || [];
  if (b.enemy && b.enemy.boss && !e.miniBoss && !state.device.abilityGifts.includes(b.id)) {
    state.device.abilityGifts.push(b.id);
    const types = Object.keys(ABILITY_CRYSTALS);
    grantAbilityCrystal(ABILITY_BOSS_GIFT[b.id] || types[Math.floor(Math.random() * types.length)], b);
  }
  // an elite's crystal is an ability crystal a quarter of the time
  if (b.crystalDrop && Math.random() < ELITE_ABILITY_SHARE) {
    const c = state.device.crystals.find(x => x.uid === b.crystalDrop);
    if (c && !isAbilityCrystal(c)) {
      const first = !aetherlinkBattleUnlocked(), types = Object.keys(ABILITY_CRYSTALS); c.type = types[Math.floor(Math.random() * types.length)];
      if (b.special) b.special = b.special.map(l => /crystal found/.test(l) ? crystalLabel(c) + ' crystal found! ' + CRYSTALS[c.type].text.replace('Battle: ', '') + '.' + (first ? ' Your Aetherlink now works in battle.' : '') : l);
    }
  }
  save();
  return out;
};

// --- Using them ---
function abilityUses(b) { return b.linkUsed || (b.linkUsed = {}); }
function abilityReady(b, c) { return b && b.phase === 'fight' && !abilityUses(b)[c.uid] && (!CRYSTALS[c.type].duelOnly || !!(typeof duelOf === 'function' && duelOf(b))); }
function useAbility(uid) {
  const b = state && state.battle, c = slottedAbilities().find(x => x.uid === uid);
  if (!b || !c || !abilityReady(b, c)) return false;
  const D = typeof duelOf === 'function' ? duelOf(b) : null;
  if (c.type === 'foresight') {
    if (D) {
      if (!D.hand.length) return toast('His hand is empty.'), false;
      const pick = duelChoose(b); D.fore = { uid: pick.uid, turn: b.turn };
      b.logs.push('👁 Foresight: ' + b.enemy.name + ' will play ' + defs[pick.id].name + ' this turn.');
    } else { b.foreseen = b.turn; b.logs.push('👁 Foresight: you see ' + b.enemy.name + '\'s move coming; it lands 25% softer.'); }
  } else if (c.type === 'veto') {
    if (!D || !D.hand.length) return toast('His hand is empty.'), false;
    b.linkPicking = uid; save(); renderBattle(); return true;
  } else if (c.type === 'glimpse') {
    if (!D) return false;
    D.peek = b.turn; b.logs.push('🔮 Glimpse: you see ' + b.enemy.name + '\'s next hand.');
  } else if (c.type === 'disrupt') {
    if (D) { if (!D.hand.length) return toast('His hand is empty.'), false; b.linkPicking = uid; save(); renderBattle(); return true; }
    b.disruptTurn = b.turn; b.logs.push('✖ Disrupt: ' + b.enemy.name + '\'s next move loses half its damage and its affliction.');
  }
  abilityUses(b)[uid] = true; save(); renderBattle(); return true;
}
// Disrupt against a card-playing boss: you choose the card he discards.
function disruptDiscard(cardUid) {
  const b = state && state.battle, D = b && typeof duelOf === 'function' ? duelOf(b) : null, uid = b && b.linkPicking;
  if (!D || !uid) return false;
  const i = D.hand.findIndex(x => x.uid === cardUid); if (i < 0) return false;
  const crystal = slottedAbilities().find(x => x.uid === uid);
  if (crystal && crystal.type === 'veto') { // Round 700: the card stays in his hand; he can't play it this turn
    D.ruled = { uid: cardUid, turn: b.turn }; if (D.fore && D.fore.uid === cardUid) D.fore = null;
    abilityUses(b)[uid] = true; b.linkPicking = null;
    b.logs.push('⛔ Veto: ' + b.enemy.name + ' can\'t play ' + defs[D.hand[i].id].name + ' this turn.');
    save(); renderBattle(); return true;
  }
  const [gone] = D.hand.splice(i, 1); D.discard.push(gone); if (D.fore && D.fore.uid === gone.uid) D.fore = null;
  abilityUses(b)[uid] = true; b.linkPicking = null;
  b.logs.push('✖ Disrupt: ' + b.enemy.name + ' discards ' + defs[gone.id].name + '.');
  save(); renderBattle(); return true;
}
// A foreseen card is the one he plays; the plan shows it.
if (typeof duelChoose === 'function') {
  const duelChooseBeforeFore = duelChoose;
  duelChoose = function (b) { const D = b.duel, f = D && D.fore; if (f && f.turn === b.turn) { const c = D.hand.find(x => x.uid === f.uid); if (c) return c; } return duelChooseBeforeFore.apply(this, arguments); };
}
const enemyPlanBeforeAbilities = enemyPlan;
enemyPlan = function (b = state.battle, turn = b?.turn) {
  const D = b && typeof duelOf === 'function' ? duelOf(b) : null, f = D && D.fore;
  if (D && f && f.turn === turn && !D.choice) { const c = D.hand.find(x => x.uid === f.uid); if (c) return duelPlanFor(b, c, turn); }
  const p = enemyPlanBeforeAbilities.apply(this, arguments);
  if (!b || !p) return p;
  let out = p;
  if (b.foreseen === turn && out.damage > 0) out = { ...out, damage: Math.max(1, Math.round(out.damage * 0.75)) };
  if (b.disruptTurn === turn) { out = { ...out, damage: out.damage > 0 ? Math.max(1, Math.round(out.damage / 2)) : out.damage, rider: null }; if (out.name) out.name = out.name.replace(/ \+ .*$/, ''); }
  return out;
};
if (typeof intent === 'function') intent = function () { const p = enemyPlan(); return (p.damage || 0) * (p.hits || 1); };

// --- The battle screen: the Aetherlink panel (only once an ability crystal is owned) ---
function aetherlinkPanelHTML(b) {
  const D = typeof duelOf === 'function' ? duelOf(b) : null, list = slottedAbilities().filter(c => D || !CRYSTALS[c.type].duelOnly);
  const pickV = b.linkPicking && (slottedAbilities().find(x => x.uid === b.linkPicking) || {}).type === 'veto';
  if (b.linkPicking && D) return '<div class="link-head"><b>◈ Aetherlink · ' + (pickV ? 'Veto' : 'Disrupt') + '</b><span>' + (pickV ? 'Choose a card ' + b.enemy.name + ' can\'t play this turn' : 'Choose the card ' + b.enemy.name + ' discards') + '</span></div><div class="link-pick">'
    + D.hand.map(c => '<button data-discard="' + c.uid + '">' + defs[c.id].name + '</button>').join('') + '</div>';
  if (!list.length && slottedAbilities().length) return '<div class="link-head"><b>◈ Aetherlink</b><span>Your slotted crystals work against bosses playing cards.</span></div>';
  if (!list.length) return '<div class="link-head"><b>◈ Aetherlink</b><span>No ability crystal slotted. Slot one in Gear → Aetherlink between fights.</span></div>';
  const fore = D && D.fore && D.fore.turn === b.turn ? D.hand.find(x => x.uid === D.fore.uid) : null;
  return '<div class="link-head"><b>◈ Aetherlink</b>' + (fore ? '<span class="link-seen">👁 He will play ' + defs[fore.id].name + '</span>' : '<span>Once per fight each</span>') + '</div><div class="link-abilities">'
    + list.map(c => '<button data-ability="' + c.uid + '" class="rarity-' + crystalRarity(c) + '"' + (abilityReady(b, c) ? '' : ' disabled') + ' title="' + CRYSTALS[c.type].text.replace(/"/g, '') + '">'
      + CRYSTALS[c.type].icon + ' ' + CRYSTALS[c.type].name + (abilityReady(b, c) ? '' : ' · used') + '</button>').join('') + '</div>';
}
if (typeof document !== 'undefined' && document.head && document.createElement) {
  const st = document.createElement('style');
  st.textContent = '#linkPanel{margin:6px 0 8px;padding:7px 10px;border:1px solid #7fd8ff77;border-radius:10px;background:linear-gradient(145deg,#0d1c2ae6,#16122ae6);color:#dcefff;font:12px/1.3 system-ui,sans-serif}'
    + '#linkPanel .link-head{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline}#linkPanel .link-head span{color:#9fb6c9}#linkPanel .link-seen{color:#ffd98a!important}'
    + '#linkPanel .link-abilities,#linkPanel .link-pick{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}#linkPanel button{font:600 12px system-ui,sans-serif;padding:5px 10px;border-radius:8px;border:1px solid #7fd8ff99;background:#12304a;color:#e6f6ff;cursor:pointer}'
    + '#linkPanel button:disabled{opacity:.45;cursor:default}#linkPanel .link-pick button{border-color:#ff9a9a99;background:#3a1620}'
    + '.crystal-foresight{background-position:0 0;filter:hue-rotate(150deg) drop-shadow(0 0 8px #7fd8ff)}.crystal-veto{background-position:50% 0;filter:hue-rotate(320deg) drop-shadow(0 0 8px #ff6a6a)}.crystal-glimpse{background-position:0 0;filter:hue-rotate(200deg) drop-shadow(0 0 8px #b58aff)}.crystal-disrupt{background-position:50% 0;filter:hue-rotate(250deg) drop-shadow(0 0 8px #ff8ad8)}';
  document.head.append(st);
}
const renderBattleBeforeAbilities = renderBattle;
renderBattle = function () {
  const out = renderBattleBeforeAbilities.apply(this, arguments), b = state && state.battle;
  if (typeof document === 'undefined' || !document.getElementById) return out;
  const old = document.getElementById('linkPanel'); if (old && old.remove) old.remove();
  if (!b || b.phase !== 'fight' || !aetherlinkBattleUnlocked()) return out;
  const modal = document.getElementById('battleModal'); if (!modal || typeof modal.contains !== 'function') return out;
  const el = document.createElement('div'); el.id = 'linkPanel'; el.innerHTML = aetherlinkPanelHTML(b);
  const hand = document.getElementById('hand'), anchor = hand && modal.contains(hand) ? hand : null;
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(el, anchor); else modal.append(el);
  el.querySelectorAll('[data-ability]').forEach(x => x.onclick = () => useAbility(x.dataset.ability));
  el.querySelectorAll('[data-discard]').forEach(x => x.onclick = () => disruptDiscard(x.dataset.discard));
  return out;
};

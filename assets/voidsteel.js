'use strict';
// =====================================================================
// Round 885 (owner): the Voidsteel set, a new suit of armour: "highly futuristic, menacing, dark with gauntlets that cover the
// entire arm of the character but also show the aether link embedded inside them", the pants "more like armor than regular
// pants". Reference: tools/art-refresh/voidsteel/ (Canva, approved by the owner); ChatGPT draws the pieces (CHATGPT-TASK.md).
//   - Six pieces, one per slot, the Chronospire's endgame set. They are never a world's door pieces (gearOf) or a helm drop.
//   - Once the Chronospire's final boss has fallen, every later win over a Chronospire boss or mini-boss gives one Voidsteel
//     piece you don't own yet (VOIDSTEEL_DROP), so six such wins complete the set.
//   - Set bonus by pieces worn (voidsteelWorn): 2: +1 Armor; 4: +2 attack-card damage; 6: Void Surge, the first time each fight
//     you start a turn below half health, deal 12 damage and gain 12 Block.
//   - Off until its pictures exist (VOIDSTEEL_LIVE): every piece needs a 128px icon (assets/items/gear/<id>.png) and its worn look.
//     voidsteelInstall() adds the pieces to GEAR; it runs at load when VOIDSTEEL_LIVE is true (the tests call it themselves).
// =====================================================================
const VOIDSTEEL_LIVE = false;
const VOIDSTEEL_GEAR = {
  voidsteelHelm:      { name: 'Voidsteel Helm', slot: 'helmet', stat: 'health', value: 16 },
  voidsteelChest:     { name: 'Voidsteel Chestplate', slot: 'shirt', stat: 'health', value: 14 },
  voidsteelGauntlets: { name: 'Voidsteel Gauntlets', slot: 'gloves', stat: 'attack', value: 3 },
  voidsteelBelt:      { name: 'Voidsteel Belt', slot: 'belt', stat: 'pierce', value: 3 },
  voidsteelPants:     { name: 'Voidsteel Legplates', slot: 'pants', stat: 'armor', value: 3 },
  voidsteelBoots:     { name: 'Voidsteel Boots', slot: 'boots', stat: 'armor', value: 2 }
};
const VOIDSTEEL_SET = { 2: { stat: 'armor', value: 1 }, 4: { stat: 'attack', value: 2 }, 6: { surge: 12 } };
const VOIDSTEEL_WORLD = 'chronospire';

function voidsteelInstall() {
  for (const [id, g] of Object.entries(VOIDSTEEL_GEAR)) if (!GEAR[id]) GEAR[id] = Object.assign({ world: VOIDSTEEL_WORLD, set: 'voidsteel' }, g);
  return Object.keys(VOIDSTEEL_GEAR);
}
function voidsteelWorn() { return typeof wornGear === 'function' ? wornGear().filter(id => GEAR[id] && GEAR[id].set === 'voidsteel').length : 0; }
function voidsteelSetText() {
  return '2 pieces: +1 Armor · 4 pieces: +2 attack-card damage · 6 pieces: Void Surge (the first time each fight you start a turn below half health, deal 12 damage and gain 12 Block)';
}
// The final boss of the set's world has fallen (its first win never drops a piece: the piece comes from the next one on).
function voidsteelOpen() { const room = typeof WORLD_BOSS_ROOMS === 'object' && WORLD_BOSS_ROOMS[VOIDSTEEL_WORLD]; return !!(state && room && (state.bosses || []).includes(room[1])); }
function voidsteelMissing() { return Object.keys(VOIDSTEEL_GEAR).filter(id => GEAR[id] && !ownsGear(id)); }

// Set bonus stats ride on gearStat, which every boost reads.
const gearStatBeforeVoidsteel = gearStat;
gearStat = function (stat) {
  const n = gearStatBeforeVoidsteel.apply(this, arguments), worn = voidsteelWorn();
  let extra = 0; for (const [k, v] of Object.entries(VOIDSTEEL_SET)) if (worn >= +k && v.stat === stat) extra += v.value;
  return n + extra;
};
// The drop: a won boss or mini-boss fight in the Chronospire, after its final boss has fallen once.
const winBattleBeforeVoidsteel = winBattle;
winBattle = function () {
  const b = state && state.battle, open = voidsteelOpen(), out = winBattleBeforeVoidsteel.apply(this, arguments);
  try { if (open && b && b.enemy && b.enemy.boss && b.phase === 'reward' && activeRegion === VOIDSTEEL_WORLD) {
    const miss = voidsteelMissing(); if (miss.length) { const id = miss[Math.floor(Math.random() * miss.length)];
      state.relics.push(id); ensureGear(); (b.gearWon = b.gearWon || []).push(id);
      const line = '🜏 ' + GEAR[id].name + ' dropped: ' + gearText(id) + '. Voidsteel set ' + (Object.keys(VOIDSTEEL_GEAR).length - miss.length + 1) + '/6. Open Gear to wear it.';
      (b.special = b.special || []).push(line); if (typeof toast === 'function') toast(line); save(); } } } catch (e) {}
  return out;
};
// Void Surge (6 pieces): checked when a turn begins, after the enemy's move.
const endTurnBeforeVoidsteel = endTurn;
endTurn = function () {
  const b = state && state.battle, turn = b && b.turn, r = endTurnBeforeVoidsteel.apply(this, arguments);
  if (b && state.battle === b && b.phase === 'fight' && b.turn > turn && !b.voidSurge && voidsteelWorn() >= 6 && state.hp > 0 && state.hp < state.maxHp / 2) {
    const n = VOIDSTEEL_SET[6].surge, hit = Math.min(n, b.enemy.hp); b.voidSurge = true; b.enemy.hp -= hit; b.block = (b.block || 0) + n;
    b.logs.push('🜏 Void Surge: ' + hit + ' damage and +' + n + ' Block.');
    if (b.enemy.hp <= 0) { winBattle(); return r; }
    save(); renderBattle();
  }
  return r;
};
// The Gear screen shows the set bonus with each piece's boost.
const gearTextBeforeVoidsteel = gearText;
gearText = function (id) { const t = gearTextBeforeVoidsteel.apply(this, arguments); return GEAR[id] && GEAR[id].set === 'voidsteel' ? t + ' · Voidsteel set (' + voidsteelWorn() + '/6 worn): ' + voidsteelSetText() : t; };
if (VOIDSTEEL_LIVE) voidsteelInstall();

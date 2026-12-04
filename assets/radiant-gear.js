'use strict';
// =====================================================================
// Round 663 (owner: "bosses should have a chance to drop a recolored version of gear with a cool glow effect and slightly boosted
// stats"). Every gear piece has a radiant copy: the same slot, world and rule, about a quarter stronger (at least +1), one quality
// step higher, drawn in the aether's colours with a glow, on the hero (map and Gear screen) and on its icons.
//   - A mini-boss or final boss fought again (Round 644: they come back ten minutes after a win) drops the radiant copy of the piece
//     it guards, RADIANT_GEAR_ODDS of the time, once you own the plain piece and not yet the radiant one. A first win never does.
//   - Radiant pieces are never a world's door pieces (gearOf) or its helm drop; they are worn like any other piece.
//   - Ids are the plain piece's id + 'Radiant'; GEAR[id].base names the plain piece, whose picture, look and rule it shares.
// =====================================================================
const RADIANT_GEAR_ODDS = 0.15;
const RADIANT_GEAR_FILTER = 'sepia(0.55) saturate(2.4) hue-rotate(195deg) brightness(1.12) drop-shadow(0 0 3px rgba(150,235,255,0.95))';
function radiantGearId(id) { return id + 'Radiant'; }
function radiantGearValue(v) { return v + Math.max(1, Math.round(v * 0.25)); }
for (const id of Object.keys(GEAR)) { const g = GEAR[id]; if (g.radiant) continue;
  GEAR[radiantGearId(id)] = Object.assign({}, g, { name: 'Radiant ' + g.name, value: radiantGearValue(g.value), radiant: true, base: id });
  if (typeof GEAR_RULES === 'object' && GEAR_RULES[id]) GEAR_RULES[radiantGearId(id)] = GEAR_RULES[id]; }
// a piece's rule is on while its plain or radiant copy is worn (the rules ask by the plain id)
if (typeof gearRule === 'function') gearRule = function (id) { return wornGear().some(w => w === id || (GEAR[w] && GEAR[w].base === id)); };
// the looks: a radiant copy of each, with the canvas filter the hero's sheet is drawn with (not listed: Object.keys skips them)
if (typeof HERO_WEAR_LOOKS === 'object' && typeof HERO_WEAR_ART === 'object') for (const look of Object.keys(HERO_WEAR_LOOKS)) { const d = HERO_WEAR_LOOKS[look], name = look + '~radiant';
  Object.defineProperty(HERO_WEAR_LOOKS, name, { enumerable: false, configurable: true, value: Object.assign({}, d, { items: (d.items || []).map(radiantGearId), filter: RADIANT_GEAR_FILTER }) });
  for (const id of d.items || []) if (HERO_WEAR_ART[d.slot] && HERO_WEAR_ART[d.slot][id] === look) HERO_WEAR_ART[d.slot][radiantGearId(id)] = name; }
if (typeof gearFrontArt === 'function') { const gearFrontArtBeforeRadiant = gearFrontArt; gearFrontArt = function (id) { return gearFrontArtBeforeRadiant((GEAR[id] && GEAR[id].base) || id); }; }
if (typeof gearCardElement === 'function') { const gearCardBeforeRadiant = gearCardElement;
  gearCardElement = function (id) { const el = gearCardBeforeRadiant.apply(this, arguments); const c = GEAR[id] && GEAR[id].radiant && el && el.querySelector && el.querySelector('.gear-card'); if (c) c.classList.add('radiant'); return el; }; }
// the piece a boss guards: a mini-boss's door piece, or a final boss's helm
function radiantGearBase(enemyId) {
  const d = typeof gearDropOf === 'function' && gearDropOf(enemyId); if (d) return d;
  for (const [w, room] of Object.entries(typeof WORLD_BOSS_ROOMS === 'object' ? WORLD_BOSS_ROOMS : {})) if (room && room[1] === enemyId)
    return Object.keys(GEAR).find(g => GEAR[g].bossDrop && !GEAR[g].radiant && GEAR[g].world === w) || null;
  return null;
}
const winBattleBeforeRadiant = winBattle;
winBattle = function () {
  const b = state && state.battle, out = winBattleBeforeRadiant.apply(this, arguments);
  try { if (b && b.enemy && b.enemy.boss && b.phase === 'reward') { const base = radiantGearBase(b.id), id = base && radiantGearId(base);
    if (id && GEAR[id] && ownsGear(base) && !(b.gearWon || []).includes(base) && !ownsGear(id) && Math.random() < RADIANT_GEAR_ODDS) {
      state.relics.push(id); ensureGear(); (b.gearWon = b.gearWon || []).push(id);
      const line = '✨ ' + GEAR[id].name + ' dropped: ' + gearText(id) + '. Open Gear to wear it.'; (b.special = b.special || []).push(line); toast(line); save(); } } } catch (e) {}
  return out;
};
{ const st = typeof document !== 'undefined' && document.createElement && document.createElement('style');
  if (st && document.head) { st.textContent = '@keyframes radiantPulse{0%,100%{filter:' + RADIANT_GEAR_FILTER + '}50%{filter:' + RADIANT_GEAR_FILTER.replace('3px', '7px') + '}}'
    + '[data-gear-item$="Radiant"] img,[data-gear-pick$="Radiant"] img,.gear-card.radiant img,.wow-layer.radiant{animation:radiantPulse 2.4s ease-in-out infinite}'
    + '.gear-card.radiant{box-shadow:0 0 14px rgba(150,235,255,.55)}.wt-radiant{color:#9fefff;margin-top:4px}';
    document.head.append(st); } }

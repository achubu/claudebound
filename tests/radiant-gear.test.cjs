'use strict';
// Round 663: radiant gear (bosses fought again sometimes drop a recoloured, glowing, stronger copy of their piece), the Gear
// screen's show/hide helm option, and the Aetherlink's tab.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const out = {};
  const plain = Object.keys(GEAR).filter(id => !GEAR[id].radiant);
  out.allHave = plain.every(id => { const v = GEAR[id + 'Radiant']; return v && v.radiant && v.base === id && v.slot === GEAR[id].slot && v.world === GEAR[id].world && v.value > GEAR[id].value && v.value <= Math.ceil(GEAR[id].value * 1.34); });
  out.doorPieces = WORLD_ORDER.every(w => gearOf(w).every(id => !GEAR[id].radiant));
  out.quality = gearQuality('bootsRadiant') !== gearQuality('boots');
  out.art = gearArtPath('bootsRadiant') === gearArtPath('boots');
  out.rule = (() => { newGame(); state.relics.push('emberRadiant'); state.gear[GEAR.ember.slot] = 'emberRadiant'; return gearRule('ember'); })();
  out.look = (() => { const id = Object.keys(HERO_WEAR_ART.helmet || {}).find(i => !i.endsWith('Radiant')); if (!id) return 'none';
    newGame(); state.relics.push(id + 'Radiant'); state.gear.helmet = id + 'Radiant'; const L = heroWearLooks().find(l => HERO_WEAR_LOOKS[l].slot === 'helmet');
    const radiant = !!(L && HERO_WEAR_LOOKS[L].filter), listed = Object.keys(HERO_WEAR_LOOKS).includes(L);
    setHelmShown(false); const hidden = !heroWearLooks().some(l => HERO_WEAR_LOOKS[l].slot === 'helmet'), stillWorn = wornGear().includes(id + 'Radiant');
    setHelmShown(true); const back = heroWearLooks().some(l => HERO_WEAR_LOOKS[l].slot === 'helmet');
    return { radiant, listed, hidden, stillWorn, back }; })();
  // drops: a mini-boss's first win gives the plain piece only; a rematch can give the radiant copy
  newGame(); configureRegion('city'); const mini = Object.keys(rooms).find(k => rooms[k].gearDrop), base = rooms[mini].gearDrop; state.room = mini;
  const realRandom = Math.random; Math.random = () => 0.01;
  try { const fight = () => { rematchRoomAt = 0; const s = roomSpawns(mini).find(s => s.boss); startBattle(s.uid); state.battle.enemy.hp = 0; winBattle(); const won = state.battle.gearWon || []; finishBattle(); state.bossBackAt = {}; return won; }; // (Round 644: back at once)
    out.first = fight(); out.second = fight(); out.third = fight(); } finally { Math.random = realRandom; }
  out.base = base; out.owns = ownsGear(base + 'Radiant');
  return JSON.stringify(out); })()`));
assert(r.allHave, 'every piece has a radiant copy, a little stronger');
assert(r.doorPieces, 'no radiant copy is a door piece');
assert(r.quality, 'a radiant copy is a quality step up');
assert(r.art, 'a radiant copy shows its piece\'s picture');
assert(r.rule, 'a radiant copy keeps its piece\'s rule');
assert(r.look !== 'none', 'a helm has a look');
assert(r.look.radiant && !r.look.listed, 'a radiant look is drawn with its filter and not listed with the looks');
assert(r.look.hidden && r.look.stillWorn && r.look.back, 'Show helm off: the helm is worn but not drawn; on again: drawn');
assert.deepStrictEqual(r.first, [r.base], 'a first win gives the plain piece only');
assert.deepStrictEqual(r.second, [r.base + 'Radiant'], 'a rematch can drop the radiant copy');
assert.deepStrictEqual(r.third, [], 'the radiant copy drops once');
assert(r.owns);
console.log('PASS radiant gear, show/hide helm');

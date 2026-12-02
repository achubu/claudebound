'use strict';
// Round 629 (owner: "revamp the gear area so it looks more like how you equip gear in world of warcraft"): the Gear screen is a
// character pane: the hero between two columns of slots, stats beside him, bags below, quality colours and WoW-style tooltips.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { newGame(); const o = {};
  state.relics.push('ember', 'boots', 'tempestGloves', 'neonVisor', 'chronoguardHelm');
  equipGear('gloves', 'ember'); equipGear('helmet', 'neonVisor');
  o.q = ['ember', 'galeweavePants', 'tempestGloves', 'neonVisor', 'chronoguardHelm'].map(gearQuality);
  o.tip = gearTooltip('ember'); o.helmTip = gearTooltip('neonVisor'); o.compare = gearTooltip('ember', 'Currently equipped');
  showGear(); o.menu = document.getElementById('menuModal').innerHTML || '';
  o.slots = (o.menu.match(/data-gear-slot="/g) || []).length;
  o.bag = (o.menu.match(/class="wow-bag-item/g) || []).length; o.cells = (o.menu.match(/class="wow-bag-cell"/g) || []).length;
  o.layers = (o.menu.match(/class="wow-layer"/g) || []).length; o.looks = heroWearLooks().length;
  return JSON.stringify(o); })()`));
assert.deepStrictEqual(r.q, ['uncommon', 'rare', 'epic', 'rare', 'legendary'], 'quality from the world, one step up for a boss helm');
assert(/q-uncommon">Ember Gloves/.test(r.tip) && /Equip: /.test(r.tip) && /set \(2\/2\)/.test(r.tip) && /opens Neon Aftermath/.test(r.tip), 'a tooltip: name in its colour, the Equip rule, the two-piece set and its bonus');
assert(!/set \(/.test(r.helmTip) && /final boss/.test(r.helmTip), 'a helm has no set; it comes from the final boss');
assert(/Currently equipped/.test(r.compare), 'the comparison tooltip is headed');
assert.strictEqual(r.slots, 6, 'one slot button per gear slot');
assert(/wow-paper/.test(r.menu) && /wow-stats/.test(r.menu) && /Gear collection/.test(r.menu) && /gearClose/.test(r.menu), 'the pane, stats, bags and Close');
assert.strictEqual(r.bag, 3, 'the bags hold what is found and not worn (Briarstep Boots, Tempest Gloves, Chronoguard Helm)');
assert.strictEqual(r.bag + r.cells, 16, 'sixteen bag slots');
assert.strictEqual(r.layers, 1 + r.looks, 'the hero is his sheet plus one layer per worn look');
console.log('gear-sheet ok');

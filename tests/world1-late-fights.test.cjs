'use strict';
// Round 643 (owner: "can the later fights be won with using hack? that should be the focus, or a proper build"; "hack shouldnt be
// used on its own, it should be combined with talents and other cards"): Neon Aftermath's fights from the Reactor Mauler on were
// won by any deck. They were made tougher (tuned with a build test: about 58% / 33% for decks combining Hack, talents and other
// cards; the starter deck loses most of them), and Zero Day drops from the mid-world Phase Shade instead of the Crown Observer.
const assert = require('assert');
process.env.HARNESS_ONLY = '1'; process.env.BOSS_TWISTS = '1';
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { newGame(); configureRegion('city'); const lv = t => Math.max(...Object.keys(rooms).filter(k => roomSpawns(k).some(s => s.type === t)).map(enemyLevel));
  const st = (t, boss) => enemyStats(t, { region: 'city', level: lv(t), boss });
  return JSON.stringify({ mauler: st('forgeBeast').hp, observer: st('crownEye').hp, sentinel: st('crownSentinel', true).hp, warden: st('thornWarden', true).hp,
    zeroDayFrom: Object.keys(ENEMY_CARD).find(k => ENEMY_CARD[k] === 'zeroDay'), shadeLv: lv('shade'), observerLv: lv('crownEye') }); })()`));
assert(r.mauler >= 130, 'the Reactor Mauler is tougher: ' + r.mauler);
assert(r.observer >= 115, 'the Crown Observer is tougher: ' + r.observer);
assert(r.sentinel >= 120 && r.warden >= 100, 'the Crown Sentinel and the Thorn Warden are tougher: ' + r.sentinel + ' / ' + r.warden);
assert.strictEqual(r.zeroDayFrom, 'shade', 'Zero Day drops from the Phase Shade');
assert(r.shadeLv < r.observerLv, 'so it comes before the late fights (' + r.shadeLv + ' < ' + r.observerLv + ')');
console.log('world1-late-fights ok', JSON.stringify(r));

'use strict';
// Round 854: 🕶 Blind hides a duel boss's hand for your next 2 turns; ⊘ Aether Seal locks your side deck for your next 2 turns.
// Both are afflictions: Anchor prevents them, Cleanse clears them, the afflictions counter stops them.
process.env.HARNESS_ONLY = '1'; process.env.DUEL = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  newGame();
  const fight = (w, type) => { configureRegion(w); state.region = w; state.battle = null; state.bosses = []; state.cleared = []; state.bossBackAt = {}; state.hp = state.maxHp = 900;
    const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === type)); state.room = k; startBattle(roomSpawns(k).find(s => s.type === type).uid); const b = state.battle; b.energy = 9; return b; };
  // carried by boss cards
  o.riders = Object.values(DUEL_BOSSES).flatMap(B => B.deck.filter(e => e.rider === 'blind' || e.rider === 'seal').map(e => e.rider));
  // Blind: his card lands at the end of your turn; your next two turns see his hand face down, the third sees it again
  let b = fight('chronospire', 'hollowHour'); b.duel.hand = [{ uid: 'z1', id: 'wardbreakerStep' }]; b.hand = []; b.block = 999; endTurn();
  const seen = []; for (let t = 0; t < 3; t++) { const html = duelPanelHTML(b); seen.push([b.blind || 0, /duel-blind/.test(html), html.includes(defs[b.duel.hand[0].id].name)]); b.duel.hand = [{ uid: 'n' + t, id: 'rewindMend' }]; b.hand = []; b.block = 999; endTurn(); }
  o.blind = seen; o.plan = (() => { b.blind = 2; b.duel.hand = [{ uid: 'q', id: 'chronoSpike' }]; return enemyPlan(b).name; })();
  // Aether Seal: side deck locked for two turns
  b = fight('vespera', 'arcSentinel'); b.duel.hand = [{ uid: 'z2', id: 'capacitorSpark' }]; b.hand = []; b.block = 999; endTurn();
  aetherInit(b); b.aether = 30; b.sideHand = [{ uid: 'sx', id: Object.keys(SIDE_CARDS)[0] }]; const a0 = b.aether; playSideCard('sx');
  o.seal = { sealed: b.sideSealed, aether: b.aether === a0, kept: b.sideHand.length === 1, usable: sideUsable(b, 'x') };
  b.duel.hand = [{ uid: 'z6', id: 'crystalWard' }]; b.hand = []; b.block = 999; endTurn(); b.hand = []; b.block = 999; b.duel.hand = [{ uid: 'z3', id: 'crystalWard' }]; endTurn(); o.seal.after = b.sideSealed || 0;
  // Anchor prevents, Cleanse clears, the afflictions counter stops
  b = fight('chronospire', 'hollowHour'); b.anchor = true; b.duel.hand = [{ uid: 'z4', id: 'wardbreakerStep' }]; b.hand = []; b.block = 999; endTurn(); o.anchor = b.blind || 0;
  b.blind = 2; b.sideSealed = 2; o.cleanse = [cleanseOne(b), cleanseOne(b), b.blind || 0, b.sideSealed || 0];
  b = fight('chronospire', 'hollowHour'); b.hand = [make('borrowedHour')]; b.energy = 9; playCard(0); b.duel.hand = [{ uid: 'z5', id: 'wardbreakerStep' }]; b.hand = []; b.block = 999; endTurn(); o.counter = b.blind || 0;
  o.text = [afflictionText('blind'), afflictionText('seal')];
  return JSON.stringify(o); })()`));
assert(r.riders.includes('blind') && r.riders.includes('seal'), 'boss cards carry Blind and Aether Seal: ' + r.riders);
assert.deepStrictEqual(r.blind, [[2, true, false], [1, true, false], [0, false, true]], 'Blind hides his hand for two turns: ' + JSON.stringify(r.blind));
assert(/Blind/.test(r.plan), 'the forecast says Blind: ' + r.plan);
assert(r.seal.sealed === 2 && r.seal.aether && r.seal.kept && r.seal.usable === false && r.seal.after === 0, 'Aether Seal: ' + JSON.stringify(r.seal));
assert.strictEqual(r.anchor, 0, 'Anchor prevents Blind');
assert.deepStrictEqual(r.cleanse, ['Blind', 'Aether Seal', 0, 0], 'Cleanse clears them');
assert.strictEqual(r.counter, 0, 'the afflictions counter stops Blind');
assert(r.text.every(t => /2 turns/.test(t)), 'texts: ' + r.text);
console.log('blind-seal ok', JSON.stringify(r));

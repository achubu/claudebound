'use strict';
// Round 684: ability crystals and the Aetherlink on the battle screen.
process.env.HARNESS_ONLY = '1'; process.env.DUEL = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  const fight = (type) => { configureRegion('city'); state.battle = null; state.bosses = []; state.cleared = []; state.bossBackAt = {}; state.hp = state.maxHp = 300;
    const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => type ? s.type === type : !s.boss)); state.room = k;
    startBattle(roomSpawns(k).find(s => type ? s.type === type : !s.boss).uid); return state.battle; };
  newGame(); o.lockedStart = aetherlinkBattleUnlocked();
  // the Thorn Warden's first defeat gives Foresight and unlocks the battle Aetherlink
  let b = fight('thornWarden'); b.enemy.hp = 0; winBattle();
  o.gift = { unlocked: aetherlinkBattleUnlocked(), types: state.device.crystals.map(c => c.type), line: (b.special || []).some(l => /Foresight/.test(l)) };
  b = fight('thornWarden'); b.enemy.hp = 0; winBattle(); o.once = state.device.crystals.filter(isAbilityCrystal).length; state.battle = null;
  // slot Foresight and a Disrupt; Foresight names his card and he plays it
  const fore = state.device.crystals.find(c => c.type === 'foresight'); const dis = grantAbilityCrystal('disrupt');
  state.device.slots[0] = fore.uid; state.playerLevel = 12; state.device.slots[1] = dis.uid;
  b = fight('thornWarden'); o.slotted = slottedAbilities().length;
  o.used = useAbility(fore.uid); const seen = b.duel.fore.uid, plan = enemyPlan(b);
  o.plan = { named: plan.duelCard === b.duel.hand.find(c => c.uid === seen).id, hidden: plan.hidden || false };
  o.again = useAbility(fore.uid);
  // Disrupt: you choose the card he discards
  o.picking = useAbility(dis.uid) && b.linkPicking === dis.uid; const target = b.duel.hand.find(c => c.uid !== seen) || b.duel.hand[0], n0 = b.duel.hand.length;
  o.discard = disruptDiscard(target.uid) && b.duel.hand.length === n0 - 1 && b.duel.discard.some(c => c.uid === target.uid) && !b.linkPicking;
  b.hand = []; endTurn(); o.played = b.duel.discard.some(c => c.uid === seen);
  state.battle = null;
  // against an ordinary enemy: Foresight softens the next move, Disrupt halves it
  b = fight(null); const full = enemyPlan(b).damage; useAbility(fore.uid); const soft = enemyPlan(b).damage; useAbility(dis.uid); const both = enemyPlan(b).damage;
  o.plain = { full, soft, both };
  return JSON.stringify(o); })()`));
assert.strictEqual(r.lockedStart, false, 'no battle Aetherlink before an ability crystal');
assert(r.gift.unlocked && r.gift.types.includes('foresight') && r.gift.line, 'the Thorn Warden gives Foresight: ' + JSON.stringify(r.gift));
assert.strictEqual(r.once, 1, 'only the first defeat gives one');
assert(r.slotted === 2 && r.used && r.plan.named && !r.plan.hidden && r.again === false, 'Foresight shows his card, once per fight: ' + JSON.stringify(r));
assert(r.picking && r.discard, 'Disrupt makes him discard the chosen card');
assert(r.played, 'he plays the foreseen card');
assert(r.plain.soft === Math.max(1, Math.round(r.plain.full * 0.75)) && r.plain.both < r.plain.soft, 'Foresight and Disrupt soften an ordinary enemy: ' + JSON.stringify(r.plain));
console.log('aetherlink-abilities ok', JSON.stringify(r));

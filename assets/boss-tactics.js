'use strict';
// =====================================================================
// Round 687 (owner chose it from the boss review: "non-duel bosses choose moves by rules, not a fixed loop").
// A boss (and a mini-boss) no longer walks its BOSS_PATTERNS loop blindly. Each turn's move is decided once, the first
// time the game asks for it (the "next turn" forecast), and then kept, so what the battle screen promises stays true:
//   - after gathering energy (charge) it always unleashes the charged strike (elemental);
//   - when it is hurt (below half) and hasn't guarded in its last three moves, it raises its guard;
//   - otherwise it plays the next move of its own pattern, never the same move three times running, and when you are
//     low (35% HP or less) it goes for the kill: a strike instead of a turn spent guarding or gathering energy.
// The moves themselves (damage, riders, twists, traits) are unchanged: only which one comes next. Loaded right after
// encounter-depth.js, so every later wrapper sees the chosen move. Duel bosses (duel-boss.js) and pairs (enemy-pairs.js)
// keep their own rules. The test harness turns this off unless TACTICS=1, so older tests keep exact patterns.
// =====================================================================
const TACTICS_KILL_HP = 0.35, TACTICS_HURT_HP = 0.5;
function bossTacticsOn(b) {
  return !!(b && b.enemy && b.enemy.boss && !b.duel && !b.pair && !globalThis.NO_TACTICS && b.phase !== 'reward');
}
function tacticsPattern(b) {
  const el = (typeof shiftingElement === 'function' && shiftingElement(b.id, 1)) || b.enemy.element;
  return BOSS_PATTERNS[b.id] || (el ? ['attack', 'charge', 'elemental', 'guard'] : ['attack', 'guard', 'heavy']);
}
// The move for `turn`: decided once (when turn is now or next), then kept.
function bossTacticKind(b, turn) {
  const T = b.tactics || (b.tactics = { kinds: {}, why: {}, cursor: 0 }), pat = tacticsPattern(b);
  if (T.kinds[turn]) return T.kinds[turn];
  if (turn > (b.turn || 1) + 1 || turn < 1) return null; // too far ahead (or behind) to decide: the plain pattern
  if (turn > 1 && !T.kinds[turn - 1]) { const back = bossTacticKind(b, turn - 1); if (!back) return null; }
  const has = k => pat.includes(k), prev = T.kinds[turn - 1], prev2 = T.kinds[turn - 2];
  const last3 = [prev, prev2, T.kinds[turn - 3]];
  let kind = null, why = 'pattern';
  if (prev === 'charge' && has('elemental')) { kind = 'elemental'; why = 'unleash'; }
  else if (b.enemy.hp < b.enemy.maxHp * TACTICS_HURT_HP && has('guard') && !last3.includes('guard')) { kind = 'guard'; why = 'brace'; }
  else {
    // The next move of its own pattern (a charged strike only ever follows its charge), skipping a third repeat.
    for (let k = 0; k < pat.length * 2 && !kind; k++) {
      const c = pat[(T.cursor + k) % pat.length];
      if (c === 'elemental') continue;
      if (c === prev && c === prev2) continue;
      if (c === 'guard' && prev === 'guard') continue;
      kind = c; T.cursor = (T.cursor + k + 1) % pat.length;
    }
    if (!kind) kind = has('attack') ? 'attack' : pat[0];
    // Going for the kill: no turn spent guarding or gathering energy while you are low.
    if (state.hp <= state.maxHp * TACTICS_KILL_HP && (kind === 'guard' || kind === 'charge') && has('attack')) { kind = 'attack'; why = 'kill'; }
  }
  T.kinds[turn] = kind; T.why[turn] = why;
  return kind;
}
// Steer the base engine to the chosen move (the duel engine does the same for a played card).
const enemyPlanBeforeTactics = enemyPlan;
enemyPlan = function (b = state.battle, turn = b?.turn) {
  if (!bossTacticsOn(b)) return enemyPlanBeforeTactics(b, turn);
  const kind = bossTacticKind(b, turn); if (!kind) return enemyPlanBeforeTactics(b, turn);
  const own = BOSS_PATTERNS[b.id], keep = b.patternShift;
  BOSS_PATTERNS[b.id] = [kind]; b.patternShift = 0;
  let p; try { p = enemyPlanBeforeTactics(b, turn); } finally { b.patternShift = keep; if (own) BOSS_PATTERNS[b.id] = own; else delete BOSS_PATTERNS[b.id]; }
  const why = b.tactics.why[turn];
  return why === 'kill' || why === 'brace' ? { ...p, tactic: why } : p;
};
// Say so when a rule, not the pattern, picked its move.
const endTurnBeforeTactics = endTurn;
endTurn = function () {
  const b = state && state.battle, why = bossTacticsOn(b) && b.phase === 'fight' && b.tactics && b.tactics.why[b.turn];
  if (why === 'kill' && !(b.freeze > 0)) b.logs.push('🎯 ' + b.enemy.name + ' sees you are weak and goes for the kill.');
  else if (why === 'brace' && !(b.freeze > 0)) b.logs.push('🛡 ' + b.enemy.name + ' is hurt and braces itself.');
  return endTurnBeforeTactics.apply(this, arguments);
};
// Thinking bosses hit where it hurts, so they start with a little less health (the lab keeps each near its old win rate).
const TACTICS_HP = 0.95;
const startBattleBeforeTactics = startBattle;
startBattle = function () {
  const r = startBattleBeforeTactics.apply(this, arguments), b = state && state.battle;
  const duel = typeof DUEL_BOSSES !== 'undefined' && DUEL_BOSSES[b && b.id] && !globalThis.NO_DUEL;
  if (b && b.phase === 'fight' && !b.tacticsHp && !duel && bossTacticsOn(b)) {
    b.tacticsHp = true; const full = b.enemy.hp >= b.enemy.maxHp;
    b.enemy.maxHp = Math.max(1, Math.round(b.enemy.maxHp * TACTICS_HP)); b.enemy.hp = full ? b.enemy.maxHp : Math.min(b.enemy.hp, b.enemy.maxHp);
  }
  return r;
};

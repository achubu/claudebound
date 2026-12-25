// Round 867 (owner: "When a boss is defeated, the next time it spawns add a new card to its deck and boost its stats by
// 2 percent"): every boss and mini-boss counts its defeats (state.bossWins[id]). Each defeat makes its next fight harder:
// its health, attack and Armor grow by BOSS_RETURN_GROWTH, compounded per defeat, and its duel deck takes one more card
// per defeat (bossReturnCards). A new card is one it doesn't hold yet, taken from another boss of its own world (with
// that boss's numbers), in an order fixed by its id. Once none is left, it adds another copy of its own cards in turn.
// Defeats counted before this round aren't known, so an old save's bosses start from nothing. First-kill rewards are
// unchanged. Like the rest of a duel boss, nothing is announced: the new card simply turns up in its hand.
const BOSS_RETURN_GROWTH = 0.02;
function bossWins(id) { return (state && state.bossWins && state.bossWins[id]) || 0; }
function bossReturnMult(id) { return Math.pow(1 + BOSS_RETURN_GROWTH, bossWins(id)); }
function bossReturnHash(s) { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; }
function bossReturnWorld(id) {
  if (typeof duelBossWorld === 'function' && typeof DUEL_DECKS !== 'undefined' && DUEL_DECKS[id]) return duelBossWorld(id);
  return 'city';
}
// The cards (deck entries, n: 1) a boss adds after `wins` defeats, in the order it gains them.
function bossReturnCards(id, wins = bossWins(id)) {
  const B = typeof DUEL_BOSSES !== 'undefined' && DUEL_BOSSES[id]; if (!B || wins <= 0) return [];
  const own = new Set(B.deck.map(e => e.id)), world = bossReturnWorld(id), seen = new Set(), pool = [];
  for (const [other, O] of Object.entries(DUEL_BOSSES)) {
    if (other === id || bossReturnWorld(other) !== world) continue;
    for (const e of O.deck) if (!e.basic && !own.has(e.id) && !seen.has(e.id) && defs[e.id]) { seen.add(e.id); pool.push(e); }
  }
  pool.sort((a, b) => bossReturnHash(id + ':' + a.id) - bossReturnHash(id + ':' + b.id) || (a.id < b.id ? -1 : 1));
  const mine = B.deck.filter(e => !e.basic), out = [];
  for (let i = 0; i < wins; i++) {
    const e = i < pool.length ? pool[i] : mine[(i - pool.length) % mine.length];
    if (!e) break;
    const { basic, n, ...spec } = e; out.push({ ...spec, n: 1 });
  }
  return out;
}

// Count every win over a boss or mini-boss.
const winBattleBeforeReturn = winBattle;
winBattle = function () {
  const b = state && state.battle, live = b && b.phase === 'fight' && b.enemy && b.enemy.boss;
  const r = winBattleBeforeReturn.apply(this, arguments);
  if (live && b.phase !== 'fight') { state.bossWins = state.bossWins || {}; state.bossWins[b.id] = (state.bossWins[b.id] || 0) + 1; save(); }
  return r;
};

// Stats: applied once each fight, after everything else has set them.
const startBattleBeforeReturn = startBattle;
startBattle = function () {
  const r = startBattleBeforeReturn.apply(this, arguments), b = state && state.battle;
  if (b && b.phase === 'fight' && b.enemy && b.enemy.boss && !b.returned) {
    b.returned = true; const m = bossReturnMult(b.id);
    if (m !== 1) {
      const e = b.enemy, up = v => Math.max(1, Math.round(v * m));
      const full = e.hp >= e.maxHp; e.maxHp = up(e.maxHp); e.hp = full ? e.maxHp : Math.min(e.maxHp, up(e.hp));
      if (e.attack > 0) e.attack = up(e.attack);
      if (e.armor > 0) e.armor = up(e.armor);
      b.returnWins = bossWins(b.id);
      save(); renderBattle();
    }
  }
  return r;
};

// Deck: the duel's draw pile holds its extra cards.
if (typeof duelNew === 'function') {
  const duelNewBeforeReturn = duelNew;
  duelNew = function (id) {
    const B = DUEL_BOSSES[id], extra = bossReturnCards(id);
    if (!B || !extra.length) return duelNewBeforeReturn.apply(this, arguments);
    const base = B.deck;
    try { B.deck = [...base, ...extra]; return duelNewBeforeReturn.apply(this, arguments); } finally { B.deck = base; }
  };
  // duelSpec reads the boss's deck for a card's numbers: an added card is found among its extras.
  const duelSpecBeforeReturn = duelSpec;
  duelSpec = function (b, id) {
    const s = duelSpecBeforeReturn.apply(this, arguments); if (s || !b) return s;
    return bossReturnCards(b.id, b.returnWins != null ? b.returnWins : bossWins(b.id)).find(e => e.id === id) || null;
  };
}

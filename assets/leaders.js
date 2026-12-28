'use strict';
// =====================================================================
// Round 890 (owner: "Is there any way to add a card that works like the leader in one piece TCG?"; then "Loose"): LEADERS.
// A Leader (shown to players as a VANGUARD, owner: "call it something other than leader card") is a card that never goes in your deck. You choose one on the Deck screen and it sits face up beside every fight:
//   - a world bonus (the loose rule: any card may go in your deck, but your Leader's own world's cards are stronger):
//     its world's attacks deal +LEADER_BONUS damage and its world's defences give +LEADER_BONUS Block (cardHomeWorld);
//   - an opening, played for free as each fight starts;
//   - an ability you may use once a turn for 1 energy, from the Leader strip above your hand.
// You start with the Wayfarer (no world, no bonus). Each world's Leader is earned the first time you beat that world's final
// boss (WORLD_BOSS_ROOMS); a new Leader waits on the Deck screen until you choose it, so nothing changes mid-journey on its own.
// Openings and abilities are small cards played through playCard (as a suspended card plays itself, b.firingUid), so every
// effect resolves exactly as on a real card; the card is registered only while it plays and never enters a pile.
// Art: each Leader shows its emblem until its portrait is drawn (LEADER_ART).
// =====================================================================
const LEADER_BONUS = 2, LEADER_ABILITY_COST = 1;
const LEADERS = {
  wayfarer: { name: 'The Wayfarer', title: 'Drifter of the Ruins', world: null, icon: '🧭',
    opening: null, ability: { name: 'Steady Footing', block: 5 }, lore: 'Everyone starts somewhere. Most start here.' },
  city: { name: 'Vex', title: 'Ghost of the Grid', world: 'city', icon: '⌁',
    opening: { hack: 2 }, ability: { name: 'Backdoor Jab', damage: 4, hack: 2 }, lore: 'She was in the city\'s systems before the city was.' },
  elaris: { name: 'Sera', title: 'Sunforged Warden', world: 'elaris', icon: '☀',
    opening: { heat: 2 }, ability: { name: 'Solar Brand', damage: 5, burn: 2 }, lore: 'The desert taught her patience. The sun taught her the rest.' },
  sky: { name: 'Kael', title: 'Windcaller of the Isles', world: 'sky', icon: '🪶',
    opening: { draw: 1 }, ability: { name: 'Updraft', block: 4, draw: 1 }, lore: 'He has never once looked down.' },
  wilds: { name: 'Mira', title: 'Rootkeeper of Elaris', world: 'wilds', icon: '🌱',
    opening: { block: 6 }, ability: { name: 'Thornsap', poison: 4, heal: 2 }, lore: 'The forest grew back over the city. She helped.' },
  vespera: { name: 'Orin', title: 'Stormwarden of Vespera', world: 'vespera', icon: '⚡',
    opening: { stormcharge: 3 }, ability: { name: 'Tidecall', damage: 3, stormcharge: 3 }, lore: 'He keeps the lighthouse lit through every storm.' },
  chronospire: { name: 'Ilse', title: 'Keeper of the Last Second', world: 'chronospire', icon: '⏳',
    opening: { energy: 1 }, ability: { name: 'Borrowed Moment', block: 5, drawNext: 1 }, lore: 'She has seen how this ends. She is not telling.' }
};
const LEADER_ART = {}; // leader id -> portrait path, once drawn
const LEADER_KIND = { damage: 'Attack', burn: 'Attack', poison: 'Skill', hack: 'Skill', heat: 'Skill', stormcharge: 'Skill', block: 'Defense', heal: 'Healing', draw: 'Skill', drawNext: 'Skill', energy: 'Skill' };

function leaderEnsure(s = state) {
  if (!s) return;
  if (!Array.isArray(s.leaders)) s.leaders = ['wayfarer'];
  if (!s.leaders.includes('wayfarer')) s.leaders.unshift('wayfarer');
  if (!s.leader || !s.leaders.includes(s.leader) || !LEADERS[s.leader]) s.leader = 'wayfarer';
}
function currentLeader() { leaderEnsure(); return state && LEADERS[state.leader] ? { id: state.leader, ...LEADERS[state.leader] } : null; }
function chooseLeader(id) { leaderEnsure(); if (!LEADERS[id] || !state.leaders.includes(id) || (state.battle && state.battle.phase === 'fight')) return false; state.leader = id; save(); return true; }
function grantLeader(id) { leaderEnsure(); if (!LEADERS[id] || state.leaders.includes(id)) return false; state.leaders.push(id); return true; }
function leaderEffectText(e) {
  if (!e) return 'nothing';
  const w = { damage: n => n + ' damage', block: n => n + ' Block', heal: n => 'heal ' + n, draw: n => 'draw ' + n, drawNext: n => 'draw ' + n + ' next turn', energy: n => '+' + n + ' energy',
    hack: n => 'Hack ' + n, heat: n => 'Heat ' + n, burn: n => 'Burn ' + n, poison: n => 'Poison ' + n, stormcharge: n => 'Stormcharge ' + n };
  return Object.entries(e).filter(([k]) => w[k]).map(([k, n]) => w[k](n)).join(', ');
}
function leaderBonusText(L) { return L && L.world ? (WORLD_NAMES[L.world] || L.world) + ' cards: +' + LEADER_BONUS + ' damage on attacks, +' + LEADER_BONUS + ' Block on defences' : 'No world bonus'; }

// --- The world bonus (the loose rule) ---
function leaderBonusApplies(c) {
  const b = state && state.battle, L = b && b.leader && LEADERS[b.leader];
  if (!L || !L.world || !c || b.phase !== 'fight' || b.firingUid === c.uid) return false;
  if (typeof liveBattleCard === 'function' && !liveBattleCard(b, c)) return false;
  return typeof cardHomeWorld === 'function' && cardHomeWorld(c.id) === L.world;
}
const statBeforeLeader = stat;
stat = function (c) {
  const d = statBeforeLeader(c);
  if (!d || !leaderBonusApplies(c)) return d;
  const out = { ...d };
  if (out.damage) out.damage += LEADER_BONUS;
  if (out.block) out.block += LEADER_BONUS;
  return out;
};

// --- Playing an opening or ability as a card ---
function leaderPlay(b, effect, name, cost) {
  const id = '__leader_' + (b.leader || 'x'), kind = LEADER_KIND[Object.keys(effect).find(k => LEADER_KIND[k] && k !== 'name') || 'damage'] || 'Skill';
  const tier = {}; for (const [k, v] of Object.entries(effect)) if (k !== 'name') tier[k] = v;
  const had = defs[id];
  defs[id] = { name, cost, kind, icon: (LEADERS[b.leader] || {}).icon || '⚜', hidden: true, leader: true, tiers: [tier, tier, tier, tier] };
  const card = make(id); b.hand.push(card); const idx = b.hand.length - 1;
  b.firingUid = card.uid;
  try { playCard(idx); } finally { if (state.battle === b) b.firingUid = null; }
  for (const k of ['hand', 'draw', 'discard', 'exhaust']) if (Array.isArray(b[k])) b[k] = b[k].filter(x => x.uid !== card.uid);
  if (had) defs[id] = had; else delete defs[id];
}
const startBattleBeforeLeader = startBattle;
startBattle = function () {
  const before = state && state.battle, out = startBattleBeforeLeader.apply(this, arguments), b = state && state.battle;
  if (!b || b === before || b.phase !== 'fight' || b.leader) return out;
  const L = currentLeader(); if (!L) return out;
  b.leader = L.id; b.leaderTurn = null;
  if (L.opening) { leaderPlay(b, L.opening, L.name + ': opening', 0); if (state.battle === b && b.logs) b.logs.push('⚜ ' + L.name + ' opens the fight: ' + leaderEffectText(L.opening) + '.'); }
  if (state.battle === b && b.phase === 'fight') { save(); renderBattle(); }
  return out;
};
function leaderReady(b = state && state.battle) { return !!(b && b.phase === 'fight' && b.leader && LEADERS[b.leader] && b.leaderTurn !== b.turn && b.energy >= LEADER_ABILITY_COST); }
function useLeader() {
  const b = state && state.battle; if (!b || b.phase !== 'fight' || !b.leader) return false;
  if (b.leaderTurn === b.turn) return toast('Your Vanguard has acted this turn.'), false;
  if (b.energy < LEADER_ABILITY_COST) return toast('Your Vanguard\'s ability costs ' + LEADER_ABILITY_COST + ' energy.'), false;
  const L = LEADERS[b.leader]; b.leaderTurn = b.turn;
  leaderPlay(b, L.ability, L.ability.name, LEADER_ABILITY_COST);
  if (state.battle === b && b.logs) b.logs.push('⚜ ' + L.name + ': ' + L.ability.name + ' (' + leaderEffectText(L.ability) + ').');
  if (state.battle === b && b.phase === 'fight') { save(); renderBattle(); }
  return true;
}

// --- Earning them: each world's final boss, the first time ---
const winBattleBeforeLeader = winBattle;
winBattle = function () {
  const b = state && state.battle, out = winBattleBeforeLeader.apply(this, arguments);
  if (!b || b.leaderDone || !b.enemy || !b.enemy.boss || typeof WORLD_BOSS_ROOMS !== 'object') return out;
  b.leaderDone = true;
  for (const [w, room] of Object.entries(WORLD_BOSS_ROOMS)) if (room && room[1] === b.id && grantLeader(w)) {
    const L = LEADERS[w]; (b.special = b.special || []).push('⚜ New Vanguard: ' + L.name + ', ' + L.title + '. Choose your Vanguard on the Deck screen.');
    save();
  }
  return out;
};

// --- The battle screen: the Vanguard strip above the hand ---
function leaderPanelHTML(b) {
  const L = LEADERS[b.leader]; if (!L) return '';
  const ready = leaderReady(b), used = b.leaderTurn === b.turn;
  return '<div class="leader-face">' + leaderEmblem(b.leader) + '<div><b>' + L.name + '</b> <span class="leader-title">' + L.title + '</span><div class="leader-bonus">' + leaderBonusText(L) + '</div></div></div>'
    + '<button data-leader="1"' + (ready ? '' : ' disabled') + ' title="Once a turn, for ' + LEADER_ABILITY_COST + ' energy: ' + leaderEffectText(L.ability) + '">⚜ ' + L.ability.name + ' · ' + LEADER_ABILITY_COST + '⚡'
    + '<small>' + (used ? 'used this turn' : leaderEffectText(L.ability)) + '</small></button>';
}
function leaderEmblem(id) { const L = LEADERS[id]; return LEADER_ART[id] ? '<img class="leader-art" src="' + LEADER_ART[id] + '" alt="">' : '<span class="leader-emblem">' + (L ? L.icon : '⚜') + '</span>'; }
if (typeof document !== 'undefined' && document.head && document.createElement) {
  const st = document.createElement('style');
  st.textContent = '#leaderPanel{grid-column:1/-1;flex:1 1 100%;width:100%;box-sizing:border-box;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:space-between;margin:6px 0;padding:6px 10px;border:1px solid #ffd98a88;border-radius:10px;background:linear-gradient(145deg,#2a210ee6,#1a1426e6);color:#fff3d6;font:12px/1.3 system-ui,sans-serif}'
    + '#leaderPanel .leader-face{display:flex;gap:8px;align-items:center}#leaderPanel .leader-title{color:#d9c08a}#leaderPanel .leader-bonus{color:#bfae8a;font-size:11px}'
    + '.leader-emblem{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;border:1px solid #ffd98a;background:#3a2c10;font-size:16px}.leader-art{width:30px;height:30px;border-radius:50%;object-fit:cover;border:1px solid #ffd98a}'
    + '#leaderPanel button{display:flex;flex-direction:column;align-items:flex-start;font:600 12px system-ui,sans-serif;padding:5px 10px;border-radius:8px;border:1px solid #ffd98aaa;background:#4a3810;color:#fff3d6;cursor:pointer}#leaderPanel button small{font-weight:400;color:#e6d3a6}#leaderPanel button:disabled{opacity:.5;cursor:default}'
    + '.leader-workshop .leader-list{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.leader-workshop .leader-pick{display:flex;gap:8px;align-items:flex-start;text-align:left;max-width:260px;padding:8px;border-radius:10px;border:1px solid #ffd98a55;background:#1e1810;color:#fff3d6;font:12px/1.3 system-ui,sans-serif;cursor:pointer}'
    + '.leader-workshop .leader-pick.on{border-color:#ffd98a;box-shadow:0 0 0 1px #ffd98a}.leader-workshop .leader-pick small{display:block;color:#bfae8a}';
  document.head.append(st);
}
const renderBattleBeforeLeader = renderBattle;
renderBattle = function () {
  const out = renderBattleBeforeLeader.apply(this, arguments), b = state && state.battle;
  if (typeof document === 'undefined' || !document.getElementById) return out;
  const old = document.getElementById('leaderPanel'); if (old && old.remove) old.remove();
  if (!b || b.phase !== 'fight' || !b.leader) return out;
  const modal = document.getElementById('battleModal'); if (!modal || typeof modal.contains !== 'function') return out;
  const el = document.createElement('div'); el.id = 'leaderPanel'; el.innerHTML = leaderPanelHTML(b);
  const hand = document.getElementById('hand'), row = hand && hand.parentNode && hand.parentNode.classList && hand.parentNode.classList.contains('hand-row') ? hand.parentNode : hand; // above the hand's row, never inside it
  const anchor = row && modal.contains(row) ? row : null;
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(el, anchor); else modal.append(el);
  el.querySelectorAll('[data-leader]').forEach(x => x.onclick = () => useLeader());
  return out;
};

// --- The Deck screen: choose your Leader ---
const showDeckBeforeLeader = showDeck;
showDeck = function () {
  const out = showDeckBeforeLeader.apply(this, arguments); leaderEnsure();
  if (typeof document === 'undefined' || !document.querySelector) return out;
  const host = document.querySelector('#menuModal .workshop'); if (!host) return out;
  const panel = document.createElement('div'); panel.className = 'panel leader-workshop';
  const locked = Object.keys(LEADERS).filter(id => !state.leaders.includes(id));
  panel.innerHTML = '<div class="eyebrow">VANGUARD</div><b>Your Vanguard</b><p class="muted">Your Vanguard never goes in your deck. It opens every fight, its own world\'s cards get +' + LEADER_BONUS
    + ' damage or Block, and once a turn it can act for ' + LEADER_ABILITY_COST + ' energy. Any card can still go in your deck.'
    + (locked.length ? ' Beat a world\'s final boss to earn its Vanguard (' + locked.length + ' still to find).' : '') + '</p><div class="leader-list"></div>';
  const list = panel.querySelector('.leader-list');
  for (const id of state.leaders) {
    const L = LEADERS[id]; if (!L) continue;
    const btn = document.createElement('button'); btn.className = 'leader-pick' + (state.leader === id ? ' on' : '');
    btn.innerHTML = leaderEmblem(id) + '<span><b>' + L.name + '</b>' + (state.leader === id ? ' · chosen' : '') + '<small>' + L.title + '</small><small>' + leaderBonusText(L) + '</small><small>Opening: ' + leaderEffectText(L.opening)
      + '</small><small>Once a turn (' + LEADER_ABILITY_COST + '⚡): ' + L.ability.name + ', ' + leaderEffectText(L.ability) + '</small><small><i>' + L.lore + '</i></small></span>';
    btn.onclick = () => { if (chooseLeader(id)) showDeck(); };
    list.append(btn);
  }
  host.prepend(panel);
  return out;
};
const newGameBeforeLeader = newGame;
newGame = function () { const out = newGameBeforeLeader.apply(this, arguments); leaderEnsure(); return out; };

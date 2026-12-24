'use strict';
// Round 857: each world's doors follow a route: a corridor from the start to a hub, a road through each boss's band in the
// order they are met with levels rising along it, shortcuts locked until their mini-boss falls; counters come from quests.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const out = {};
  for (const w of ROUTE_WORLDS) { newGame(); state.region = w; configureRegion(w); const P = ROUTES[w], o = out[w] = {};
    const to = raw => typeof raw === 'string' ? raw : raw.to, start = regionStartRoom(w);
    const reach = (open) => { const d = { [start]: 0 }, q = [start]; for (let h = 0; h < q.length; h++) for (const raw of Object.values(rooms[q[h]].exits)) { if (!open && typeof raw === 'object' && raw.requires && raw.requires.startsWith('route:')) continue; const t = to(raw); if (!(t in d)) { d[t] = d[q[h]] + 1; q.push(t); } } return d; };
    o.rooms = Object.keys(rooms).length; o.reach = Object.keys(reach(true)).length; o.reachLocked = Object.keys(reach(false)).length;
    o.startDoors = Object.keys(rooms[start].exits).length; o.corridor = P.corridor; o.hub = P.hub;
    o.diag = Object.keys(rooms).filter(k => Object.keys(rooms[k].exits).some(d => d.length > 1));
    // levels rise along each boss's road, from where it leaves the road before it
    o.falls = [];
    for (const t of P.targets) { const path = [t]; while (P.band[path[0]] === t) { const k = path[0]; const prev = Object.values(rooms[k].exits).map(to).filter(n => P.band[n] === t || n === P.hub || P.band[n] !== P.band[k]).sort((a, b) => enemyLevel(a) - enemyLevel(b))[0]; if (!prev || path.includes(prev)) break; path.unshift(prev); }
      for (let i = 1; i < path.length; i++) if (enemyLevel(path[i]) < enemyLevel(path[i - 1]) - 1) o.falls.push(path[i - 1] + '>' + path[i]); }
    o.corridorLevels = P.corridor.slice(1).map(k => enemyLevel(k)); o.bossLevels = P.targets.map(k => enemyLevel(k)); o.lowest = Math.min(...Object.keys(rooms).filter(k => k !== start).map(enemyLevel));
    // the shortcut after the first mini-boss
    const s = P.shortcuts[0]; o.shortcut = !!s;
    if (s) { const d = Object.keys(rooms[s.from].exits).find(d => to(rooms[s.from].exits[d]) === s.to), raw = rooms[s.from].exits[d];
      o.lockToken = raw.requires; o.lockedBefore = doorLocked(exitInfoOf(s.from, d));
      state.room = s.from; let msg = ''; const t0 = toast; toast = m => { msg = m; }; o.blocked = transition(d) === false; toast = t0; o.msg = msg;
      state.bosses.push(rooms[s.mini].enemy[0]); o.lockedAfter = doorLocked(exitInfoOf(s.from, d)); }
    o.waypoint = firstWaypointRoom(w); o.waypointOnCorridor = P.corridor.includes(o.waypoint) && o.waypoint !== start;
    // counters come from quests, in the order the bosses are met
    const plan = questCounterPlan(w), seq = questBossOrder(w);
    o.hunt = plan.hunt && [plan.hunt.boss, defs[plan.hunt.card].counterVs]; o.first = [seq[0], DUEL_APPROACH[seq[0]] && DUEL_APPROACH[seq[0]][1]];
    o.lootCounters = worldLootPool(w).filter(isCounterCard); o.allGiven = (COUNTER_CARDS[w] || []).filter(isCounterCard).every(c => Object.values(plan).some(p => p.card === c));
  }
  return JSON.stringify(out);
  function exitInfoOf(k, d) { const raw = rooms[k].exits[d]; return typeof raw === 'string' ? { to: raw } : raw; }
})()`));
for (const [w, o] of Object.entries(r)) {
  assert.equal(o.reach, o.rooms, w + ': every room can be reached from the start');
  assert.equal(o.startDoors, 1, w + ': the start has one door, the corridor');
  assert(o.corridor.length >= 3 && o.corridor.length <= 4, w + ': a corridor of 2-3 rooms to the hub (' + o.corridor.join(' ') + ')');
  assert.deepEqual(o.diag, [], w + ': no diagonal doors');
  assert.deepEqual(o.falls, [], w + ': levels never fall along a boss road');
  assert(o.corridorLevels.every(l => l === o.lowest), w + ': the corridor holds the easiest enemies');
  assert(o.shortcut && /^route:/.test(o.lockToken) && o.lockedBefore && o.blocked && /falls/.test(o.msg) && !o.lockedAfter, w + ': the shortcut after the first mini-boss is locked until it falls: ' + JSON.stringify(o));
  assert(o.waypointOnCorridor, w + ': the first waypoint stands on the corridor');
  assert(o.hunt && o.hunt[0] === o.first[0] && o.hunt[1] === o.first[1], w + ": the hunt quest pays the counter for the first mini-boss's main kind");
  assert.deepEqual(o.lootCounters, [], w + ': counters are not chest or vault loot');
  assert(o.allGiven, w + ': every counter of the world is given by a quest');
  console.log(w + ': ' + o.rooms + ' rooms, corridor ' + o.corridor.join('>') + ', bosses at ' + o.bossLevels.join('/') + ', shortcut locked until its mini-boss falls');
}
console.log('PASS: every routed world opens through a corridor, rises along its boss roads and opens its shortcuts with its mini-bosses; counters come from quests.');

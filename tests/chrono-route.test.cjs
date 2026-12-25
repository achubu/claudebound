// Round 865: the Chronospire is routed like the other worlds (owner, the world pathing: a corridor to the first quest, enemies
// rising toward each boss, minimal backtracking). Its map is generated (chronoGraph), so this checks the map on many seeds and the
// objects placed along it on a few.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');

const r = run(`(() => {
  const res = [];
  for (let i = 1; i <= 24; i++) {
    const g = chronoGraph('route-test-' + i), R = g.roles, L = g.layout, pair = (a, b) => [a, b].sort().join('|');
    const only = k => Object.values(L[k].exits)[0];
    const lock = { [pair(...g.doors.A)]: 'breaker1', [pair(...g.doors.B)]: 'breaker2', [pair(R.boss1, only(R.boss1))]: 'mini1',
      [pair(R.boss2, only(R.boss2))]: 'mini2', [pair(R.boss, only(R.boss))]: 'breaker3' };
    for (const s of g.shortcuts) lock[pair(s.from, s.to)] = s.mini === 'mini1' ? 'boss1' : 'boss2';
    const done = new Set();
    const dist = (a, b) => { const d = { [a]: 0 }, q = [a]; for (let h = 0; h < q.length; h++) for (const t of Object.values(L[q[h]].exits)) { const l = lock[pair(q[h], t)]; if (t in d || (l && !done.has(l))) continue; d[t] = d[q[h]] + 1; q.push(t); } return d[b]; };
    let at = R.start, walk = 0;
    for (const step of ['breaker1', 'mini1', 'boss1', 'breaker2', 'mini2', 'boss2', 'breaker3', 'boss']) { walk += dist(at, R[step]); at = R[step]; done.add(step); }
    const lv = w => Object.keys(L).filter(k => g.wing[k] === w && k !== R.start && !Object.values(R).includes(k)).map(k => L[k].level);
    res.push({ rooms: Object.keys(L).length, walk, corridor: g.corridor, exits: g.corridor.map(k => Object.keys(L[k].exits).length),
      hubNext: Object.values(L[g.corridor[g.corridor.length - 1]].exits).includes(g.waypoint),
      G: lv('G'), A: lv('A'), B: lv('B'), m1: L[R.mini1].level, b1: L[R.boss1].level, m2: L[R.mini2].level, b2: L[R.boss2].level, b: L[R.boss].level,
      boss1Beside: dist(R.mini1, R.boss1), boss2Beside: dist(R.mini2, R.boss2) });
  }
  return res;
})()`);
let total = 0;
for (const [i, g] of r.entries()) {
  assert.equal(g.rooms, 54, 'seed ' + (i + 1) + ': 54 rooms');
  // a corridor of three rooms from the gate, no branches: the gate one door, the next two rooms two doors each, then the hub
  assert.equal(g.corridor.length, 3, 'three rooms of corridor');
  assert.deepEqual(g.exits, [1, 2, 2], 'seed ' + (i + 1) + ': the corridor has no side doors (' + g.exits + ')');
  assert(g.hubNext, 'the hub (the first waypoint) is the corridor\'s next room');
  // levels rise along the route: the Gate wing below wing A below wing B, no room above its wing's mini-boss
  assert(Math.max(...g.G) < Math.min(...g.A), 'Gate wing below wing A');
  assert(Math.max(...g.A) <= g.m1 && g.m1 < g.b1 && Math.max(...g.B) <= g.m2 && g.m2 < g.b2 && g.b2 < g.b, 'levels climb to each fight (' + JSON.stringify(g) + ')');
  assert(Math.min(...g.B) >= g.b1 - 1, 'wing B starts about where Boss room 1 left off');
  // each boss room is a few rooms from the mini-boss guarding its lock (Round 379 put it back across the world)
  assert(g.boss1Beside <= 6 && g.boss2Beside <= 6, 'each boss room near its mini-boss (' + g.boss1Beside + ', ' + g.boss2Beside + ')');
  assert(g.walk <= 70, 'seed ' + (i + 1) + ': the whole chain within 70 rooms\' walk (' + g.walk + ')');
  total += g.walk;
}
const mean = total / r.length;
assert(mean < 50, 'about 40 rooms\' walk for the chain on average, not Round 379\'s 120 (' + mean.toFixed(1) + ')');

// objects along the route, on the harness seed and two more
const o = run(`(() => {
  const out = [];
  for (const sd of [77, 5, 12]) {
    newGame(); state.seed = sd; configureRegion('chronospire'); chronoEnsure();
    const g = chronoMap, R = g.roles, P = routeOf('chronospire'), all = Object.keys(rooms);
    const kinds = k => roomObjects(k).map(x => x.kind || x.type);
    const reach = new Set([R.start]), q = [R.start];
    for (let h = 0; h < q.length; h++) for (const raw of Object.values(rooms[q[h]].exits)) { const t = typeof raw === 'string' ? raw : raw.to; if (!reach.has(t) && !(raw && raw.requires)) { reach.add(t); q.push(t); } }
    const npcs = all.filter(k => kinds(k).includes('npc')), T = questNpcTargets(), givers = questNpcRooms(), bossRooms = [R.boss1, R.boss2, R.boss];
    // the fight quests' givers stand before their fights; the species quest's (its creature may roam the corridor, where no giver
    // stands) within QUEST_NPC_REACH rooms of a room it roams (Round 663)
    const steps = from => { const d = { [from]: 0 }, q = [from]; for (let h = 0; h < q.length; h++) for (const raw of Object.values(rooms[q[h]].exits)) { const t = typeof raw === 'string' ? raw : raw.to; if (!(t in d)) { d[t] = d[q[h]] + 1; q.push(t); } } return d; };
    const ahead = QUEST_ORDER.every((q, i) => !T[q] || !T[q].length
      || (q === 'species' ? T[q].some(k => steps(givers[i])[k] <= QUEST_NPC_REACH) : routeIndex(givers[i]) < Math.min(...T[q].map(k => routeIndex(k)))));
    const inWings = givers.filter(k => g.wing[k] !== 'G').length;
    out.push({ sd, corridor: g.corridor.slice(1).map(kinds), start: kinds(R.start), hub: kinds(P.hub), vault: all.filter(k => kinds(k).includes('chronoVault')).map(k => g.wing[k]),
      breakers: worldRelayRooms().join() === [R.breaker1, R.breaker2, R.breaker3].join(), npcs: npcs.length, npcsReach: npcs.every(k => !bossRooms.includes(k)), ahead, inWings,
      plan: P.targets.join() === [R.mini1, R.boss1, R.mini2, R.boss2, R.boss].join() && P.corridor.length === 4 });
  }
  return out;
})()`);
for (const x of o) {
  assert(x.plan, 'seed ' + x.sd + ': the route plan is read off the map (five fights in play order, corridor and hub)');
  assert.deepEqual(x.corridor, [[], []], 'seed ' + x.sd + ': nothing stands in the corridor between the gate and the hub (' + JSON.stringify(x.corridor) + ')');
  assert.deepEqual(x.hub, ['nexus'], 'seed ' + x.sd + ': the hub holds the first waypoint');
  assert.deepEqual(x.vault, ['B'], 'seed ' + x.sd + ': the Chrono Vault (all three breakers) stands in the last wing');
  assert(x.breakers, 'the breakers stand where the map planned them');
  assert(x.npcs === 6 && x.npcsReach, 'seed ' + x.sd + ': six quest givers, none in a boss room');
  // (Round 865, owner: givers may stand in a sealed wing, so its quests are given there) each before the fight it is about
  assert(x.ahead, 'seed ' + x.sd + ': every quest giver stands before its target in play order');
  assert(x.inWings >= 1, 'seed ' + x.sd + ': some quests are given inside the wings');
}
console.log('chrono-route: ok (corridor of 3, levels rising by wing, chain walk ' + mean.toFixed(1) + ' rooms on average, objects along the route)');

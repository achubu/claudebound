'use strict';
// =====================================================================
// Round 377 (owner: "procedurally generate the Chronospire on the fly with the bare minimum of assets", a new layout
// once per journey). The room graph, names, levels and roles stay as tools/build_tile_world.py wrote them
// (TILE_WORLD_DATA.chronospire.layout); what is generated from the journey's seed (state.seed) is the inside of every
// room: its roads, squares and buildings.
//   Round 679: that first generator (its own room plans, walk mask, scenery and art) is retired. Every world, the Chronospire
//   included (theme 'clockwork', Round 673), is built by the shared generator below (genPlan / genWorld / paintChronoRoom).
//   What this file still does for the Chronospire alone is its room map (chronoGraph, chronoApplyGraph, chronoEnsure).
// A change of seed (a new journey, a loaded or imported save) rebuilds everything and drops the Chronospire entries of
// the caches that do not carry the seed (chronoFlushCaches).
// =====================================================================
const CHRONO_GEN_VERSION = 4; // (Round 865: the routed map)
const CG_COLS = 16, CG_ROWS = 10, CG_CELL = 50;
// Round 378: two more grounds, laid by smooth noise over the whole world's cells so they run on from room to room:
// beds of steam pipes, and chasms the roads cross like bridges (nothing stands on a chasm).
function chronoNoise(seed, tag, gx, gy, period) {
  const base = chronoHash(seed + ':' + tag);
  const v = (ix, iy) => { let h = base ^ Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const fx = gx / period, fy = gy / period, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  return (v(x0, y0) * (1 - sx) + v(x0 + 1, y0) * sx) * (1 - sy) + (v(x0, y0 + 1) * (1 - sx) + v(x0 + 1, y0 + 1) * sx) * sy;
}
function chronoTerrain(seed, key) {
  const [cx, cy] = GEN.world(key), memo = {};
  // (x, y) are this room's cells; one beyond each edge is the neighbour's, so shapes meet across the seam.
  const kind = (x, y) => { const k = x + ',' + y; if (k in memo) return memo[k]; const gx = cx * CG_COLS + x, gy = cy * CG_ROWS + y;
    return memo[k] = (GEN.hole ? GEN.hole(seed, gx, gy) : chronoNoise(seed, 'chasm', gx, gy, 6) > 0.66) ? 'chasm' : chronoNoise(seed, 'pipes', gx, gy, 7) > (GEN.bedCut || 0.56) ? 'pipes' : 'gears'; };
  return { kind, chasm: (x, y) => kind(x, y) === 'chasm', pipes: (x, y) => kind(x, y) === 'pipes' };
}

function chronoHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function chronoRng(str) { let a = chronoHash(str) || 1; return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function chronoSeed() { return typeof state !== 'undefined' && state && state.seed != null ? String(state.seed) : 'aethercede'; }

// =====================================================================
// Round 379 (owner: "per journey room map"; "boss rooms ... unlocked using a system of breakers ... and mini boss wins
// acquiring loot ... backtracking ... planned for in the initial generation"). The room map itself comes from the seed:
//   - a spanning tree over the 6x9 grid, cut at two edges into three wings: the Gate wing, wing A behind it and wing B
//     behind A. Those two edges are the sealed wing doors. A few extra doors make loops inside a wing.
//   - roles are placed for the order of play: Breaker 1 (Gate wing) opens wing A; the Clockwarden deep in A guards the lock of
//     Boss room 1, a dead end beside him; that boss frees Breaker 2 (beside it), which opens wing B; the Paradox Twin deep in B
//     guards Boss room 2, a dead end beside him; that boss frees Breaker 3 (beside it), which opens The Last Second, the far end
//     of B. Every lock's key lies in rooms open before it (checked). Round 865 (owner, the world pathing): three rooms of corridor
//     from the gate, steps placed ahead of each other, levels rising along the route, a shortcut after each mini-boss.
// The locks themselves are applied by assets/chrono-locks.js.
// =====================================================================
// Round 383 (owner: "the map is what's most stale, it's just a rectangle full of rectangular rooms"): 54 rooms on an
// 8x11 grid, so the world is an irregular shape with arms and gaps, not a full block.
const CHRONO_W = 8, CHRONO_H = 11, CHRONO_ROOMS = 54, CHRONO_LEVELS = [46, 54];
const CHRONO_CORRIDOR = 3; // Round 865: rooms of corridor from the gate before the first branch (the hub, the first waypoint, is the next)
const CHRONO_NAME_A = ['Brass', 'Hourglass', 'Pendulum', 'Gear', 'Cog', 'Tick', 'Escapement', 'Sundial', 'Clockwork', 'Mainspring', 'Chime', 'Copper', 'Second', 'Minute', 'Ratchet', 'Balance', 'Bronze', 'Orrery'];
const CHRONO_NAME_B = ['Stair', 'Gallery', 'Landing', 'Walk', 'Hall', 'Works', 'Loft', 'Bridge', 'Vault', 'Ring', 'Shaft', 'Spiral', 'Arcade', 'Court', 'Lift', 'Ledge', 'Chamber', 'Steps'];
const CHRONO_ROLE_NAMES = { start: 'Chronospire Gate', boss: 'The Last Second', mini1: 'Clockwarden\'s Loft', mini2: 'Paradox Stair', boss1: 'Mainspring Foundry', boss2: 'The Hollow Hour',
  breaker1: 'Gatehouse Breaker', breaker2: 'Foundry Breaker', breaker3: 'Paradox Breaker' };
function chronoGraphTry(seed) {
  const rnd = chronoRng(seed), K = (x, y) => x + ',' + y, xy = k => k.split(',').map(Number);
  // The world's shape: grown a room at a time from near the middle; a free cell touching few rooms is likelier, which makes arms and bays.
  const cells = new Set([K(2 + Math.floor(rnd() * (CHRONO_W - 4)), 3 + Math.floor(rnd() * (CHRONO_H - 6)))]);
  const around = k => { const [x, y] = xy(k); return [[1, 0, 'e'], [-1, 0, 'w'], [0, 1, 's'], [0, -1, 'n']].filter(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < CHRONO_W && y + dy < CHRONO_H).map(([dx, dy, d]) => [K(x + dx, y + dy), d]); };
  while (cells.size < CHRONO_ROOMS) {
    const edge = {}; for (const k of cells) for (const [t] of around(k)) if (!cells.has(t)) edge[t] = (edge[t] || 0) + 1;
    const list = Object.keys(edge).sort(), weight = list.map(t => edge[t] === 1 ? 3 : edge[t] === 2 ? 1.2 : 0.35); let r = rnd() * weight.reduce((a, b) => a + b, 0), i = 0;
    while (i < list.length - 1 && (r -= weight[i]) > 0) i++;
    cells.add(list[i]);
  }
  const near = k => around(k).filter(([t]) => cells.has(t)), all = [...cells].sort();
  const start = all[Math.floor(rnd() * all.length)], parent = { [start]: null }, order = [start], active = [start];
  while (active.length) { // a growing tree: mostly the newest room (corridors), sometimes any (branches)
    // Round 865 (owner, the world pathing): the first CHRONO_CORRIDOR rooms are one corridor from the gate, no branches
    if (order.length <= CHRONO_CORRIDOR) { const k = order[order.length - 1], open = near(k).filter(([t]) => !(t in parent)); if (!open.length) return null; const [t] = open[Math.floor(rnd() * open.length)]; parent[t] = k; order.push(t); if (order.length > CHRONO_CORRIDOR) { active.length = 0; active.push(t); } continue; }
    const i = rnd() < 0.62 ? active.length - 1 : Math.floor(rnd() * active.length), k = active[i], open = near(k).filter(([t]) => !(t in parent));
    if (!open.length) { active.splice(i, 1); continue; }
    const [t] = open[Math.floor(rnd() * open.length)]; parent[t] = k; order.push(t); active.push(t);
  }
  if (order.length !== cells.size) return null; // (Round 865: rooms walled off behind the corridor: grow another)
  const kids = {}, size = {}, depth = { [start]: 0 }; for (const k of order) { kids[k] = []; size[k] = 1; }
  for (const k of order) if (parent[k]) { kids[parent[k]].push(k); depth[k] = depth[parent[k]] + 1; }
  for (let i = order.length - 1; i > 0; i--) size[parent[order[i]]] += size[order[i]];
  const under = (k, top) => { for (let c = k; c; c = parent[c]) if (c === top) return true; return false; };
  const pick = list => list.length ? list[Math.floor(rnd() * list.length)] : null;
  const doorA = pick(order.filter(k => k !== start && size[k] >= 28 && size[k] <= 37)); if (!doorA) return null;
  const doorB = pick(order.filter(k => k !== doorA && under(k, doorA) && size[k] >= 12 && size[k] <= 18)); if (!doorB) return null;
  const wing = {}; for (const k of order) wing[k] = under(k, doorB) ? 'B' : under(k, doorA) ? 'A' : 'G';
  const leaf = k => !kids[k].length, roles = { start }, corridor = order.slice(0, CHRONO_CORRIDOR), taken = new Set([...corridor, doorA, doorB, parent[doorA], parent[doorB]]);
  const best = (w, score, ok = () => true) => { const c = order.filter(k => wing[k] === w && !taken.has(k) && ok(k)).sort((a, b) => score(b) - score(a) || (a < b ? -1 : 1))[0]; if (c) taken.add(c); return c || null; };
  // Round 865 (owner: "only minimal backtracking ... loop back onto a path to the next boss easily"): every step of the chain lies
  // ahead of the one before (Round 379 sent you back across the world twice). Tree distances:
  const anc = k => { const a = []; for (let c = k; c; c = parent[c]) a.push(c); return a; };
  const dist = (a, b) => { const A = anc(a), B = new Set(anc(b)), m = A.find(x => B.has(x)); return depth[a] + depth[b] - 2 * depth[m]; };
  const detour = (from, k, to) => dist(from, k) + dist(k, to) - dist(from, to);
  const hub = order[CHRONO_CORRIDOR];
  roles.breaker1 = best('G', k => -10 * detour(hub, k, doorA) + depth[k], k => k !== hub);   // passed on the way to wing A
  // a mini-boss and the dead end beside it (the boss room his lock guards), chosen together: deep in the wing, the pair close
  const pairUp = (w, lean) => { let top = null;
    for (const m of order) if (wing[m] === w && !taken.has(m)) for (const b of order) if (b !== m && wing[b] === w && !taken.has(b) && leaf(b)) {
      const sc = depth[m] + lean(m) - 3 * Math.max(0, dist(m, b) - 2); if (!top || sc > top[0] || sc === top[0] && m + b < top[1] + top[2]) top = [sc, m, b]; }
    if (!top) return [null, null]; taken.add(top[1]); taken.add(top[2]); return [top[1], top[2]]; };
  [roles.mini1, roles.boss1] = pairUp('A', k => -1.5 * dist(k, parent[doorB]));              // the Clockwarden deep in wing A, toward wing B's door
  roles.breaker2 = best('A', k => -10 * detour(roles.boss1, k, doorB) - dist(roles.boss1, k)); // on the way from it to wing B
  [roles.mini2, roles.boss2] = pairUp('B', () => 0);                                         // the Paradox Twin deep in wing B
  roles.boss = best('B', k => dist(doorB, k) - dist(roles.boss2, k) / 2, leaf);             // The Last Second: the end of the line
  roles.breaker3 = best('B', k => -10 * detour(roles.boss2, k, roles.boss) - dist(roles.boss2, k));
  if (Object.values(roles).some(v => !v)) return null;
  const edges = order.filter(k => parent[k]).map(k => [parent[k], k]), dead = new Set([roles.boss, roles.boss1, roles.boss2]), has = new Set(edges.map(e => e.slice().sort().join('|')));
  const shut = new Set([...dead, ...corridor]); // (no loop into the corridor from the gate: one way in to the first quest)
  const loops = []; for (const k of order) for (const [t] of near(k)) if (k < t && wing[k] === wing[t] && !shut.has(k) && !shut.has(t) && !has.has([k, t].sort().join('|'))) loops.push([k, t]);
  for (let n = 0; n < 7 && loops.length; n++) edges.push(loops.splice(Math.floor(rnd() * loops.length), 1)[0]);
  // Round 865 (owner: loops "requiring a mini boss defeat"): after each mini-boss, one more door within its wing, near it, the one
  // that saves the most walking from the boss room beside it on to what comes next (wing B's door, then the last door); locked ('route:<mini-boss room>') until that mini-boss falls (chrono-locks.js)
  const shortcuts = [];
  const goal = { mini1: parent[doorB], mini2: roles.boss };  // (after the boss room beside it: on to wing B's door, then the last door)
  for (const [m, after] of [['mini1', 'boss1'], ['mini2', 'boss2']]) {
    const nb = {}; for (const k of order) nb[k] = []; for (const [a, b] of edges) { nb[a].push(b); nb[b].push(a); }
    const gd = from => { const d = { [from]: 0 }, q = [from]; for (let h = 0; h < q.length; h++) for (const t of nb[q[h]]) if (!(t in d)) { d[t] = d[q[h]] + 1; q.push(t); } return d; };
    const dm = gd(roles[m]), da = gd(roles[after]), dx = gd(goal[m]), have = new Set(edges.map(e => e.slice().sort().join('|')));
    let pick = null;
    for (const u of order.filter(k => dm[k] <= 2 && wing[k] === wing[roles[m]] && !shut.has(k))) for (const [v] of near(u)) {
      if (wing[v] !== wing[u] || shut.has(v) || have.has([u, v].sort().join('|'))) continue;
      const gain = da[goal[m]] - (da[u] + 1 + dx[v]); if (gain >= 2 && (!pick || gain > pick.gain)) pick = { from: u, to: v, mini: m, gain };
    }
    if (pick) { edges.push([pick.from, pick.to]); shortcuts.push(pick); }
  }
  const layout = {}, used = new Set(), roleOf = {}; for (const [r, k] of Object.entries(roles)) roleOf[k] = r;
  // Levels climb in the order of play (Round 865: along the route, as in the routed worlds): in each wing a room's level rises with
  // how far it lies from the wing's door toward the wing's mini-boss (the Gate wing: toward wing A's door), and no room in a wing
  // tops its mini-boss; each boss room is one above its mini-boss, The Last Second the top.
  const [lo, top] = CHRONO_LEVELS, level = {};
  const band = { G: [start, parent[doorA], lo, lo + 1], A: [doorA, roles.mini1, lo + 2, lo + 4], B: [doorB, roles.mini2, lo + 5, lo + 6] };
  for (const k of order) { const [e, goal, a, z] = band[wing[k]], span = Math.max(1, dist(e, goal)); level[k] = Math.min(z, a + Math.round((z - a) * Math.min(1, dist(e, k) / span))); }
  level[roles.mini1] = lo + 4; level[roles.boss1] = lo + 5; level[roles.mini2] = lo + 6; level[roles.boss2] = top - 1; level[roles.boss] = top;
  for (const k of order) {
    const h = chronoHash(seed + ':name:' + k); let name = CHRONO_ROLE_NAMES[roleOf[k]], i = 0;
    while (!name || used.has(name)) { name = CHRONO_NAME_A[(h + i * 7) % CHRONO_NAME_A.length] + ' ' + CHRONO_NAME_B[(Math.floor(h / 31) + i * 11) % CHRONO_NAME_B.length]; i++; }
    used.add(name);
    layout[k] = { name, exits: {}, world: xy(k), wing: wing[k], ...(k === start ? {} : { level: level[k], zone: Math.min(8, level[k] - lo + 1) }) };
  }
  for (const [a, b] of edges) { const d = near(a).find(([t]) => t === b)[1]; layout[a].exits[d] = b; layout[b].exits[{ n: 's', s: 'n', e: 'w', w: 'e' }[d]] = a; }
  // The first Nexus Waypoint: an ordinary Gate-wing room exactly three rooms' walk from the gate (loops counted).
  const walk = { [start]: 0 }, wq = [start]; while (wq.length) { const k = wq.shift(); for (const t of Object.values(layout[k].exits)) if (!(t in walk) && wing[t] === 'G') { walk[t] = walk[k] + 1; wq.push(t); } }
  const way = order.filter(k => wing[k] === 'G' && !taken.has(k) && walk[k] === 3).sort((a, b) => Object.keys(layout[b].exits).length - Object.keys(layout[a].exits).length || (a < b ? -1 : 1))[0];
  if (!way) return null;
  return { layout, roles, wing, waypoint: way, corridor, shortcuts, doors: { A: [parent[doorA], doorA], B: [parent[doorB], doorB] } };
}
function chronoGraph(seed) {
  for (let i = 0; i < 400; i++) { const g = chronoGraphTry(seed + ':graph:' + i); if (g && chronoGraphSolvable(g)) return g; }
  throw new Error('no Chronospire map for seed ' + seed);
}
// Play the locks in order from the gate: every key must lie in rooms already open. Returns the order of steps, or null.
function chronoGraphSolvable(g) {
  const R = g.roles, lockOf = {}; // room pair -> the step that opens it
  const pair = (a, b) => [a, b].sort().join('|');
  lockOf[pair(...g.doors.A)] = 'breaker1'; lockOf[pair(...g.doors.B)] = 'breaker2';
  const only = k => Object.values(g.layout[k].exits)[0];
  if ([R.boss, R.boss1, R.boss2].some(k => Object.keys(g.layout[k].exits).length !== 1)) return null;
  lockOf[pair(R.boss1, only(R.boss1))] = 'mini1'; lockOf[pair(R.boss2, only(R.boss2))] = 'mini2'; lockOf[pair(R.boss, only(R.boss))] = 'breaker3';
  const needs = { breaker2: 'boss1', breaker3: 'boss2' }, done = new Set(), steps = [];
  for (let round = 0; round < 12; round++) {
    const seen = new Set([R.start]), q = [R.start];
    while (q.length) { const k = q.shift(); for (const t of Object.values(g.layout[k].exits)) { const l = lockOf[pair(k, t)]; if (seen.has(t) || (l && !done.has(l))) continue; seen.add(t); q.push(t); } }
    const next = ['breaker1', 'mini1', 'boss1', 'breaker2', 'mini2', 'boss2', 'breaker3', 'boss'].find(r => !done.has(r) && seen.has(R[r]) && (!needs[r] || done.has(needs[r])));
    if (!next) return null;
    done.add(next); steps.push(next); if (next === 'boss') return steps.join('>') === 'breaker1>mini1>boss1>breaker2>mini2>boss2>breaker3>boss' ? steps : null;
  }
  return null;
}

// The first of the two cells a door takes on its edge: rows 3-5 on a side wall, columns 5-10 on the top or bottom
// (clear of the HUD panel in the top-left corner and the minimap in the bottom-right).
function chronoDoorCell(seed, key, dir) {
  const to = GEN.exits(key)[dir], pair = [key, to].sort().join('|');
  // Round 393 (owner: "just go to straight roads, 90 degree angle corners ... don't have any odd shapes"): in a grid theme
  // every east-west street in a row of rooms runs at one height and every north-south street in a column at one place,
  // so the streets cross each room in straight lines and meet at plain crossings, with no jogs.
  const [wx, wy] = GEN.world(key), r = GEN.grid ? chronoRng(seed + ':line:' + (dir === 'e' || dir === 'w' ? 'row' + wy : 'col' + wx))() : chronoRng(seed + ':door:' + pair)();
  return dir === 'e' || dir === 'w' ? 3 + Math.floor(r * 3) : 5 + Math.floor(r * 6);
}
function chronoLandingRooms() { if (GEN.landing) return GEN.landing(); // the first room, the waypoint rooms, and every boss and mini-boss room (its enemy stands at the middle)
  const R = TILE_WORLD_DATA.chronospire.roles, out = [R.start], nx = typeof NEXUS_POINTS !== 'undefined' && NEXUS_POINTS.chronospire;
  for (const k of [R.boss, R.boss1, R.boss2, R.mini1, R.mini2].concat(nx ? [nx.start, nx.mid, nx.arrival] : [])) if (k && !out.includes(k)) out.push(k);
  return out;
}
// Round 379: put a generated map into the game's tables (the room table in place, as tile-worlds.js does at load).
let chronoMap = null, chronoApplying = false;
function chronoApplyGraph(g) {
  const d = TILE_WORLD_DATA.chronospire, swap = (target, src) => { for (const k of Object.keys(target)) delete target[k]; Object.assign(target, src); };
  swap(d.layout, g.layout); swap(d.roles, g.roles); chronoMap = g;
  // Every room is 'planned' (the painter, the loose crossings and the preloader ask), though none uses a tile painting.
  swap(d.plan, Object.fromEntries(Object.keys(g.layout).map(k => [k, ['gen/floor', 0, 0]])));
  swap(CHRONO_ROOM_DATA, tileWorldRooms('chronospire', TILE_WORLD_ROLES.chronospire));
  const stops = tileWorldStops('chronospire'), T = TILE_REGIONS.chronospire;
  T.rooms = CHRONO_ROOM_DATA; T.start = d.roles.start; T.stops = stops; T.chests = tileWorldChests('chronospire', stops);
  WORLD_BOSS_ROOMS.chronospire = [d.roles.boss, TILE_WORLD_ROLES.chronospire.boss];
  QUIET_ROOMS.chronospire = stops.quiet;
  const waypoints = typeof FIRST_WAYPOINT_ROOMS !== 'undefined';
  if (waypoints) FIRST_WAYPOINT_ROOMS.chronospire = g.waypoint;
  NEXUS_POINTS.chronospire = waypoints ? { start: g.waypoint, arrival: d.roles.start, mid: stops.mid } : { start: d.roles.start, mid: stops.mid };
  const drop = o => { if (o && typeof o === 'object') for (const k of Object.keys(o)) if (k.indexOf('chronospire') >= 0) delete o[k]; };
  if (typeof regionDistanceCache !== 'undefined') drop(regionDistanceCache);
  if (typeof cardsmithRoomCache !== 'undefined') drop(cardsmithRoomCache);
  if (typeof quietItemRoomCache !== 'undefined') drop(quietItemRoomCache);
  if (typeof relayRoomCache !== 'undefined') drop(relayRoomCache);
  if (typeof merchantCache !== 'undefined') drop(merchantCache);
  if (typeof extraChestCache !== 'undefined') drop(extraChestCache);
}
// =====================================================================
// Round 383 (owner: "keep the roads the same but maybe add complexity to them, maybe add diagonals"). A room's floor is
// still straight-edged road, now drawn from shapes on a 32x20 grid of 25px cells:
//   - a stub 100px wide in from each door, then a road to the hub in three legs: straight on, a 45-degree diagonal, and
//     straight again (how far it runs before turning differs from road to road);
//   - an eight-sided hub (an arena in boss rooms, a court where the game drops you in or at a dead end);
//   - sometimes a narrower second road between two door roads that by-passes the hub and leaves an island, and a
//     dead-end spur with a small yard;
//   - eight-sided squares for objects, joined to the nearest road.
// plan.shapes lists them in room pixels for the painter; plan.floor is the same shapes on the grid (a cell is floor when
// its centre lies inside one), which fills the walk mask.
// =====================================================================
const FG_COLS = 32, FG_ROWS = 20, FG_CELL = 25;
function chronoRoomPlan(seed, key, opts) {
  GEN.seedNow = seed; // (Round 449: a theme's alley() reads the seed its plan is for)
  const lay = { exits: GEN.exits(key) }, rnd = chronoRng(seed + ':room:' + key);
  // Round 396: `main` marks the cells of main roads (and their squares); a theme's alleys are floor but not main.
  const floor = new Uint8Array(FG_COLS * FG_ROWS), main = new Uint8Array(FG_COLS * FG_ROWS), shapes = []; let MAIN = 1;
  const at = (x, y) => x >= 0 && y >= 0 && x < FG_COLS && y < FG_ROWS && floor[y * FG_COLS + x] === 1;
  // Shapes are in fine-cell units; every shape but a door stub keeps two cells from the room's edge.
  const clampX = (x, r) => Math.max(2 + r, Math.min(FG_COLS - 2 - r, x)), clampY = (y, r) => Math.max(2 + r, Math.min(FG_ROWS - 2 - r, y));
  const each = (x0, y0, x1, y1, f) => { for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(FG_ROWS - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(FG_COLS - 1, Math.ceil(x1)); x++) if (f(x + 0.5, y + 0.5)) { floor[y * FG_COLS + x] = 1; if (MAIN) main[y * FG_COLS + x] = 1; }; };
  const octagon = (cx, cy, rx, ry = rx) => { // a rectangle with its corners cut at 45 degrees
    cx = Math.round(clampX(cx, rx)); cy = Math.round(clampY(cy, ry)); const cut = GEN.square ? 0 : Math.min(rx, ry) * 0.6; // a square theme's hubs are plain boxes
    each(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => Math.abs(x - cx) <= rx && Math.abs(y - cy) <= ry && Math.abs(x - cx) + Math.abs(y - cy) <= rx + ry - cut);
    const P = [[-rx + cut, -ry], [rx - cut, -ry], [rx, -ry + cut], [rx, ry - cut], [rx - cut, ry], [-rx + cut, ry], [-rx, ry - cut], [-rx, -ry + cut]];
    shapes.push({ t: 'poly', main: !!MAIN, pts: P.map(([x, y]) => [(cx + x) * FG_CELL, (cy + y) * FG_CELL]) });
    return [cx, cy];
  };
  const seg = (a, b, r) => each(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r, (x, y) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0;
    return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) <= r; });
  // From a to b in three legs: `run` cells straight along `axis` ('x' or 'y'), a 45-degree diagonal, then straight to b.
  const road = (a, b, axis, run, w) => {
    const r = w / 2, pts = [a], sx = Math.sign(b[0] - a[0]) || 1, sy = Math.sign(b[1] - a[1]) || 1;
    const p1 = axis === 'x' ? [clampX(a[0] + sx * Math.min(run, Math.abs(b[0] - a[0])), r), a[1]] : [a[0], clampY(a[1] + sy * Math.min(run, Math.abs(b[1] - a[1])), r)];
    const m = Math.min(Math.abs(b[0] - p1[0]), Math.abs(b[1] - p1[1])), p2 = [p1[0] + Math.sign(b[0] - p1[0]) * m, p1[1] + Math.sign(b[1] - p1[1]) * m];
    for (const p of [p1, p2, b]) { const q = pts[pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01) pts.push(p); }
    for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], r);
    shapes.push({ t: 'road', main: !!MAIN, w: w * FG_CELL, pts: pts.map(([x, y]) => [x * FG_CELL, y * FG_CELL]) });
    return pts;
  };
  const rect = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { floor[y * FG_COLS + x] = 1; if (MAIN) main[y * FG_COLS + x] = 1; } shapes.push({ t: 'rect', main: !!MAIN, x: x0 * FG_CELL, y: y0 * FG_CELL, w: (x1 - x0) * FG_CELL, h: (y1 - y0) * FG_CELL }); };
  const along = (pts, f) => { // the point a fraction f of the way along a road
    const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])); let d = f * len.reduce((a, b) => a + b, 0);
    for (let i = 0; i < len.length; i++) { if (d <= len[i] || i === len.length - 1) { const t = len[i] ? Math.min(1, d / len[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; } d -= len[i]; }
    return pts[0];
  };
  // The hub. Rooms the game drops you into at the room's middle (the first room, the waypoint rooms, boss and mini-boss
  // rooms) have it there.
  const landing = chronoLandingRooms().includes(key), boss = GEN.bossRooms().includes(key);
  const dirs = Object.keys(lay.exits).filter(d => d.length === 1).sort();
  // A theme with `grid` (the city: owner, "unnatural looking road paths"): streets run straight from each door and meet at
  // right angles; the crossing lines up with the doors (the north and south doors set its column, east and west its row),
  // so a street through a room is one straight road. No by-pass loops or spurs.
  const doorAt = d => chronoDoorCell(seed, key, d) * 2 + 2, mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const gx = dirs.filter(d => d === 'n' || d === 's').map(doorAt), gy = dirs.filter(d => d === 'e' || d === 'w').map(doorAt);
  // Round 393 (owner: "don't have any odd shapes"): in a grid theme a boss room's square and a landing room's court are
  // centred on the crossing itself, wide enough to take in the room's middle (where the game sets you down and the boss
  // stands), so every edge is a whole road-width or more from the road edges beside it: no small steps.
  const lineX = gx.length ? Math.round(mean(gx)) : 16, lineY = gy.length ? Math.round(mean(gy)) : 12;
  // A court either is the road (2 cells each way) or stands out from it by 2 cells or more, and keeps 4 cells from the room's edges.
  const reach = (d, room) => { const v = Math.min(d ? Math.max(4, d + 2) : 2, room); return v < 4 ? 2 : v; };
  const hub = GEN.grid && boss ? octagon(lineX, lineY, Math.min(7, lineX - 4, FG_COLS - 4 - lineX), Math.min(4.5, lineY - 4, FG_ROWS - 4 - lineY))
    : GEN.grid && landing && !GEN.topdown ? octagon(lineX, lineY, reach(Math.abs(lineX - 16), Math.min(lineX - 4, FG_COLS - 4 - lineX)), reach(Math.abs(lineY - 12), Math.min(lineY - 4, FG_ROWS - 4 - lineY)))
    : boss ? octagon(16, 12, 7, 4.5) : landing && !GEN.grid ? octagon(16, 12, 4)
    : GEN.grid ? ((MAIN = dirs.length === 1 || dirs.some(d => !GEN.alley || !GEN.alley(key, d)) ? 1 : 0), (GEN.alley ? (() => { // Round 417 (owner: "whatever happened with the road here is no good"): a crossing is exactly as wide as the roads that meet
      // in it (it was a main road's 100px square on a 50px alley, and a 200px court at a dead end), so no bump sticks out
      const hw = d => GEN.alley(key, d) ? 1 : 2, ns = dirs.filter(d => d === 'n' || d === 's').map(hw), ew = dirs.filter(d => d === 'e' || d === 'w').map(hw);
      const rx = ns.length ? Math.max(...ns) : Math.max(...ew), ry = ew.length ? Math.max(...ew) : Math.max(...ns);
      return octagon(gx.length ? Math.round(mean(gx)) : 9 + Math.floor(rnd() * 15), gy.length ? Math.round(mean(gy)) : 6 + Math.floor(rnd() * 8), rx, ry); })()
      : octagon(gx.length ? Math.round(mean(gx)) : 9 + Math.floor(rnd() * 15), gy.length ? Math.round(mean(gy)) : 6 + Math.floor(rnd() * 8), dirs.length === 1 ? 4 : MAIN ? 2 : 1)))
    : octagon(9 + Math.floor(rnd() * 15), 6 + Math.floor(rnd() * 8), dirs.length === 1 ? 4 : 3);
  const roads = [];
  // Round 396 (owner: "lets preview that" / "you can begin"): a theme with `alley` has a hierarchy of streets: main roads
  // on a few row and column lines across the whole city, and every other door a narrow alley (2 cells, 50px), so the
  // blocks between main roads are big enough for big buildings.
  for (const d of dirs) {
    const c = chronoDoorCell(seed, key, d) * 2, al = GEN.alley && GEN.alley(key, d), o = al ? 1 : 0; let from, axis; MAIN = al ? 0 : 1;
    if (d === 'w') { rect(0, c + o, 4, c + 4 - o); from = [4, c + 2]; axis = 'x'; } else if (d === 'e') { rect(FG_COLS - 4, c + o, FG_COLS, c + 4 - o); from = [FG_COLS - 4, c + 2]; axis = 'x'; }
    else if (d === 'n') { rect(c + o, 0, c + 4 - o, 4); from = [c + 2, 4]; axis = 'y'; } else { rect(c + o, FG_ROWS - 4, c + 4 - o, FG_ROWS); from = [c + 2, FG_ROWS - 4]; axis = 'y'; }
    const span = Math.abs(axis === 'x' ? hub[0] - from[0] : hub[1] - from[1]);
    roads.push(road(from, hub, axis, GEN.grid ? span : Math.max(1, Math.floor(rnd() * Math.max(1, span - 2))), al ? 2 : 4));
  }
  MAIN = 0;
  // A narrower second road between two of the door roads, by-passing the hub: an island between them.
  if (!GEN.grid && roads.length >= 2 && rnd() < 0.6) {
    const i = Math.floor(rnd() * roads.length), k = (i + 1 + Math.floor(rnd() * (roads.length - 1))) % roads.length;
    const a = along(roads[i], 0.25 + rnd() * 0.2).map(Math.round), b = along(roads[k], 0.25 + rnd() * 0.2).map(Math.round);
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 7) road(a, b, rnd() < 0.5 ? 'x' : 'y', 1 + Math.floor(rnd() * 4), 3);
  }
  // A dead-end spur with a small yard.
  if (!GEN.grid && !boss && rnd() < 0.55) { const end = [Math.round(clampX(4 + rnd() * (FG_COLS - 8), 3)), Math.round(clampY(4 + rnd() * (FG_ROWS - 8), 3))];
    if (Math.hypot(end[0] - hub[0], end[1] - hub[1]) > 7) { road(hub, end, rnd() < 0.5 ? 'x' : 'y', 2 + Math.floor(rnd() * 4), 3); octagon(end[0], end[1], 2.5); } }
  // Squares for objects: eight-sided, 125px across, a cell clear of every road and joined to the nearest one; never
  // under the HUD panel or the minimap. A crowded room uses its hub.
  if (opts && opts.roadsOnly) return { key, floor, main, shapes };
  if (GEN.worldLots) { // Round 399: the squares for objects are street-front lots of the city's plan (genWorld)
    const street = floor.slice(), mine = genWorld(seed).plazas[key] || []; MAIN = 0;
    for (const q of mine) { rect(q.x0, q.y0, q.x1, q.y1); shapes[shapes.length - 1].pave = true; }
    // Round 445: an object stands toward the back of its square (50px from the wall behind it), not at the square's middle:
    // a square that reaches out over the sidewalk put its object nearer the street, where walking past could open it
    const pl = mine.map(q => { const mx = (q.x0 + q.x1) / 2 * FG_CELL, my = (q.y0 + q.y1) / 2 * FG_CELL;
      // Round 697: where a theme asks for it (squareFit), the spot leaves room inside the square for the biggest object's picture
      // (CITY_ITEM_PX: the merchant, 96px; its picture stands 0.8 of its width above the spot and 0.22 below) with the 5px gap
      const BIG = Math.max(...Object.values(CITY_ITEM_PX)), up = Math.ceil(BIG * 0.8) + CITY_ITEM_GAP + 2, down = Math.ceil(BIG * 0.22) + CITY_ITEM_GAP + 2, half = BIG / 2 + CITY_ITEM_GAP + 2;
      if (GEN.squareFit) { const spot = q.back === 'n' ? [mx, q.y0 * FG_CELL + up] : q.back === 's' ? [mx, q.y1 * FG_CELL - down] : q.back === 'w' ? [q.x0 * FG_CELL + half, my + (up - down) / 2] : q.back === 'e' ? [q.x1 * FG_CELL - half, my + (up - down) / 2] : [mx, my + (up - down) / 2];
        return typeof screenCovered === 'function' && [[0, 0], [-30, -30], [30, -30], [-30, 30], [30, 30]].some(([dx, dy]) => screenCovered(spot[0] + dx, spot[1] + dy)) ? [mx, my + (up - down) / 2] : spot; }
      const spot = q.back === 'n' ? [mx, q.y0 * FG_CELL + 50 - 22] : q.back === 's' ? [mx, q.y1 * FG_CELL - 30 - 22] : q.back === 'w' ? [q.x0 * FG_CELL + 50, my - 22] : q.back === 'e' ? [q.x1 * FG_CELL - 50, my - 22] : [mx, my - 22];
      // (Round 447) the square's middle was checked against the HUD panel and the minimap; the spot at its back must be clear of them too
      return typeof screenCovered === 'function' && [[0, 0], [-30, -30], [30, -30], [-30, 30], [30, 30]].some(([dx, dy]) => screenCovered(spot[0] + dx, spot[1] + dy)) ? [mx, my - 22] : spot; });
    if (!pl.length) pl.push([hub[0] * FG_CELL, hub[1] * FG_CELL - 22]);
    return { key, floor, shapes, inlays: [], hub: [hub[0] * FG_CELL, hub[1] * FG_CELL - 22], plazas: pl, props: null, main, street };
  }
  const street = floor.slice(); // Round 397: the streets alone, before the squares for objects (buildings may stand closer to a square)
  const plazas = [], PR = 2.5;
  for (let n = 0; n < 2; n++) {
    // Chebyshev distance from every cell to the nearest floor cell, and which floor cell that is (one sweep, not a search per candidate).
    const N = FG_COLS * FG_ROWS, dd = new Int16Array(N).fill(-1), nearOf = new Int32Array(N), bq = [];
    for (let i = 0; i < N; i++) if (floor[i]) { dd[i] = 0; nearOf[i] = i; bq.push(i); }
    for (let h = 0; h < bq.length; h++) { const i = bq[h], x = i % FG_COLS, y = (i - x) / FG_COLS;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const nx = x + ox, ny = y + oy; if (nx < 0 || ny < 0 || nx >= FG_COLS || ny >= FG_ROWS) continue; const j = ny * FG_COLS + nx; if (dd[j] < 0) { dd[j] = dd[i] + 1; nearOf[j] = nearOf[i]; bq.push(j); } } }
    const cand = [];
    for (let py = 2 + PR; py <= FG_ROWS - 2 - PR; py++) for (let px = 2 + PR; px <= FG_COLS - 2 - PR; px++) {
      const x = px * FG_CELL, y = py * FG_CELL - 22;
      if (typeof screenCovered === 'function' && [[0, 0], [-40, -40], [40, -40], [-40, 40], [40, 40]].some(([dx, dy]) => screenCovered(x + dx, y + dy))) continue;
      if (plazas.some(p => Math.hypot(p.px - px, p.py - py) < 8)) continue;
      const ci = Math.floor(py) * FG_COLS + Math.floor(px); if (dd[ci] < 0) continue; const ni = nearOf[ci], near = [ni % FG_COLS + 0.5, Math.floor(ni / FG_COLS) + 0.5], best = Math.max(Math.abs(near[0] - px), Math.abs(near[1] - py));
      if (best < PR + 1.2 || best > PR + 6) continue;
      cand.push({ px, py, x, y, near, s: rnd() });
    }
    if (!cand.length) break;
    const c = cand.sort((a, b) => a.s - b.s)[0]; plazas.push(c);
    const s0 = shapes.length; road([c.px, c.py], [Math.floor(c.near[0]) + 0.5, Math.floor(c.near[1]) + 0.5], Math.abs(c.near[0] - c.px) > Math.abs(c.near[1] - c.py) ? 'x' : 'y', 99, 3); octagon(c.px, c.py, PR);
    if (GEN.pavement) for (let i = s0; i < shapes.length; i++) shapes[i].pave = true; // the city's squares are paved, not road
  }
  if (!plazas.length) plazas.push({ px: hub[0], py: hub[1], x: hub[0] * FG_CELL, y: hub[1] * FG_CELL - 22 });
  // Round 386 (owner: the round inlays "are too large or placed incorrectly"): an inlay only in a court, an arena or a
  // dead end's hub, sized to sit well inside that eight-sided shape (its flat sides are 100px from the middle; an arena's 112px).
  const courts = []; if (GEN.inlays.length && (boss || landing || dirs.length === 1)) courts.push([hub[0] * FG_CELL, hub[1] * FG_CELL, boss ? 150 : 130]);
  return { key, floor, shapes, inlays: courts.map(([x, y, size], i) => ({ name: GEN.inlays[(chronoHash(seed + ':inlay:' + key) + i) % GEN.inlays.length], x, y, size })),
    hub: [hub[0] * FG_CELL, hub[1] * FG_CELL - 22], plazas: plazas.map(p => [p.x, p.y]), props: null, main: GEN.alley ? main : null, street: GEN.alley ? street : null };
}
// =====================================================================
// Round 385 (owner: "the roads look great but the scenery looks like randomly dropped graphics ... any procedural
// technique we can use to create a better looking cityscape?"; "lets use all the techniques"). Scenery follows the
// streets now:
//   1. Districts: smooth noise over the world's rooms zones them into a clock-tower quarter, a foundry quarter, a
//      residential quarter and ruins; a room builds from its own quarter's buildings (a few strays from elsewhere).
//   2. One landmark: the room's largest piece stands in the middle of its biggest stretch of open ground.
//   3. Street-front lots: buildings stand in rows along the roads, each a short setback from the kerb with an even
//      gap to the next, the far side of a street first (their fronts face it), then the other sides.
//   4. Yards: each building stands on cobbled paving that runs to the road, so neighbours' yards join into pavement.
//   5. Street furniture: lamps along the kerbs at regular spacing, a bench or bollards by the squares.
//   6. Back lots: crates, scrap, pipes and barrels behind the rows, thinning with distance from the road.
// Nothing is drawn over a road or a square (the hero walks there), and nothing stands in a chasm.
// =====================================================================
// =====================================================================
// Round 387 (owner: "can we begin making neon aftermath more like chronospire? i want the city to look nearly the same but
// be procedurally generated like chronospire"). The generator is no longer the Chronospire's alone: everything that
// differs between worlds is a theme (GEN_THEMES): where a room's exits and roles come from, where the room sits in the
// world, its art folder and textures, its districts and their buildings, its kerb colours. GEN is the theme in use
// (the Chronospire's unless genWith() says otherwise).
// =====================================================================
const CITY_DISTRICTS = {
  market: { 'noodle-bar': [420, 373], arcade: [369, 420], 'pawn-shop': [400, 420], 'capsule-hotel': [339, 420], 'neon-tower': [324, 420], 'corner-store': [381, 420], 'ramen-stall': [420, 408], 'repair-shop': [372, 420], 'tattoo-parlour': [350, 420], cinema: [408, 420] , 'laundromat': [345, 420], 'pharmacy': [345, 420], 'karaoke-bar': [340, 420], 'food-court': [406, 420]},
  homes: { tenement: [350, 420], 'garden-block': [405, 420], 'container-home': [290, 420], 'clinic-block': [321, 420], apartment: [330, 420], 'scrap-shop': [420, 387], 'ac-tower': [241, 420], 'scrap-shack': [413, 420], 'courtyard-block': [420, 350], 'collapsed-block': [393, 420], 'walkup-flats': [361, 420], 'boarding-house': [347, 420], 'shanty-block': [341, 420] },
  tech: { 'server-block': [420, 388], substation: [420, 279], 'parking-garage': [420, 361], 'relay-hut': [253, 420], 'coolant-tower': [271, 420], 'drone-hangar': [420, 382], 'battery-depot': [420, 328], 'conveyor-factory': [400, 420] , 'data-relay': [304, 420], 'robotics-workshop': [366, 420]},
  garden: { pagoda: [344, 420], 'shrine-gate': [383, 420], 'tea-house': [420, 342], 'lantern-court': [420, 354], 'bell-pavilion': [420, 389], greenhouse: [420, 409], 'bridge-house': [420, 409], 'tea-terrace': [420, 329] , 'bathhouse': [420, 318], 'temple-hall': [420, 314]}
};
const GEN_THEMES = {
  city: { id: 'city', art: 'assets/environment/city-gen/', version: () => '817' /* Round 817: holes filled (Round 543: landmarks at a higher resolution) */,
    squareCells: 5, squareFit: true /* Round 697 (Codex's review, owner: "let's try it in neon city first"): 125px squares, each object's spot set so the biggest object's picture stands inside its square; objects had outgrown the 100px squares since Round 473 and were pushed elsewhere */,
    landmarkPx: { billboard: 256, fountain: 256, 'holo-beam': 407, 'holo-stage': 495, hovercar: 256, mech: 461, metro: 256, pylon: 155, sculpture: 512 } /* Round 543: the landmark pictures' widths: never drawn wider than half (the room canvas is 2x) */,
    exits: key => { const r = typeof CITY_ROOMS !== 'undefined' && CITY_ROOMS[key]; if (!r) return null; const out = {}; for (const [d, v] of Object.entries(r.exits)) if (d.length === 1) out[d] = typeof v === 'string' ? v : v.to; return out; },
    world: key => { const [x, y] = key.split(',').map(Number); return [x, y - 4]; },
    bossRooms: () => Object.keys(CITY_ROOMS).filter(k => CITY_ROOMS[k].enemy && enemies[CITY_ROOMS[k].enemy[0]] && enemies[CITY_ROOMS[k].enemy[0]].boss),
    landing: () => { const nx = typeof NEXUS_POINTS !== 'undefined' && NEXUS_POINTS.city, out = ['0,5', ...GEN_THEMES.city.bossRooms()]; for (const k of nx ? [nx.start, nx.mid, nx.arrival] : []) if (k && !out.includes(k)) out.push(k); return out; },
    districtNames: ['market', 'homes', 'tech', 'garden'], districts: CITY_DISTRICTS,
    landmarks: { market: { arcade: [369, 420], 'neon-tower': [324, 420] }, homes: { tenement: [350, 420], apartment: [330, 420] }, tech: { 'relay-hut': [253, 420], 'server-block': [420, 388] }, garden: { pagoda: [344, 420], 'lantern-court': [420, 354] } },
    furniture: { lamp: [89, 200], bench: [173, 200], bollard: [156, 200] }, rename: { bollard: 'vending' },
    clutter: { car: [220, 141], dumpsters: [220, 143], crates: [220, 216], 'traffic-light': [218, 220], barrier: [200, 175] },
    scale: { building: 0.9, landmark: 0.9, lamp: 0.3, bench: 0.2, bollard: 0.2, clutter: 0.22 }, inlays: [],
    // Round 420: the surfaces' textures by name (sorted into surfaces/<surface>/); everything else the old 3/4 city drew is in legacy/
    tex: { pipes: 'surfaces/park/overgrowth', chasm: 'surfaces/sea/sea-night', overgrowth: 'surfaces/park/overgrowth', water: 'surfaces/sea/sea-night', sand: 'surfaces/waterfront/sand-pale', floor: 'legacy/road-floor', 'road-wet': 'surfaces/road/asphalt', gravel: 'legacy/road-gravel', yard: 'surfaces/lot/parking', 'yard-cargo': 'surfaces/lot/deck-plates', 'yard-rubble': 'surfaces/lot/rubble-ground', 'pavement-old': 'surfaces/sidewalk/paving-slabs' } /* Round 504: the owner's ground sheet, in the buildings' style (the old textures are in unused assets/) */, legacy: 'legacy/', kerb: ['#070b10', '#aebcc6', '#4d5a66'], holeRim: ['#5d6b76', '#05080c'], bedRim: ['#04070a', '#22331f'], yardRim: ['#0a0e14', '#8794a0'], groundShade: 'rgba(4,8,18,.2)', yardShade: 'rgba(8,14,28,.55)', round: 20, pavement: 34, grid: true, lampGap: 240, texScale: { chasm: 0.5, water: 0.5, 'yard-cargo': 0.3, 'yard-rubble': 0.35, gravel: 0.3, floor: 0.45, yard: 0.3, ground: 0.7, 'road-wet': 0.35, 'pavement-old': 0.45, plaza: 0.32, 'rubble-big': 0.8, sand: 0.4 /* Round 461: sharp ripples (it was drawn at full size and looked blurry) */ },
    mix: [{ on: 'ground', tex: 'rubble-big', tag: 'rubble', period: 5, cut: 0.4 }, { on: 'road', tex: 'road-wet', tag: 'wet', period: 6, cut: 0.6 }], blend: true, // Round 398: no kerbs, no paving tile; roads and paths blend into the ground (the plaza tile from Round 397 is unused)
    bedCut: 0.78, feather: 9, square: true, beach: ['#5b5546', 'rgba(36,40,40,.55)', '#cfe6ee'],
    // Owner: "water should be only on the edges with an occasional pond": a ragged band round the edge of the city's
    // 9x6 rooms, and a rare pond inland.
    hole: (seed, gx, gy) => { const d = Math.min(gx, 9 * CG_COLS - 1 - gx, gy, 6 * CG_ROWS - 1 - gy); return d < 0.6 + chronoNoise(seed, 'shore', gx, gy, 5) * 3.4 || (!GEN.topdown && chronoNoise(seed, 'pond', gx, gy, 4) > 0.9); }, // Round 408: no inland ponds in the top-down city (owner: "the circle thing ... looks horrible")
    // Round 394: one storey of each building to the same height on screen (measured from each painting's floors, doors and windows).
    // Round 396: main roads on every third column line and on two row lines; the other streets are alleys.
    // Round 449: which lines carry the main roads comes from the journey's seed: one east-west main road in the upper
    // half of the city (row 1 or 2) and one in the lower (row 3 or 4), and three north-south ones, one in each third of the
    // city's width. Every city used to have them on the same lines (rows 1 and 4, columns 1, 4 and 7).
    mains: seed => { const T = GEN_THEMES.city, ck = String(seed); if (T.mainsCache && T.mainsCache.ck === ck) return T.mainsCache; const h = t => chronoHash(ck + ':mains:' + t);
      return T.mainsCache = { ck, rows: [1 + h('r1') % 2, 3 + h('r2') % 2], cols: [h('c1') % 3, 3 + h('c2') % 3, 6 + h('c3') % 3] }; },
    alley: (key, d) => { const T = GEN_THEMES.city, [wx, wy] = T.world(key), m = T.mains(T.seedNow != null ? T.seedNow : chronoSeed()); return d === 'e' || d === 'w' ? !m.rows.includes(wy) : !m.cols.includes(wx); }, alleyPave: 34, // Round 396 (owner: "standardize curb size"): the same curb and pavement as a main road
    worldLots: true, topdown: true, tilt: 30, mall: false /* Round 501: the mall is a generated building */, spriteWorld: true /* Round 501 (owner) */, noParks: true /* Round 498 (owner) */, coastCrisp: true, coastLip: true /* Round 461 (owner chose C) */, coastWall: true /* Round 506 */, wallMinRun: 4 /* Round 510 (owner: increase it) */, beachMin: 2 /* Round 509 (owner): the sea wall's shortest run and the beach's narrowest width, in 25px cells */, beachWide: 100, beachWobble: 40 /* Round 510 (owner): the beach's depth in px on average, and how far its water's edge wanders */, coastWalk: 2, coastLotGap: 1 /* Round 510 (owner): the walkway before the sea wall, and paving between any lot and the sand, in cells */, gridKerb: true /* Round 464 (owner: "switch it on") */, noShadows: true /* Round 468 (owner: "lets remove all shadows they dont look right") */, startKey: '0,5', alleys: 0.35, cornerR: 22, keys: () => Object.keys(CITY_ROOMS),
    span: (wx, wy, seed) => typeof CITY_ROOMS !== 'undefined' && CITY_ROOMS[wx + ',' + (wy + 4)] ? genPlan('city', wx + ',' + (wy + 4), seed) : null,
    maxH: 300, // Round 394 (owner: "buildings should probably be around 3 times bigger")
    storey: { 'noodle-bar': 0.75, arcade: 0.88, 'pawn-shop': 0.75, 'capsule-hotel': 1.07, 'neon-tower': 1.56, 'corner-store': 0.94, 'ramen-stall': 0.7, 'repair-shop': 0.83, 'tattoo-parlour': 0.83, cinema: 0.83, tenement: 1.6, 'garden-block': 1.36, 'container-home': 1.36, 'clinic-block': 1.6, apartment: 1.5, 'scrap-shop': 0.94, 'ac-tower': 1.6, 'scrap-shack': 1.25, 'courtyard-block': 1.6, 'collapsed-block': 1.36, 'server-block': 1.19, substation: 1.67, 'parking-garage': 1.32, 'relay-hut': 1.25, 'coolant-tower': 1.25, 'drone-hangar': 1.36, 'battery-depot': 1.15, 'conveyor-factory': 1.07, pagoda: 0.94, 'shrine-gate': 0.75, 'tea-house': 0.7, 'lantern-court': 0.7, 'bell-pavilion': 0.7, greenhouse: 0.7, 'bridge-house': 1.07, 'tea-terrace': 0.75 , 'laundromat': 1.6, 'pharmacy': 1.6, 'karaoke-bar': 1.6, 'food-court': 1.44, 'walkup-flats': 1.6, 'boarding-house': 1.6, 'shanty-block': 1.6, 'data-relay': 1.44, 'robotics-workshop': 0.83, 'bathhouse': 1.25, 'temple-hall': 1.39},
    lamp: '120,230,255', vignette: '2,6,14' }
};
// =====================================================================
// Round 483 (owner: "can we apply the same world generation algorithm to solaris but instead of city buildings we will
// want to have pyramids, huts and buildings that fit the techno desert theme"). Solaris on the city's generator, from
// the owner's four sheets (assets/environment/solaris-gen/). Its room map (SOLARIS_LAYOUT: 9x6, three corners cut), room
// names, bosses and events stay; the streets, lots, buildings, oases and landmarks are generated. No sea: the ground
// between everything is sand. Its four quarters: the bazaar (sandstone, spice stalls, clay roofs), the mud-brick homes
// (adobe and huts, woven roofs), the solar works (solar walls and roofs, tech fronts) and the water quarter (sandstone,
// water sellers, copper domes). Oases are the parks: oasis grass, palms, the oasis rim. A preview only for now: Solaris
// is still played on its tile world until the owner has seen it.
// =====================================================================
GEN_THEMES.solaris = Object.assign({}, GEN_THEMES.city, { id: 'solaris', squareCells: undefined, squareFit: false /* (Round 697's squares are the city's trial only; every other world inherits from here) */, furnitureAspect: { lamp: 0.91, 'traffic-light': 0.89, 'sign-traffic': 0.43 } /* Round 814: the widest of its own street lights, signals and signs */ /* Round 663: its own pictures' proportions (checked by tests/gen-theme-contract.test.cjs) */, art: 'assets/environment/solaris-gen/', version: () => '825' /* Round 819: one building scale; Round 818: dune buildings; Round 817: holes filled; Round 800: the modern bridge (Round 541: landmarks re-cut at full size) */,
  exits: key => { const r = typeof SOLARIS_LAYOUT !== 'undefined' && SOLARIS_LAYOUT[key]; return r ? Object.assign({}, r.exits) : null; },
  world: key => key.split(',').map(Number),
  bossRooms: () => ['5,2', '8,0', '8,5'].filter(k => typeof SOLARIS_LAYOUT !== 'undefined' && SOLARIS_LAYOUT[k]),
  landing: () => ['0,5', ...GEN_THEMES.solaris.bossRooms()],
  keys: () => Object.keys(SOLARIS_LAYOUT), startKey: '0,5',
  span: (wx, wy, seed) => typeof SOLARIS_LAYOUT !== 'undefined' && SOLARIS_LAYOUT[wx + ',' + wy] ? genPlan('solaris', wx + ',' + wy, seed) : null,
  mains: seed => { const T = GEN_THEMES.solaris, ck = String(seed); if (T.mainsCache && T.mainsCache.ck === ck) return T.mainsCache; const h = t => chronoHash(ck + ':sol-mains:' + t);
    return T.mainsCache = { ck, rows: [1 + h('r1') % 2, 3 + h('r2') % 2], cols: [h('c1') % 3, 3 + h('c2') % 3, 6 + h('c3') % 3] }; },
  alley: (key, d) => { const T = GEN_THEMES.solaris, [wx, wy] = T.world(key), m = T.mains(T.seedNow != null ? T.seedNow : chronoSeed()); return d === 'e' || d === 'w' ? !m.rows.includes(wy) : !m.cols.includes(wx); },
  // Round 514 (owner: "can we add rivers"): a river winds from the north edge to the south, and a smaller one runs in
  // from the east or west to meet it, both from the journey's seed (50px world cells, the sea's machinery: the water
  // blocks, nothing is built on its banks, and a road crossing it stays as a bridge)
  hole: (seed, gx, gy) => GEN_THEMES.solaris.rivers(seed).has(gx + ',' + gy), riverCache: null,
  rivers: seed => { const T = GEN_THEMES.solaris, ck = String(seed); if (T.riverCache && T.riverCache.ck === ck) return T.riverCache.set;
    const keys = typeof SOLARIS_LAYOUT !== 'undefined' ? Object.keys(SOLARIS_LAYOUT) : [];
    let mx = 0, my = 0; for (const k of keys) { const [x, y] = k.split(',').map(Number); mx = Math.max(mx, x); my = Math.max(my, y); }
    const NXc = (mx + 1) * CG_COLS, NYc = (my + 1) * CG_ROWS;
    // Round 660 (owner: "your solaris edges are no good, why aren't they working like other worlds?"): as Elaris's lakes and
    // Vespera's inlets (Round 552), the roads come first. A river is kept only where every road over it is a straight crossing
    // a bridge can carry: the road's whole width, on past the water at both ends, no junction or bend on the water, no road
    // grazing it. Round 514's rivers were laid blind, so roads cut them off with no bridge and ran along them, and the water
    // met the paving in straight cuts. Each river is tried in turn from the seed; the main river's first fit is kept (the
    // fewest bad crossings if none fits), then the branch's, joined to it.
    const plans = {}, road = (X, Y) => { const k = Math.floor(X / FG_COLS) + ',' + Math.floor(Y / FG_ROWS); if (!(k in plans)) plans[k] = keys.includes(k) ? genWith('solaris', () => chronoRoomPlan(seed, k, { roadsOnly: true })) : null;
      const pl = plans[k]; return !!(pl && pl.floor[(Y - Math.floor(Y / FG_ROWS) * FG_ROWS) * FG_COLS + X - Math.floor(X / FG_COLS) * FG_COLS]); };
    const bad = set => { const wet = new Set(); for (const c of set) { const [x, y] = c.split(',').map(Number); for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) if (road(x * 2 + a, y * 2 + b)) wet.add((x * 2 + a) + ',' + (y * 2 + b)); }
      const seen = new Set(), boxes = []; let n = 0; const on = (x, y) => road(x, y) && !wet.has(x + ',' + y);
      for (const k0 of wet) { if (seen.has(k0)) continue; const q = [k0], g = []; seen.add(k0);
        while (q.length) { const k = q.pop(), [x, y] = k.split(',').map(Number); g.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = (x + dx) + ',' + (y + dy); if (wet.has(m) && !seen.has(m)) { seen.add(m); q.push(m); } } }
        const x0 = Math.min(...g.map(c => c[0])), x1 = Math.max(...g.map(c => c[0])), y0 = Math.min(...g.map(c => c[1])), y1 = Math.max(...g.map(c => c[1])), w = x1 - x0 + 1, hh = y1 - y0 + 1;
        const sides = { ew: 0, ns: 0 }; for (const [x, y] of g) { if (on(x - 1, y) || on(x + 1, y)) sides.ew++; if (on(x, y - 1) || on(x, y + 1)) sides.ns++; }
        const ends = sides.ew ? [x0 - 1, x1 + 1].map(x => g.some(([, y]) => on(x, y))) : [y0 - 1, y1 + 1].map(y => g.some(([x]) => on(x, y)));
        if (Math.min(w, hh) > 4 || Math.max(w, hh) > 18 || (sides.ew && sides.ns) || !ends.every(Boolean) || boxes.some(b => x0 <= b[2] + 6 && x1 >= b[0] - 6 && y0 <= b[3] + 6 && y1 >= b[1] - 6)) n++;
        boxes.push([x0, y0, x1, y1]); }
      return n; };
    // the river's course: from north to south row by row (the branch: from its side towards the main river), each row's
    // middle within one column of the last, kept off roads that run along it (an N-S road under the main river, an E-W one
    // under the branch, or a junction): a road may only cross it. It winds as Round 514's did where the roads allow.
    const runMemo = new Map(), run = (X, Y, dx, dy) => { const k = X + ',' + Y + ',' + dx; if (runMemo.has(k)) return runMemo.get(k); let n = 1; for (let t = 1; t < 8 && road(X + dx * t, Y + dy * t); t++) n++; for (let t = 1; t < 8 && road(X - dx * t, Y - dy * t); t++) n++; runMemo.set(k, n); return n; };
    const along = (x, y, vert) => { let p = 0; if (x < -1 || y < -1 || x > NXc || y > NYc) return 0;
      for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) { const X = x * 2 + a, Y = y * 2 + b, core = a >= 0 && a <= 1 && b >= 0 && b <= 1; if (!road(X, Y)) continue;
        const hr = run(X, Y, 1, 0), vr = run(X, Y, 0, 1); // (a road running along the river or meeting another beside it, or a corner or stub it would only graze)
        if ((vert ? vr : hr) >= 7 || (core && hr < 7 && vr < 7)) p += 100; else if (core) p += 1; } return p; };
    const cellRoad = (x, y) => road(x * 2, y * 2) || road(x * 2 + 1, y * 2) || road(x * 2, y * 2 + 1) || road(x * 2 + 1, y * 2 + 1);
    const course = (L, lo, hi, want, hw, pen, has) => { const W = hi - lo, cost = new Float64Array(L * W), from = new Int32Array(L * W);
      const touch = (i, m) => { const c = m + 0.5, h = hw(i); for (let k = Math.floor(c - h - 2); k <= Math.ceil(c + h + 2); k++) if (has(i, k)) return true; return false; };
      const rowCost = (i, m) => { const c = m + 0.5, h = hw(i); let p = 0.15 * Math.abs(c - want(i)); for (let k = Math.floor(c - h - 1); k <= Math.ceil(c + h + 1); k++) if (Math.abs(k + 0.5 - c) <= h) p += pen(i, k); return p; };
      for (let m = 0; m < W; m++) cost[m] = rowCost(0, lo + m);
      for (let i = 1; i < L; i++) for (let m = 0; m < W; m++) { let best = 1e18, bf = m; for (let d = -1; d <= 1; d++) { const q = m + d; if (q < 0 || q >= W) continue; const v = cost[(i - 1) * W + q] + (d ? 0.3 + (touch(i, m) || touch(i - 1, q) ? 60 : 0) : 0); /* (no jog where a road crosses: the water would cover only part of its width) */ if (v < best) { best = v; bf = q; } } cost[i * W + m] = best + rowCost(i, lo + m); from[i * W + m] = bf; }
      let m = 0; for (let q = 1; q < W; q++) if (cost[(L - 1) * W + q] < cost[(L - 1) * W + m]) m = q; const out = new Array(L); for (let i = L - 1; i >= 0; i--) { out[i] = lo + m + 0.5; m = from[i * W + m]; } return out; };
    const lay = tr => { const h = t => chronoHash(ck + ':river:' + (tr ? tr + ':' : '') + t) / 4294967296, set = new Set();
    const X0 = NXc * (0.3 + 0.4 * h('x')), p1 = 6.283 * h('p1'), p2 = 6.283 * h('p2'), p3 = 6.283 * h('p3');
    const mainX = y => X0 + 7 * Math.sin(y / 8 + p1) + 3 * Math.sin(y / 3.3 + p2), mainHw = y => 1.15 + 0.35 * Math.sin(y / 5 + p3);
    const mc = course(NYc + 6, 2, NXc - 2, i => mainX(i - 3), i => mainHw(i - 3), (i, k) => along(k, i - 3, true), (i, k) => cellRoad(k, i - 3)), mAt = y => mc[Math.max(0, Math.min(mc.length - 1, Math.round(y) + 3))];
    for (let y = -3; y < NYc + 3; y++) { const c = mc[y + 3], c0 = y > -3 ? mc[y + 2] : c, hw = mainHw(y), lo = Math.min(c, c0) - hw, hi = Math.max(c, c0) + hw; for (let x = Math.floor(lo - 1); x <= Math.ceil(hi + 1); x++) if (x + 0.5 >= lo && x + 0.5 <= hi) set.add(x + ',' + y); } // (a step sideways keeps the water joined: the row spans both middles)
    { const Y0 = NYc * (0.3 + 0.4 * h('y')), west = h('side') < 0.5, q1 = 6.283 * h('q1'), q2 = 6.283 * h('q2'), wantY = x => Y0 + 4 * Math.sin(x / 7 + q1) + 1.5 * Math.sin(x / 2.9 + q2);
      const xs = []; for (let x = west ? -3 : NXc + 2; west ? x < NXc : x >= 0; x += west ? 1 : -1) xs.push(x);
      const tc = course(xs.length, 2, NYc - 2, i => wantY(xs[i]), () => 0.9, (i, k) => along(xs[i], k, false), (i, k) => cellRoad(xs[i], k)); // (row i of its course is the column xs[i])
      for (let i = 0; i < xs.length; i++) { const x = xs[i], c = tc[i], c0 = i ? tc[i - 1] : c, lo = Math.min(c, c0) - 0.9, hi = Math.max(c, c0) + 0.9; for (let y = Math.floor(lo - 1); y <= Math.ceil(hi + 1); y++) if (y + 0.5 >= lo && y + 0.5 <= hi) set.add(x + ',' + y); if (Math.abs(x + 0.5 - mAt(c)) < 1.5) break; } }
      return set; };
    // (a few courses from the seed, the first with every crossing clean, or the one with fewest bad)
    let set = null, bn = 1e9; for (let tr = 0; tr < 4 && bn; tr++) { const s2 = lay(tr), n = bad(s2); if (n < bn) { set = s2; bn = n; } }
    T.riverCache = { ck, set, bad: bad(set) /* (crossings no bridge can carry: tests/solaris-gen.test.cjs) */ }; return set; },
  bridgeTrim: { out: 0, inner: 30, v: { north: 55, south: 35 } } /* Round 800: the short ends' plain deck inside their pylons (Round 805: the simpler bridge's) */, bridgeKerbPad: 12 /* see below */, bridgeRails: 0.2 /* Round 809 (owner, Round 808: "roads continue over water and then bridge pieces are added around the road"): the road runs on over the river and the rails (props/bridge/n-*, s-*, v-*) are laid along both its sides at this scale; no deck picture */, bridgeFitBank: false /* (Round 807: a deck picture shrank to fit a narrow bank) */, bridgeRoadOver: true, bridgeKerbClear: 8 /* Round 808: a shrunk bridge keeps 8px each side for the road's kerb, clear of the posts */, packLots: true, alleys: 0.1 /* Round 805 (owner: "make solaris a bit more dense"): buildings packed to one side of their lots and fewer alleys */, yardRimT: 7 /* Round 805 (owner: "make those blue edges thinner"): the teal yard rails */, bridgeLand: 80, bridgeReach: 130 /* Round 805 (owner: "bridges need to be bigger"; "keep the bridges starting on the sand"; then "a little longer so they go just past the beach"): a wider deck, each end reaching just past the sandy bank */, blastShare: 0.3, ruinOut: 0.08 /* Round 803 (owner: "use more destroyed ones"): about a quarter of Solaris's buildings ruined */, mall: false, coastWall: false, coastLip: true, lipColors: [[7, '#8a6236'], [5.5, '#e8d2a4'], [2.2, '#f6ead0'], [1.2, '#7fe0d8']] /* Round 804 (owner: "the beach edges are no good, not seamless"): the river's beach edge is the drawn lip (one shape grown round the sand, no strip to join), in the kerb's ivory and gold with a teal line */, softBanks: true /* Round 514: the rivers' banks are plain sand; Round 797 (owner: "need edging for the beach touching the ground"): Gemini's river edge along the beach (waterfront-edge, cityEdgeAlong) */, noParks: true /* Round 812 (owner: "get rid of that grassy tile entirely and just use the yard one"): no grass parks or oases; those lots are yards */, mainsCache: null, alleyVerge: true, oasis: true, lampGlow: 0 /* Round 814: midday, no glow pool round the street lights */, parkDim: 'rgba(0,10,8,.08)', floorRange: [1, 2], landmarkLot: 380, landmarkW: 360, landmarkSpan: 420, noLanes: false, laneColor: 'rgba(248,246,236,.92)' /* Round 804 (owner: "make the lanes white") */, roadDim: 'rgba(120,70,20,.05)', groundDim: 'rgba(90,50,10,.02)', pavingDim: 'rgba(90,50,10,.02)' /* Round 794 (owner: "really pop"): a lighter tint over the new ground and road */,
  // Round 516: the owner's desert ground sheet (src/ground-sheet.jpeg): dune sand for the open ground, packed earth beside the
  // roads, sandstone slabs for the roads (Round 514), market tiles for squares and market yards, a threshing floor for caravan
  // yards, river-bank sand round the water and the new river water; garden gravel for paths
  tex: { pipes: 'surfaces/plaza/mosaic' /* Round 812: no grass (the yards' tile) */, chasm: 'surfaces/water/river-water', overgrowth: 'surfaces/plaza/mosaic', water: 'surfaces/water/river-water', sand: 'surfaces/sand/golden-sand', floor: 'surfaces/plaza/mosaic', 'road-wet': 'surfaces/road/brown-road' /* Round 803 (owner: "just make it a brown road similar in color to the current tile and add lane markers to the center, make them a light teal color"): plain brown, light-teal centre lines (laneColor) */ /* Round 799 (owner: "this is very nice"): Gemini's caramel panels with steel seams and teal light strips, one repeat of its 2000px sheet, drawn at 0.25 so the big panel fits the road; Round 802 (owner: "see multiple squares rather than a partial square"): 0.12, two or three panels across */ /* Round 794 (owner: "our texture tiles for ground and road and edges don't go well with the buildings, we need the color scheme to go well and really pop"): Gemini's sheet in the buildings' colours (tools/art-refresh/solaris-future/sheet-9-textures-gemini.jpg): a caramel-bronze road on ivory paving. Round 792 (owner) swapped road and ground; Round 514 (owner): roads differ from the ground */, gravel: 'surfaces/plaza/pebble-path', yard: 'surfaces/plaza/mosaic', 'yard-cargo': 'surfaces/plaza/mosaic', 'yard-rubble': 'surfaces/plaza/mosaic', 'yard-market': 'surfaces/plaza/mosaic' /* Round 797 (owner: "don't like the tile", then "I like the second flower like texture"): every yard is the teal mosaic */, 'pavement-old': 'surfaces/sidewalk/sun-slabs' /* Round 794: the open ground */, ground: 'surfaces/sand/dunes', 'rubble-big': 'surfaces/sand/dunes' },
  legacy: null, mix: [{ on: 'road', tex: 'road-wet', tag: 'wet', period: 6, cut: 9 }] /* (only so the road texture loads: the top-down painter mixes nothing) */,
  texScale: { chasm: 0.4, gravel: 0.35, floor: 0.35, yard: 0.35, ground: 0.4, 'road-wet': 0.4, 'pavement-old': 0.5 /* Round 792: each picture keeps its own size */, plaza: 0.35, sand: 0.4, water: 0.4, overgrowth: 0.4, pipes: 0.4 },
  kerb: ['#3a2410', '#e2c48c', '#8a6236'], yardRim: ['#3a2410', '#d8b47a'], groundShade: 'rgba(60,30,0,.08)', lamp: '255,214,140', vignette: '40,20,0',
  districtNames: ['market', 'homes', 'tech', 'garden'],
  surfaceSlots: new Set(['road', 'sidewalk', 'plaza', 'sand', 'lot', 'park', 'water', 'market-floor', 'roof', 'curb', 'desert-edge', 'yard-edge', 'park-edge', 'bridge-edge', 'garden-edge', 'wall', 'shop', 'waterfront-edge',
    'market-wall', 'market-roof', 'market-shop', 'home-wall', 'home-roof', 'home-shop', 'tech-wall', 'tech-roof', 'tech-shop', 'garden-wall', 'garden-roof', 'garden-shop', 'mall-wall', 'mall-roof', 'mall-shop', 'ruin-wall']),
  slotDir: { 'market-wall': 'wall', 'market-roof': 'roof', 'market-shop': 'shop', 'home-wall': 'wall', 'home-roof': 'roof', 'home-shop': 'shop', 'tech-wall': 'wall', 'tech-roof': 'roof', 'tech-shop': 'shop', 'garden-wall': 'wall', 'garden-roof': 'roof', 'garden-shop': 'shop' },
  tdArt: { wall: [], roof: [], shop: [], 'market-wall': [], 'market-roof': [], 'market-shop': [], 'home-wall': [], 'home-roof': [], 'home-shop': [], 'tech-wall': [], 'tech-roof': [], 'tech-shop': [], 'garden-wall': [], 'garden-roof': [], 'garden-shop': [] /* Round 795 (owner: "remove any images that aren't as sharp as the Gemini ones"): every building is a picture (spriteWorld), so the old pixel walls, roofs and shop fronts went */,
    curb: ['kerb-ivory'], 'park-edge': [] /* Round 812: no grass parks */, 'yard-edge': ['rail-teal'], 'bridge-edge': ['rail-bridge'] /* Round 794: Gemini's edges in the buildings' colours (the glass recoloured from mint to teal); Round 516: the owner's edge sheet */, bridge: ['n-a', 'n-mid', 'n-b', 's-a', 's-mid', 's-b', 'v-a', 'v-mid', 'v-b'] /* Round 809: Gemini's rails (tools/cut_solaris_rails.py), laid along both sides of the road (Rounds 519-808: deck pictures) */, sidewalk: ['sun-slabs'] /* Round 794: the ivory slabs, the open ground's own paving (Round 516: packed earth) */, park: [], 'waterfront-edge': [] /* Round 804: the drawn lip (lipColors), not Round 797's strip */,
    'mall-wall': [], 'mall-roof': [], 'mall-shop': [], 'roof-hole': [], 'ruin-wall': [], rubble: [], 'traffic-light': ['signal-post', 'signal-arm', 'crossing-post'], 'prop-ac': [], 'prop-skylight': [], 'prop-heater': [], 'sign-h': [], 'sign-v': [],
    'prop-vent': [], 'prop-tank': [], 'prop-stairs': [], 'prop-solar': [],
    car: ['rover', 'skiff'], tree: [], lamp: ['lamp-arm', 'lamp-solar', 'lamp-twin'] /* Round 814 (owner: street lights and signs, "use the same system as neon city"; was Round 484's "no lamps in desert") */, 'sign-traffic': ['sign-arrow', 'sign-sun', 'sign-board'], cargo: ['cargo-pod', 'hover-cart', 'crate-stack', 'hover-bikes', 'water-tank', 'drone-pad', 'solar-stall', 'fabric-rack', 'water-pump', 'case-stack', 'cloth-sled', 'battery-cabinet', 'steel-cistern', 'cargo-drone', 'sack-pallet', 'fuel-pump', 'tool-chest', 'spice-stall', 'fruit-stall', 'rug-rack', 'pottery-shelf'] /* Round 796: Gemini's yard pieces */, clutter: ['palm-planter', 'solar-bench', 'water-kiosk', 'recycle-pod', 'solar-post', 'locker-pod', 'drink-fountain', 'comm-mast'] /* Round 797: four more from Gemini's second sheet; Round 795: Gemini's planter, bench, kiosk and pod; the owner's pixel props of Round 516 (banner, caravan and market yard pieces, rocks, shrub, cactus) were removed as less sharp (owner) */,
    'ruinpic-homes': ['broken-flats', 'half-tower', 'spiral-ruin', 'broken-control-tower', 'cracked-observatory'], 'ruinpic-tech': ['gutted-solar-lab', 'fallen-relay', 'wrecked-dock', 'gutted-garage', 'fallen-substation', 'wrecked-foundry', 'ruined-uplink'], 'ruinpic-market': ['burnt-bazaar', 'caved-food-hall', 'broken-bastion', 'broken-museum', 'gutted-bazaar'], 'ruinpic-garden': ['cracked-greenhouse', 'broken-waterworks', 'ruined-waterworks', 'torn-turbine', 'cracked-science-dome'] /* Round 803: sheets 11 and 20's ruins (no monorail) */,
    'parkpic-homes': ['palm-court', 'herb-beds', 'knot-garden'], 'parkpic-tech': ['solar-shade', 'water-rill', 'sundial-plaza'], 'parkpic-market': ['sail-terrace', 'mosaic-fountain', 'star-mosaic'], 'parkpic-garden': ['date-grove', 'reed-garden', 'lily-pond'] /* Round 795: Gemini's futuristic ruins and walkable gardens (were Round 516's) */,
    landmark: ['sun-clock', 'solar-spire', 'sun-fountain', 'skyport'] /* Round 793: the futuristic Solaris's monuments (tools/art-refresh/solaris-future/sheet-7-landmarks.png) */,
    "building-market": ["walled-bazaar", "castle-bazaar", "domed-capitol", "depot-warehouse", "sail-stadium", "sail-pavilion", "glass-pyramid", "antenna-spire", "crane-garage", "noodle-house", "neon-arcade", "night-market", "glass-arcade", "rooftop-cafe", "sail-souk", "holo-theatre", "robot-repair"], "building-homes": ["ring-tower", "terrace-house", "observatory-court", "courtyard-villa", "palm-hotel", "helipad-office", "control-tower", "guarded-hq", "slim-apartments", "crown-hotel", "courtyard-flats", "capsule-pods", "stacked-villas", "clinic-flats", "twist-tower"], "building-tech": ["uplink-station", "solar-foundry", "mirror-tower", "shuttle-pad", "smelter-works", "gravel-works", "deep-dish", "drone-depot", "power-grid", "glass-spire", "data-tower", "tech-workshop", "drone-delivery", "security-post", "holo-spire", "server-vault", "sorting-works", "car-port", "reactor-hall", "sun-clock-tower"] , "building-garden": ["dome-lab", "wind-turbine-yard", "greenhouse-hall", "reservoir", "refinery", "cooling-works", "tank-tower", "solar-water-plant", "palm-conservatory", "water-treatment", "turbine-plant", "battery-tower", "condenser-block", "sun-clinic", "algae-tower", "ice-plant", "palm-dome"] /* Round 803 (owner): only the owner's Gemini buildings (tools/art-refresh/solaris-future/sheet-17..19; no monorail hub or rail yard) */ },
  districtArt: { market: { wall: 'market-wall', roof: 'market-roof', shop: 'market-shop' }, homes: { wall: 'home-wall', roof: 'home-roof', shop: 'home-shop' }, tech: { wall: 'tech-wall', roof: 'tech-roof', shop: 'tech-shop' }, garden: { wall: 'garden-wall', roof: 'garden-roof', shop: 'garden-shop' } },
  roofKit: {},
  landmarkAspect: { 'sun-clock': 1.3598, 'solar-spire': 0.5299, 'sun-fountain': 1.3163, skyport: 0.5553 },
  landmarkPx: { 'sun-clock': 446, 'solar-spire': 257, 'sun-fountain': 437, skyport: 246 } /* Round 541: the pictures' widths (re-cut at full size); a landmark is never drawn wider than half of it (the room canvas is 2x), so never enlarged */,
  cargoSize: { 'cargo-pod': [80, 1.3], 'hover-cart': [84, 1.55], 'crate-stack': [70, 1.06], 'hover-bikes': [84, 0.98], 'water-tank': [76, 0.85], 'drone-pad': [80, 1.1], 'solar-stall': [84, 1.14], 'fabric-rack': [80, 1.21], 'water-pump': [64, 0.96], /* Round 825: the owner's twelve more */ 'case-stack': [70, 1.0], 'cloth-sled': [80, 1.63], 'battery-cabinet': [66, 0.98], 'steel-cistern': [72, 0.97], 'cargo-drone': [80, 1.31], 'sack-pallet': [76, 1.19], 'fuel-pump': [64, 0.58], 'tool-chest': [66, 1.05], 'spice-stall': [84, 1.1], 'fruit-stall': [84, 1.1], 'rug-rack': [80, 1.21], 'pottery-shelf': [76, 1.06] } /* Round 796: Gemini's yard pieces, [longer side px, width / height] against the ~60px hero */,
  yardSets: { cargo: ['cargo-pod', 'hover-cart', 'crate-stack', 'hover-bikes', 'water-tank', 'drone-pad', 'case-stack', 'cloth-sled', 'battery-cabinet', 'steel-cistern', 'cargo-drone', 'sack-pallet', 'fuel-pump', 'tool-chest'], market: ['solar-stall', 'fabric-rack', 'water-pump', 'spice-stall', 'fruit-stall', 'rug-rack', 'pottery-shelf'] }, yardKind: l => { const wl = cityRimWorld || genWorld(chronoSeed()); if (!wl.rimLead) cityRimKeep(l); const i0 = wl.lotsPx.indexOf(l), i = i0 >= 0 ? i0 : wl.lotsPx.findIndex(q => q.seed === l.seed), lead = i >= 0 ? wl.lotsPx[wl.rimLead[i]] : l; return lead.seed % 3 === 0 ? 'market' : 'cargo'; } /* Round 516: caravan yards and market yards, never car parks; touching yards are one area (Round 475) and take its lead lot's kind, so two floors never meet without a border */,
  clutterH: { 'palm-planter': 50, 'solar-bench': 26, 'water-kiosk': 56, 'recycle-pod': 32, 'solar-post': 72, 'locker-pod': 56, 'drink-fountain': 52, 'comm-mast': 84 }, doorWalls: [] });

// Round 552: the straight links that stand in for a tile world's diagonal walkways (the generated worlds have none): where
// dropping one would cut rooms off from the start, a straight link round the corner takes its place, both ways (Round 548's
// Sky Isles code, shared with Elaris)
// Round 664 (owner: "creating a new world should be simple ... i don't want to run into any edge issues or collision issues"):
// a tile world's room hooks, all from its own data (TILE_WORLD_DATA[id]: layout, roles), never from another world's. Before, each
// world carried its own copy of these, each naming its world inside, so a new world made by copying a theme and missing one would
// silently plan another world's rooms. A tile world's theme is Object.assign({}, <a theme to borrow its look from>, genTileRooms(id),
// { id, art, rivers, ... }); tests/gen-world-contract.test.cjs checks that every live theme answers for its own world.
function genTileRooms(id, themeId = id) { // (Round 672: themeId when the world's id names another theme: the Chronospire's old generator)
  const data = () => typeof TILE_WORLD_DATA !== 'undefined' && TILE_WORLD_DATA[id], T = () => GEN_THEMES[themeId];
  return {
    exits: key => { const r = data() && data().layout[key]; if (!r) return null;
      const out = Object.fromEntries(Object.entries(r.exits).filter(([d]) => d.length === 1)); for (const [a, d, b] of T().extraLinks()) if (a === key && !out[d]) out[d] = b; return out; },
    // no diagonal walkways on the generator; where dropping one would cut rooms off from the start, a straight link round the
    // corner takes its place, both ways
    extraLinks: () => genTileExtraLinks(id, themeId), linksCache: null,
    world: key => key.split(',').map(Number),
    bossRooms: () => { const R = data() ? data().roles : {}; return [R.boss, R.mini1, R.mini2].filter(Boolean); },
    landing: () => [T().startKey, ...T().bossRooms()],
    keys: () => Object.keys(data().layout), startKey: data() && data().roles.start,
    span: (wx, wy, seed) => data() && data().layout[wx + ',' + wy] ? genPlan(themeId, wx + ',' + wy, seed) : null,
    // the main roads' rows and columns, from the seed (the hash names the world, so worlds differ)
    mains: seed => { const t = T(), ck = String(seed); if (t.mainsCache && t.mainsCache.ck === ck) return t.mainsCache; const h = x => chronoHash(ck + ':' + id + '-mains:' + x);
      return t.mainsCache = { ck, rows: [1 + h('r1') % 2, 3 + h('r2') % 2], cols: [h('c1') % 3, 3 + h('c2') % 3, 6 + h('c3') % 3] }; }, mainsCache: null,
    alley: (key, d) => { const t = T(), [wx, wy] = t.world(key), m = t.mains(t.seedNow != null ? t.seedNow : chronoSeed()); return d === 'e' || d === 'w' ? !m.rows.includes(wy) : !m.cols.includes(wx); },
    // the world's water or open sky: its own rivers(seed), which each theme draws its own way
    hole: (seed, gx, gy) => T().rivers(seed).has(gx + ',' + gy), riverCache: null
  };
}
function genTileExtraLinks(id, themeId = id) { const T = GEN_THEMES[themeId], L0 = TILE_WORLD_DATA[id].layout; if (T.linksCache && T.linksCache.layout === L0) return T.linksCache.links; /* (Round 664: kept per layout: tile-worlds swaps tables in place) */ const L = TILE_WORLD_DATA[id].layout, links = [], OPP = { n: 's', s: 'n', e: 'w', w: 'e' };
  const has = (a, d) => (L[a].exits[d] && d.length === 1) || links.some(([x, y]) => x === a && y === d);
  const reach = () => { const seen = new Set([T.startKey]), q = [T.startKey]; while (q.length) { const k = q.pop(); const ex = Object.entries(L[k].exits).filter(([d]) => d.length === 1).map(([, t]) => t).concat(links.filter(l => l[0] === k).map(l => l[2])); for (const t of ex) if (L[t] && !seen.has(t)) { seen.add(t); q.push(t); } } return seen; };
  for (const a of Object.keys(L)) for (const [d, b] of Object.entries(L[a].exits)) { if (d.length === 1 || !L[b] || reach().has(a) === reach().has(b)) continue;
    const [ax, ay] = a.split(',').map(Number), [bx, by] = b.split(',').map(Number);
    for (const c of [bx + ',' + ay, ax + ',' + by]) { if (!L[c]) continue;
      const dir = (p, q) => { const [px, py] = p.split(',').map(Number), [qx, qy] = q.split(',').map(Number); return qx > px ? 'e' : qx < px ? 'w' : qy > py ? 's' : 'n'; };
      for (const [p, q] of [[a, c], [c, b]]) { const d1 = dir(p, q); if (!has(p, d1)) { links.push([p, d1, q]); links.push([q, OPP[d1], p]); } } break; } }
  T.linksCache = { layout: L0, links }; return links; }
// =====================================================================
// Round 548 (owner: "lets do whatever will yield us consistent results across worlds when using our procedural algorithm"):
// the Sky Isles on the generator, Solaris's theme with the Sky Isles' own rooms (TILE_WORLD_DATA.sky.layout) and art
// (assets/environment/sky-gen/, Rounds 545-547). Open sky takes the place of Solaris's rivers (the same machinery: nothing is
// built beside it, a walkway crossing it is a glass bridge); no grass parks (roof gardens are pictures); glass walkways.
// =====================================================================
GEN_THEMES.sky = Object.assign({}, GEN_THEMES.solaris, genTileRooms('sky'), { id: 'sky', noLanes: true, laneColor: undefined, coastLip: false, lipColors: undefined, bridgeKerbPad: undefined, bridgeLand: undefined, bridgeReach: undefined, yardRimT: undefined, packLots: undefined, alleys: 0.35 /* Round 804-805: Solaris's lanes, beach lip and bridge landing stay Solaris's */, furnitureAspect: { lamp: 0.219, 'traffic-light': 0.207, 'sign-traffic': 0.339, 'sk-bench': 1.032, 'sk-planter': 1.023, 'sk-recycle-bin': 0.663, 'sk-crate-pile': 1.171, 'sk-bollard': 0.479, 'sk-flag-pole': 0.341, 'sk-potted-tree': 0.687, 'sk-shrubs': 1.344 } /* Round 663: its own pictures' proportions (checked by tests/gen-theme-contract.test.cjs) */, art: 'assets/environment/sky-gen/', version: () => '841' /* Round 841 */, shoreGap: 1, buildD: 6, plainSea: true, isleShare: 0.24, isleGaps: { min: 130, two: 300, chance: 1, ring: 2, w: [3, 5], h: [3, 4] } /* Round 886: more land, with gaps exposing the sky */, isletChance: 0.75, buildFit: { min: 0.6 }, yardsBuild: true /* Round 581 */, samePics: [['surfaces/ground/sk-slabs', 'surfaces/sidewalk/sk-slabs']] /* Round 583: one deck picture in two files */, skyEdge: true /* Round 583: islands end at their rail, no beach */, noDocks: true /* (every lot on an island is near the sky: no cargo docks) */, isleEdge: ['waterfront-edge', 'sk-rim'] /* Round 584 (owner: the glass rail looked ridiculous): a flat lip where the island meets open sky (Round 841: the white marble rim with its sapphire line) */, isleEdgeT: 16 /* Round 553: floating islands (rivers) */,
  // Round 553 (owner: "sky isles needs to be more sky than land ... buildings need to be floating in the clouds with land
  // bridges and some open areas and space for interactable objects"): open sky everywhere but floating islands. The roads are
  // planned first (they never read the terrain). The ground they enclose, room by room, is cut into blocks; about one block in
  // five (isleShare) is an island, its edges facing the sky wavering, always those under the start and boss rooms' middles, and
  // a room with no sizeable island gets a round one on its road. Junctions, bends and dead ends stand on small islands. A road
  // beside an island is on it across its whole width; a road between two sky blocks is a glass bridge. Every bridge is made a
  // clean crossing (straight, land at both ends, 3 to 16 cells, none beside another), a stepping island added where it isn't,
  // until all are. hole() is the sky.
  rivers: seed => { const T = GEN_THEMES.sky, ck = String(seed); if (T.riverCache && T.riverCache.ck === ck) return T.riverCache.set;
    const keys = T.keys(), land = new Set(), rnd = chronoRng(ck + ':isles');
    let mx = 0, my = 0; for (const k of keys) { const [x, y] = k.split(',').map(Number); mx = Math.max(mx, x); my = Math.max(my, y); }
    const CW = (mx + 1) * FG_COLS, CH = (my + 1) * FG_ROWS, plans = {};
    const road = (X, Y) => { if (X < 0 || Y < 0 || X >= CW || Y >= CH) return false; const k = Math.floor(X / FG_COLS) + ',' + Math.floor(Y / FG_ROWS); if (!(k in plans)) plans[k] = keys.includes(k) ? genWith('sky', () => chronoRoomPlan(seed, k, { roadsOnly: true })) : null;
      const pl = plans[k]; return !!(pl && pl.floor[(Y % FG_ROWS) * FG_COLS + X % FG_COLS]); };
    const dry = (X, Y) => land.has((X >> 1) + ',' + (Y >> 1)); // (a 25px cell on an island's 50px cell)
    // 25px work grid: 1 an island's ground, 2 road on an island
    const L = new Uint8Array(CW * CH), at = (X, Y) => X >= 0 && Y >= 0 && X < CW && Y < CH ? L[Y * CW + X] : 0;
    const isle = (cx, cy, r) => { r *= 2; const p = 6.283 * rnd(); for (let y = Math.floor(cy - r * 1.2); y <= Math.ceil(cy + r * 1.2); y++) for (let x = Math.floor(cx - r * 1.2); x <= Math.ceil(cx + r * 1.2); x++) { // (cx, cy, r in 25px cells after doubling)
      if (x < 0 || y < 0 || x >= CW || y >= CH) continue; const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (Math.hypot(dx, dy) <= r * (1 + 0.12 * Math.sin(3 * Math.atan2(dy, dx) + p))) L[y * CW + x] = 1; } };
    // the blocks: the ground the roads enclose. About half of them are islands (the rest open sky), always those under the
    // start and boss rooms' middles; a room with no island block gets its biggest
    const blk = new Int32Array(CW * CH).fill(-1), blocks = [];
    for (let Y = 0; Y < CH; Y++) for (let X = 0; X < CW; X++) { if (road(X, Y) || blk[Y * CW + X] >= 0) continue; const id = blocks.length, st = [[X, Y]], cells = []; blk[Y * CW + X] = id;
      while (st.length) { const [x, y] = st.pop(); cells.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < CW && ny < CH && blk[ny * CW + nx] < 0 && !road(nx, ny) && Math.floor(nx / FG_COLS) === Math.floor(X / FG_COLS) && Math.floor(ny / FG_ROWS) === Math.floor(Y / FG_ROWS)) { /* (one room's: the roads don't close every block) */ blk[ny * CW + nx] = id; st.push([nx, ny]); } } }
      blocks.push(cells); }
    const pick = new Set(); blocks.forEach((c, i) => { if (c.length >= 12 && rnd() < T.isleShare) pick.add(i); });
    for (const k of T.landing()) { const [x, y] = k.split(',').map(Number); for (const [a, b] of [[12, 7], [20, 7], [12, 13], [20, 13]]) { const i = blk[(y * FG_ROWS + b) * CW + x * FG_COLS + a]; if (i >= 0) pick.add(i); } }
    const need = []; for (const k of keys) { const [x, y] = k.split(',').map(Number), here = {}; for (let b = 0; b < FG_ROWS; b++) for (let a = 0; a < FG_COLS; a++) { const i = blk[(y * FG_ROWS + b) * CW + x * FG_COLS + a]; if (i >= 0) here[i] = (here[i] || 0) + 1; }
      const ids = Object.keys(here).map(Number); if (!ids.some(i => pick.has(i) && here[i] >= 80)) need.push(k); }
    for (const i of pick) for (const [x, y] of blocks[i]) L[y * CW + x] = 1;
    // Round 886 (owner: "increase sky isles land slightly with more gaps exposing the sky"): a big island (isleGaps.min cells)
    // gets one or two open-sky gaps cut through it, each a rectangle on the 50px grid (big enough to survive the smoothing below)
    // with a ring of island at least isleGaps.ring cells wide round it, so its streets and their kerbs stay on the island; never
    // in the blocks under the start and boss rooms' middles
    if (T.isleGaps) { const G = T.isleGaps, keep = new Set(); for (const k of T.landing()) { const [x, y] = k.split(',').map(Number); for (const [a, b] of [[12, 7], [20, 7], [12, 13], [20, 13]]) { const i = blk[(y * FG_ROWS + b) * CW + x * FG_COLS + a]; if (i >= 0) keep.add(i); } }
      for (const i of pick) { const cells = blocks[i]; if (keep.has(i) || cells.length < G.min) continue; const inB = new Set(cells.map(([x, y]) => x + ',' + y)), m = G.ring;
        for (let n = cells.length > G.two ? 2 : 1; n > 0; n--) { if (rnd() > G.chance) continue;
          const w = 2 * (G.w[0] + Math.floor(rnd() * (G.w[1] - G.w[0] + 1))), h = 2 * (G.h[0] + Math.floor(rnd() * (G.h[1] - G.h[0] + 1))), spots = [];
          for (const [x, y] of cells) { if (x % 2 || y % 2) continue; let ok = true;
            for (let b = -m; b < h + m && ok; b++) for (let a = -m; a < w + m; a++) { if (!inB.has((x + a) + ',' + (y + b)) || !at(x + a, y + b)) { ok = false; break; } } if (ok) spots.push([x, y]); }
          if (!spots.length) continue; const [x0, y0] = spots[Math.floor(rnd() * spots.length)];
          for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) L[(y0 + b) * CW + x0 + a] = 0; } } }
    // (a room with no island block: a round island on its road nearest the middle, room for its objects)
    for (const k of need) { const [x, y] = k.split(',').map(Number); let best = null, bd = Infinity; for (let b = 3; b < FG_ROWS - 3; b++) for (let a = 4; a < FG_COLS - 4; a++) { const X = x * FG_COLS + a, Y = y * FG_ROWS + b; if (!road(X, Y)) continue; const d = Math.hypot(a - FG_COLS / 2, b - FG_ROWS / 2); if (d < bd) { bd = d; best = [X, Y]; } }
      if (best) isle(best[0] + 0.5, best[1] + 0.5, 3.6); }
   
    // Round 556 (owner: "buildings need to be floating in the clouds"): in the sky blocks, floating islets for single buildings,
    // set off from every road by a cell of sky (scenery: not joined to a street, so not walked on and never an object's spot)
    for (let i = 0; i < blocks.length; i++) { if (pick.has(i)) continue; const cells = blocks[i]; if (cells.length < 120) continue; const inB = new Set(cells.map(([x, y]) => x + ',' + y));
      const tries = cells.length > 260 ? 2 : 1; for (let n = 0; n < tries; n++) { if (rnd() > T.isletChance) continue;
        const w = 10 + Math.floor(rnd() * 3), h = 10 + Math.floor(rnd() * 3), spots = [];
        for (const [x, y] of cells) { let ok = true; for (let b = -1; b <= h && ok; b++) for (let a = -1; a <= w; a++) { const k = (x + a) + ',' + (y + b); if (!inB.has(k) || at(x + a, y + b)) { ok = false; break; } } if (ok) spots.push([x, y]); }
        if (!spots.length) continue; const [x0, y0] = spots[Math.floor(rnd() * spots.length)];
        for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const corner = (a === 0 || a === w - 1) && (b === 0 || b === h - 1); if (!corner) L[(y0 + b) * CW + x0 + a] = 1; } } }
    // an island's edge facing the sky wavers (seeded noise, two cells deep at most), so islands aren't plain rectangles; its
    // ground beside the roads stays
    for (let pass = 0; pass < 2; pass++) { const cut = []; for (const i of pick) for (const [x, y] of blocks[i]) { if (!L[y * CW + x]) continue;
        let sky = false, nearRoad = false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const nx = x + a, ny = y + b; if (road(nx, ny)) nearRoad = true; else if (nx >= 0 && ny >= 0 && nx < CW && ny < CH && !L[ny * CW + nx]) sky = true; }
        if (sky && !nearRoad && chronoNoise(seed, 'isle-edge' + pass, x, y, 2.5) > 0.45) cut.push(y * CW + x); }
      for (const i of cut) L[i] = 0; }
    // the roads' junctions, bends and dead ends stand on land (a small island each)
    const run = (X, Y, dx, dy) => { let n = 1; for (let t = 1; road(X + dx * t, Y + dy * t); t++) n++; for (let t = 1; road(X - dx * t, Y - dy * t); t++) n++; return n; };
    for (let Y = 0; Y < CH; Y++) for (let X = 0; X < CW; X++) if (road(X, Y)) { const h = run(X, Y, 1, 0), v = run(X, Y, 0, 1);
      const inner = X % FG_COLS > 1 && X % FG_COLS < FG_COLS - 2 && Y % FG_ROWS > 1 && Y % FG_ROWS < FG_ROWS - 2, end = inner && ((h > v && (!road(X + 1, Y) || !road(X - 1, Y))) || (v > h && (!road(X, Y + 1) || !road(X, Y - 1))));
      if ((h >= 5 && v >= 5) || end) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (X + a >= 0 && Y + b >= 0 && X + a < CW && Y + b < CH) L[(Y + b) * CW + X + a] = 1; }
    // the 50px cells: land where half its ground is island, or a road beside an island
    const toLand = () => { land.clear();
      // a road cell is on an island when, walking straight across the road from it either way, the first ground is island:
      // the road's whole width is then dry (a 50px cell holding any of it is land), never half a road over the sky
      const dryRoad = (X, Y) => { if (at(X, Y)) return true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let t = 1; while (t < 6 && road(X + dx * t, Y + dy * t)) t++; const nx = X + dx * t, ny = Y + dy * t; if (t < 6 && at(nx, ny)) return true; } return false; };
      for (let y = 0; y < CH / 2; y++) for (let x = 0; x < CW / 2; x++) { let n = 0, dr = false;
        for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const X = x * 2 + a, Y = y * 2 + b; if (road(X, Y)) { if (dryRoad(X, Y)) dr = true; } else if (at(X, Y)) n++; }
        if (dr || n >= 2) land.add(x + ',' + y); }
      // Round 556 (owner: the edges were "no good"): smooth the islands' outlines on their 50px cells, so the edge laid along
      // them runs straight: a cell is land where most of its 3x3 neighbourhood is (two passes; notches fill, one-cell spurs and
      // slivers go), always where a dry road crosses it, never where only sky-crossing road is (a bridge stays a bridge)
      const roadIn = (x, y, dryOnly) => { for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const X = x * 2 + a, Y = y * 2 + b; if (road(X, Y) && (!dryOnly || dryRoad(X, Y))) return true; } return false; };
      for (let pass = 0; pass < 2; pass++) { const next = new Set();
        for (let y = -1; y <= CH / 2; y++) for (let x = -1; x <= CW / 2; x++) { let n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (land.has((x + a) + ',' + (y + b))) n++;
          const k = x + ',' + y; if (roadIn(x, y, true) || (n >= 5 && !(roadIn(x, y, false) && !land.has(k)))) next.add(k); }
        land.clear(); for (const k of next) land.add(k); } };
    toLand(); T.isleStats = { first: land.size }; // (how much land the blocks gave, and after the stepping islands: for QA)
    // every road over the sky a clean crossing: where one isn't, a stepping island at its middle (or over its corner), again
    // until none is left
    for (let pass = 0; pass < 12; pass++) { const wet = new Set(); for (let Y = 0; Y < CH; Y++) for (let X = 0; X < CW; X++) if (road(X, Y) && !dry(X, Y)) wet.add(X + ',' + Y);
      const fix = [], boxes = [], sn = new Set(); for (const k0 of wet) { if (sn.has(k0)) continue; const st = [k0], g = []; sn.add(k0);
        while (st.length) { const k = st.pop(), [x, y] = k.split(',').map(Number); g.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (x + dx) + ',' + (y + dy); if (wet.has(n) && !sn.has(n)) { sn.add(n); st.push(n); } } }
        const x0 = Math.min(...g.map(c => c[0])), x1 = Math.max(...g.map(c => c[0])), y0 = Math.min(...g.map(c => c[1])), y1 = Math.max(...g.map(c => c[1])), w = x1 - x0 + 1, h = y1 - y0 + 1;
        const on = (x, y) => road(x, y) && !wet.has(x + ',' + y), sides = { ew: 0, ns: 0 }; for (const [x, y] of g) { if (on(x - 1, y) || on(x + 1, y)) sides.ew++; if (on(x, y - 1) || on(x, y + 1)) sides.ns++; }
        const ends = sides.ew ? [x0 - 1, x1 + 1].map(x => g.some(([, y]) => on(x, y))) : [y0 - 1, y1 + 1].map(y => g.some(([x]) => on(x, y)));
        const cx = (x0 + x1 + 1) / 4, cy = (y0 + y1 + 1) / 4, near = boxes.some(q => x0 <= q[2] + 5 && x1 >= q[0] - 5 && y0 <= q[3] + 5 && y1 >= q[1] - 5);
        if ((sides.ew && sides.ns) || Math.min(w, h) > 4 || Math.max(w, h) > 16 || Math.max(w, h) < 3 || !ends.every(Boolean) || !(sides.ew || sides.ns) || near) fix.push([cx, cy, Math.max(w, h) < 3 ? 1.6 : 2.6]); else boxes.push([x0, y0, x1, y1]); }
      if (!fix.length) break; for (const [cx, cy, r] of fix) isle(cx * 2, cy * 2, r); toLand(); T.isleStats.pass = pass; }
    T.isleStats.final = land.size; const set = new Set(); for (let y = -3; y < (my + 1) * CG_ROWS + 3; y++) for (let x = -3; x < (mx + 1) * CG_COLS + 3; x++) if (!land.has(x + ',' + y)) set.add(x + ',' + y);
    T.riverCache = { ck, set }; return set; },
  noParks: true, oasis: false, alleyVerge: false, lampGlow: .14, parkDim: 'rgba(10,0,20,.06)', floorRange: [2, 3], landmarkLot: 380, landmarkW: 300,
  tex: {'pipes': 'surfaces/ground/sk-slabs', 'overgrowth': 'surfaces/ground/sk-slabs', 'sand': 'surfaces/ground/sk-slabs', 'floor': 'surfaces/ground/sk-slabs', 'gravel': 'surfaces/ground/sk-slabs', 'yard': 'surfaces/ground/sk-slabs', 'yard-cargo': 'surfaces/ground/sk-slabs', 'yard-rubble': 'surfaces/ground/sk-slabs', 'yard-market': 'surfaces/ground/sk-slabs', 'pavement-old': 'surfaces/ground/sk-slabs', 'ground': 'surfaces/ground/sk-slabs', 'rubble-big': 'surfaces/ground/sk-slabs', 'chasm': 'surfaces/water/sk-clouds', 'water': 'surfaces/water/sk-clouds', 'road-wet': 'surfaces/road/sk-road'} /* Round 841 (owner: a white, silver and sapphire city over the clouds; Round 556/583: one ground under everything): the white marble slabs for islands, squares and yards, the pale grey street, the cloud sea for the sky */,
  texScale: {'chasm': 0.4, 'gravel': 0.22, 'floor': 0.22, 'yard': 0.22, 'yard-cargo': 0.22, 'yard-rubble': 0.22, 'yard-market': 0.22, 'ground': 0.22, 'pavement-old': 0.22, 'plaza': 0.22, 'sand': 0.22, 'water': 0.4, 'overgrowth': 0.22, 'pipes': 0.22, 'rubble-big': 0.22, 'road-wet': 0.35, 'surfaces/sidewalk/sk-slabs': 0.22} /* (Round 583: one ground at one size, so its slabs run on unbroken; Round 841: the marble slabs about half the hero's height) */,
  kerb: ['#1a2a3a', '#eef4fb', '#7ea6d6'], yardRim: ['#1a2a3a', '#dbe8f6'], groundShade: 'rgba(0,30,60,.04)' /* Round 583 (owner: blue and cool steel, not pink or purple) */, lamp: '190,230,255', vignette: '8,24,48',
  tdArt: { wall: [], roof: [], shop: [], 'market-wall': [], 'market-roof': [], 'market-shop': [], 'home-wall': [], 'home-roof': [], 'home-shop': [], 'tech-wall': [], 'tech-roof': [], 'tech-shop': [], 'garden-wall': [], 'garden-roof': [], 'garden-shop': [],
    curb: ['sk-kerb'], 'park-edge': ['sk-planter-rim'], 'yard-edge': ['sk-step'] /* (Round 587: an opaque edge, not a see-through rail) */, 'bridge-edge': ['sk-rail'], bridge: ['n-a', 'n-mid', 'n-b', 's-a', 's-mid', 's-b', 'w-a', 'w-mid', 'w-b', 'e-a', 'e-mid', 'e-b'] /* Round 841: rails (Round 808) */, sidewalk: ['sk-slabs'], park: [], 'waterfront-edge': ['sk-rim'] /* (Round 584: the islands' edge on the open sky) */,
    'mall-wall': [], 'mall-roof': [], 'mall-shop': [], 'roof-hole': [], 'ruin-wall': [], rubble: [], 'traffic-light': ['sk-beacon'], 'prop-ac': [], 'prop-skylight': [], 'prop-heater': [], 'sign-h': [], 'sign-v': [],
    'prop-vent': [], 'prop-tank': [], 'prop-stairs': [], 'prop-solar': [] /* (rooftop kit goes on generated roofs only; every Sky Isles building is a picture) */,
    car: ['sk-skiff', 'sk-hover-van', 'sk-air-taxi', 'sk-hover-bike'], tree: ['sk-round-tree', 'sk-blossom-tree', 'sk-silver-tree', 'sk-cypress'], lamp: ['sk-street-lamp'], 'sign-traffic': ['sk-sign-post'],
    cargo: ['sk-cargo-pods', 'sk-hover-pallet', 'sk-drone-pad', 'sk-cargo-crane', 'sk-fuel-rack', 'sk-sail-cart', 'sk-kiosk', 'sk-map-kiosk', 'sk-vending'], clutter: ['sk-bench', 'sk-planter', 'sk-recycle-bin', 'sk-crate-pile', 'sk-bollard', 'sk-flag-pole', 'sk-potted-tree', 'sk-shrubs'],
    'ruinpic-garden': ['sk-shattered-glasshouse', 'sk-fallen-library', 'sk-broken-belfry'], 'ruinpic-homes': ['sk-broken-block', 'sk-cracked-villa'], 'ruinpic-tech': ['sk-burnt-engine', 'sk-snapped-spire', 'sk-crashed-gondola'], 'ruinpic-market': ['sk-wrecked-hall', 'sk-broken-gate'],
    'parkpic-garden': ['sk-ring-garden', 'sk-tree-path', 'sk-blossom-strip', 'sk-flower-beds', 'sk-stepping-stones'], 'parkpic-homes': ['sk-pool-court', 'sk-potted-walk', 'sk-reflecting-pool', 'sk-herb-garden'], 'parkpic-market': ['sk-lantern-garden', 'sk-fountain-court', 'sk-cushion-terrace'], 'parkpic-tech': ['sk-sky-terrace', 'sk-bench-lawn', 'sk-shrub-garden'],
    underside: ['mid-1', 'mid-2', 'mid-3', 'mid-4', 'mid-5', 'mid-6', 'left-1', 'left-2', 'left-3', 'right-1', 'right-2', 'right-3', 'whole-1', 'whole-2', 'whole-3', 'whole-4', 'whole-5', 'whole-6'], islet: ['islet-1', 'islet-2', 'islet-3', 'islet-4', 'islet-5', 'islet-6', 'islet-7', 'islet-8', 'islet-9', 'islet-10', 'islet-11', 'islet-12', 'rock-1', 'rock-2', 'rock-3', 'rock-4', 'rock-5', 'rock-6'] /* Round 841: genSkyUndersides, genSkyIslets (tools/cut_sky_undersides.py) */,
    landmark: ['sk-sky-heart', 'sk-terrace-spire', 'sk-guardian', 'sk-fountain'], cloud: ['round-puff', 'long-bank', 'puff-trio', 'wisp', 'heart', 'torn', 'tower', 'twin-wisps', 'small-puff', 'scallop', 'curl', 'lobed'] /* Round 553: loose clouds over the sky */,
    'building-market': ['sk-market-hall', 'sk-food-hall', 'sk-ticket-tower', 'sk-traders-house', 'sk-bazaar-arcade', 'sk-shop-spire'], 'building-homes': ['sk-terrace-apts', 'sk-townhouses', 'sk-tower-house', 'sk-dome-villa', 'sk-apartment-court', 'sk-slim-house', 'sk-bathhouse'],
    'building-tech': ['sk-engine-hall', 'sk-airship-dock', 'sk-beacon-house', 'sk-weather-station', 'sk-refinery', 'sk-lift-station', 'sk-observatory', 'sk-relay-tower'], 'building-garden': ['sk-conservatory', 'sk-garden-pavilion', 'sk-bell-tower', 'sk-hydro-farm', 'sk-chapel-hall', 'sk-library', 'sk-greenhouse-tower'] } /* Round 841: the owner's white, silver and sapphire sheets (tools/art-refresh/sky-v2/prompts.md) */,
  roofKit: {}, doorWalls: [],
  landmarkAspect: { 'sk-sky-heart': 0.8549, 'sk-terrace-spire': 0.757, 'sk-guardian': 0.6842, 'sk-fountain': 0.9512 }, landmarkPx: { 'sk-sky-heart': 324, 'sk-terrace-spire': 324, 'sk-guardian': 286, 'sk-fountain': 312 },
  cargoSize: { 'sk-cargo-pods': [90, 1.013], 'sk-hover-pallet': [84, 1.057], 'sk-drone-pad': [80, 1.187], 'sk-cargo-crane': [92, 0.946], 'sk-fuel-rack': [78, 0.936], 'sk-sail-cart': [84, 1.381], 'sk-kiosk': [84, 0.932], 'sk-map-kiosk': [62, 0.437], 'sk-vending': [64, 0.593] } /* [longer side px, width / height] against the ~60px hero */,
  yardSets: { cargo: ['sk-cargo-pods', 'sk-hover-pallet', 'sk-drone-pad', 'sk-cargo-crane', 'sk-fuel-rack'], market: ['sk-kiosk', 'sk-map-kiosk', 'sk-vending', 'sk-sail-cart'] },
  clutterH: { 'sk-bench': 32, 'sk-planter': 32, 'sk-recycle-bin': 36, 'sk-crate-pile': 38, 'sk-bollard': 30, 'sk-flag-pole': 72, 'sk-potted-tree': 50, 'sk-shrubs': 30 },
  // Round 841: rail bridges (Round 808): the street runs on over the sky and a rail is laid along each side of it (props/bridge/,
  // tools/cut_sky_rails.py; the bar's offsets in each rail's own px: n its bottom, s its top, w its east edge, e its west edge)
  undersideScale: 0.25, skyFlyers: [['car', 'sk-air-taxi', 58], ['car', 'sk-skiff', 64], ['cargo', 'sk-hover-pallet', 54]] /* Round 842: until the sky traffic sheet comes (owner: "dont place motorcycles in the clouds": no hover bike) */, bridgeRails: 0.2, railDims: { n: [168, 157], s: [189, 90], w: [92, 80], e: [92, 12] }, bridgeRoadOver: true, bridgeKerbClear: 8, bridgeFitBank: false });
// =====================================================================
// Round 552 (owner: "lets do whatever will yield us consistent results across worlds when using our procedural algorithm"):
// Elaris, the forest, on the generator: the Sky Isles' room hooks on Elaris's own rooms (TILE_WORLD_DATA.wilds.layout) and the
// owner's forest art (assets/environment/wilds-gen/, Rounds 549-550). Three lakes from the journey's seed take the place of the
// rivers (the same machinery: nothing is built on their muddy banks, a road crossing one is the boardwalk bridge).
// Round 843 (owner, with tools/art-refresh/elaris-v2/reference.webp: "techno future vibes with high tech ruins and also sprawling
// podlike city"): the owner's graphite, teal and amber pod city in the forest. Its lakes end at a stone rim on the grid (GEN.skyEdge,
// as the Sky Isles' islands do), roads cross them on rail bridges, and lake pieces (lilies, boats, islets, sunken ruins) float on them.
// =====================================================================
GEN_THEMES.wilds = Object.assign({}, GEN_THEMES.sky, genTileRooms('wilds'), { id: 'wilds', skyFlyers: [['lake', 'lily-pads', 50], ['lake', 'blue-lily', 54], ['lake', 'teal-lotus', 54], ['lake', 'autumn-leaves', 46], ['lake', 'lily-drift', 56], ['lake', 'moss-ring', 48], ['lake', 'mossy-log', 54], ['lake', 'lantern-raft', 46], ['lake', 'lantern-ring', 50], ['lake', 'golden-leaves', 46], ['lake', 'ripples', 44], ['lake', 'seed-pods', 36], ['lake', 'buoy', 28], ['lake', 'reeds', 36], ['lake', 'boulder', 40], ['lake', 'stepping-stones', 50], ['lake', 'marker-post', 22], ['lake', 'mushroom-rocks', 40], ['lake', 'sunken-pod', 60], ['lake', 'drowned-spire', 30], ['lake', 'broken-arch', 54], ['lake', 'sunken-car', 60], ['lake', 'toppled-pillar', 56], ['lake', 'hatch', 40], ['lake', 'islet-orange', 66], ['lake', 'islet-maple', 68], ['lake', 'islet-ferns', 66], ['lake', 'islet-fir', 60], ['lake', 'islet-shrine', 66], ['lake', 'islet-birch', 62], ['lake', 'rowboat', 54], ['lake', 'hover-boat', 60], ['lake', 'tour-pod', 50], ['lake', 'swans', 48], ['lake', 'ducks', 38], ['lake', 'fish', 34]] /* Round 843: Elaris's lakes dressed with the owner's lake pieces (genSkyTraffic: one may stand in each skyFlyStep cell of open water) */, skyFlyStep: 80, skyFlyChance: 0.9, skyFlyGap: 6, blastShare: 0.32, ruinOut: 0.14, yardsGrow: true, overgrowth: { trails: { tiles: 'trail', step: 80, period: 4.5, band: 0.1, lone: false } /* Round 847 */, holes: 0.74, holePeriod: 2.2, tiles: 'moss', fill: ['park', 'el-forest-floor'], step: 100, period: 6, fine: 1.7, broad: 0.65, cut: 0.52, nearBonus: 0.1, roadCut: 0.22, near: 100, fringe: 7, tints: ['rgba(0,40,30,.22)', 'rgba(0,0,0,0)', 'rgba(255,255,255,0)', 'rgba(150,170,0,.07)', 'rgba(255,120,20,.1)'], tintPeriod: 4, pieceChance: 0.85, pieces: [['growth', 'g-fern', 41], ['growth', 'g-grass', 36], ['growth', 'g-blueflowers', 36], ['growth', 'g-tealshrooms', 34], ['growth', 'g-autumnshrub', 41], ['growth', 'g-flowerring', 46], ['growth', 'g-roots', 60], ['growth', 'g-ivy', 46], ['growth', 'g-berryvine', 43], ['growth', 'g-leafpile', 43], ['growth', 'g-sporemoss', 48], ['growth', 'g-rootknot', 55], ['growth', 'g-slabs', 60], ['growth', 'g-stones', 48], ['growth', 'g-column', 67], ['growth', 'g-panel', 53], ['growth', 'g-rubble', 50], ['growth', 'g-planter', 43], ['growth', 'g-lamp', 70], ['growth', 'g-scooter', 55], ['growth', 'g-drone', 38], ['growth', 'g-cable', 46], ['growth', 'g-hatch', 48], ['growth', 'g-lightpanel', 48], ['growth', 'g-bench', 55], ['growth', 'g-puddle', 60], ['growth', 'g-fairyring', 50], ['growth', 'g-pinecones', 36], ['growth', 'g-nest', 36], ['growth', 'g-statue', 46]] /* Round 846: the owner's 30 overgrowth pieces (props/growth/) */ }, parkShare: 12, clutterGap: 100, clutterTake: 0.8 /* (Round 843, owner: "an overgrown techno city partially in ruins") */, railDims: { n: [186, 172], s: [217, 98], w: [118, 105], e: [117, 12] } /* Round 843: the owner's graphite lake rails (tools/cut_sky_rails.py, TRIM_FEET=1) */, furnitureAspect: { lamp: 0.381, 'traffic-light': 0.215, 'sign-traffic': 0.346, 'el-banner-pole': 0.347, 'el-bench': 1.083, 'el-bollard': 0.429, 'el-crate-pile': 1.057, 'el-ferns': 1.159, 'el-flame-shrub': 1.205, 'el-glow-mushrooms': 1.158, 'el-planter': 1.09, 'el-potted-tree': 0.753, 'el-recycle-bin': 0.611 } /* Round 663: its own pictures' proportions (checked by tests/gen-theme-contract.test.cjs) */, art: 'assets/environment/wilds-gen/', version: () => '847' /* Round 843: the techno-future forest city; its lakes end at a stone rim (GEN.skyEdge) */, shoreGap: 3, plainSea: true, noDocks: false, samePics: [['surfaces/ground/el-paving', 'surfaces/sidewalk/el-paving']] /* (one paving picture in two files) */, skyEdge: true /* Round 843: a lake is exactly its cells, edged on the grid by the stone rim (isleEdge), crossed by rail bridges */, isleEdge: ['waterfront-edge', 'el-shore'], isleEdgeT: 12, isleShare: undefined, isletChance: undefined, undersideScale: undefined,
  // three lakes (50px world cells), one in each third of the forest from west to east, each a rounded shape with a wavy
  // shore, kept small enough that a road crossing one is a bridge (cityBridgeSpans takes crossings of up to 20 cells of 25px)
  rivers: seed => { const T = GEN_THEMES.wilds, ck = String(seed); if (T.riverCache && T.riverCache.ck === ck) return T.riverCache.set;
    const keys = T.keys(), set = new Set(), rnd = chronoRng(ck + ':lakes'); // (seeded: chronoHash of keys that differ only in their last letter comes out almost the same)
    let mx = 0, my = 0; for (const k of keys) { const [x, y] = k.split(',').map(Number); mx = Math.max(mx, x); my = Math.max(my, y); }
    const NXc = (mx + 1) * CG_COLS, NYc = (my + 1) * CG_ROWS;
    // the roads come first (a room's roads never read the terrain): a lake is kept only where every road over it is a
    // straight crossing a bridge can carry (no junction or bend on the water), clear of the middle of the start and boss rooms
    const plans = {}, road = (X, Y) => { const k = Math.floor(X / FG_COLS) + ',' + Math.floor(Y / FG_ROWS); if (!(k in plans)) plans[k] = keys.includes(k) ? genWith('wilds', () => chronoRoomPlan(seed, k, { roadsOnly: true })) : null;
      const pl = plans[k]; return !!(pl && pl.floor[(Y - Math.floor(Y / FG_ROWS) * FG_ROWS) * FG_COLS + X - Math.floor(X / FG_COLS) * FG_COLS]); };
    const keep = T.landing().map(k => k.split(',').map(Number)).map(([x, y]) => [x * CG_COLS + 4, y * CG_ROWS + 2, x * CG_COLS + 12, y * CG_ROWS + 8]);
    const taken = new Set(), fits = cells => { if (cells.some(c => taken.has(c[0] + ',' + c[1]) || keep.some(r => c[0] >= r[0] && c[0] < r[2] && c[1] >= r[1] && c[1] < r[3]) || !keys.includes(Math.floor(c[0] / CG_COLS) + ',' + Math.floor(c[1] / CG_ROWS)))) return false;
      const wet = new Set(); for (const [x, y] of cells) for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) if (road(x * 2 + a, y * 2 + b)) wet.add((x * 2 + a) + ',' + (y * 2 + b));
      const seen = new Set(), boxes = []; for (const k0 of wet) { if (seen.has(k0)) continue; const q = [k0], g = []; seen.add(k0);
        while (q.length) { const k = q.pop(), [x, y] = k.split(',').map(Number); g.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (x + dx) + ',' + (y + dy); if (wet.has(n) && !seen.has(n)) { seen.add(n); q.push(n); } } }
        const x0 = Math.min(...g.map(c => c[0])), x1 = Math.max(...g.map(c => c[0])), y0 = Math.min(...g.map(c => c[1])), y1 = Math.max(...g.map(c => c[1])), w = x1 - x0 + 1, h = y1 - y0 + 1;
        if (Math.min(w, h) > 4 || Math.max(w, h) > 18) return false;
        // the road goes on past the water at both ends (a road that stops in the lake would leave a bridge to nowhere)
        const on = (x, y) => road(x, y) && !wet.has(x + ',' + y);
        // a crossing covers the road's whole width: dry road touches it only at its two ends, all at one side pair (a road that
        // only grazes the shore, or meets another on the water, has dry road beside it too)
        const sides = { ew: 0, ns: 0 }; for (const [x, y] of g) { if (on(x - 1, y) || on(x + 1, y)) sides.ew++; if (on(x, y - 1) || on(x, y + 1)) sides.ns++; }
        if (sides.ew && sides.ns) return false;
        const ends = sides.ew ? [x0 - 1, x1 + 1].map(x => g.some(([, y]) => on(x, y))) : [y0 - 1, y1 + 1].map(y => g.some(([x]) => on(x, y)));
        if (!ends.every(Boolean)) return false;
        // and two crossings never meet (no bridge corner)
        if (boxes.some(b => x0 <= b[2] + 6 && x1 >= b[0] - 6 && y0 <= b[3] + 6 && y1 >= b[1] - 6)) return false; boxes.push([x0, y0, x1, y1]); }
      return boxes.length + 1; }; // (1 + its crossings; false where it doesn't fit)
    const lake = [];
    for (let i = 0; i < 3; i++) { for (let t = 0; t < 40; t++) { const cx = NXc * (i + 0.1 + 0.8 * rnd()) / 3, cy = NYc * (0.15 + 0.7 * rnd()), rx = 3 + 0.8 * rnd(), ry = 3 + 0.8 * rnd(), p = 6.283 * rnd(), q = 6.283 * rnd(), cells = [];
      for (let y = Math.floor(cy - ry * 1.4); y <= Math.ceil(cy + ry * 1.4); y++) for (let x = Math.floor(cx - rx * 1.4); x <= Math.ceil(cx + rx * 1.4); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, ang = Math.atan2(dy, dx), wob = 1 + 0.16 * Math.sin(3 * ang + p) + 0.08 * Math.sin(5 * ang + q);
        if (Math.hypot(dx, dy) <= wob) cells.push([x, y]); }
      const f = fits(cells); if (f && !lake[i]) lake[i] = cells; if (f > 1) { lake[i] = cells; break; } } // (a lake with a boardwalk over it first, as Elaris's lakes always had)
      if (lake[i]) for (const [x, y] of lake[i]) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) taken.add((x + a) + ',' + (y + b)); }
    for (const cells of lake) if (cells) for (const [x, y] of cells) set.add(x + ',' + y);
    T.riverCache = { ck, set }; return set; },
  noParks: false /* (forest gardens: the forest floor, trees and planter rims) */, squareCells: 5, oasis: false, alleyVerge: false, lampGlow: .12, parkDim: 'rgba(0,20,10,.05)', floorRange: [2, 3], landmarkLot: 380, landmarkW: 300,
  roadDim: 'rgba(0,10,20,.06)', groundDim: 'rgba(0,16,12,.04)', pavingDim: 'rgba(0,16,12,.04)',
  tex: { pipes: 'surfaces/ground/el-paving', overgrowth: 'surfaces/ground/el-paving', sand: 'surfaces/ground/el-paving', floor: 'surfaces/ground/el-paving', gravel: 'surfaces/ground/el-paving', 'pavement-old': 'surfaces/ground/el-paving', ground: 'surfaces/ground/el-paving', 'rubble-big': 'surfaces/ground/el-paving', yard: 'surfaces/lot/el-hex', 'yard-cargo': 'surfaces/lot/el-hex', 'yard-rubble': 'surfaces/lot/el-hex', 'yard-market': 'surfaces/market-floor/el-plaza', chasm: 'surfaces/water/el-lake', water: 'surfaces/water/el-lake', 'road-wet': 'surfaces/road/el-street' } /* Round 843 (owner: "techno future vibes with high tech ruins and also sprawling podlike city"): graphite paving with teal studs, hex-paved yards, circuit-inlaid market floors, the dark street, the teal lake */,
  texScale: { chasm: 0.4, water: 0.4, gravel: 0.22, floor: 0.22, ground: 0.22, 'pavement-old': 0.22, plaza: 0.22, sand: 0.22, overgrowth: 0.22, pipes: 0.22, 'rubble-big': 0.22, yard: 0.25, 'yard-cargo': 0.25, 'yard-rubble': 0.25, 'yard-market': 0.28, 'road-wet': 0.35, park: 0.3, 'surfaces/sidewalk/el-paving': 0.22, 'surfaces/park/el-forest-floor': 0.3 },
  kerb: ['#141c1e', '#c8d4d6', '#4fc8d0'], yardRim: ['#141c1e', '#9fb0aa'], groundShade: 'rgba(0,30,20,.04)', lamp: '255,210,140', vignette: '6,24,18',
  tdArt: { wall: [], roof: [], shop: [], 'market-wall': [], 'market-roof': [], 'market-shop': [], 'home-wall': [], 'home-roof': [], 'home-shop': [], 'tech-wall': [], 'tech-roof': [], 'tech-shop': [], 'garden-wall': [], 'garden-roof': [], 'garden-shop': [],
    curb: ['el-kerb'], 'park-edge': ['el-planter-rim'], 'yard-edge': ['el-step'], 'bridge-edge': [], bridge: ['n-a', 'n-mid', 'n-b', 's-a', 's-mid', 's-b', 'w-a', 'w-mid', 'w-b', 'e-a', 'e-mid', 'e-b'] /* Round 843: lake rails (Round 808) */, sidewalk: ['el-paving'], park: ['el-forest-floor'], 'waterfront-edge': ['el-shore'] /* (the lakes' stone rim) */,
    'mall-wall': [], 'mall-roof': [], 'mall-shop': [], 'roof-hole': [], 'ruin-wall': [], rubble: [], 'traffic-light': ['el-beacon'], 'prop-ac': [], 'prop-skylight': [], 'prop-heater': [], 'sign-h': [], 'sign-v': [],
    'prop-vent': [], 'prop-tank': [], 'prop-stairs': [], 'prop-solar': [] /* (rooftop kit goes on generated roofs only; every Elaris building is a picture) */,
    car: ['el-hover-car', 'el-hover-truck', 'el-pod-taxi', 'el-hover-cart'], tree: ['el-orange-tree', 'el-red-maple', 'el-fir', 'el-lantern-tree', 'el-gold-tree', 'el-blue-blossom-tree', 'el-ring-tree', 'el-birch'], lamp: ['el-street-lamp'], 'sign-traffic': ['el-sign-post'],
    cargo: ['el-cargo-pods', 'el-hover-pallet', 'el-drone-pad', 'el-cargo-crane', 'el-power-cells', 'el-log-sled', 'el-fruit-stall', 'el-map-kiosk', 'el-vending'], clutter: ['el-bench', 'el-planter', 'el-recycle-bin', 'el-crate-pile', 'el-bollard', 'el-banner-pole', 'el-potted-tree', 'el-ferns', 'el-glow-mushrooms', 'el-flame-shrub'],
    'ruinpic-garden': ['el-broken-dome', 'el-cracked-vault'], 'ruinpic-homes': ['el-broken-flats', 'el-burst-tower'], 'ruinpic-tech': ['el-dead-core', 'el-snapped-spire', 'el-fallen-relay'], 'ruinpic-market': ['el-toppled-pod', 'el-crashed-ship', 'el-broken-gate'],
    'parkpic-garden': ['el-ring-garden', 'el-fern-path', 'el-maple-strip', 'el-flower-beds', 'el-stepping-stones'], 'parkpic-homes': ['el-moss-court', 'el-potted-walk', 'el-reflecting-pool', 'el-herb-garden'], 'parkpic-market': ['el-lantern-garden', 'el-fountain-court', 'el-rest-terrace'], 'parkpic-tech': ['el-star-terrace', 'el-bench-lawn', 'el-shrub-garden'],
    trail: ['t00', 't01', 't02', 't03', 't04', 't05', 't06', 't07', 't08', 't09', 't10', 't11', 't12', 't13', 't14', 't15'] /* Round 847: GEN.overgrowth.trails */, growth: ['g-fern', 'g-grass', 'g-blueflowers', 'g-tealshrooms', 'g-autumnshrub', 'g-flowerring', 'g-roots', 'g-ivy', 'g-berryvine', 'g-leafpile', 'g-sporemoss', 'g-rootknot', 'g-slabs', 'g-stones', 'g-column', 'g-panel', 'g-rubble', 'g-planter', 'g-lamp', 'g-scooter', 'g-drone', 'g-cable', 'g-hatch', 'g-lightpanel', 'g-bench', 'g-puddle', 'g-fairyring', 'g-pinecones', 'g-nest', 'g-statue'] /* Round 846: GEN.overgrowth.pieces */, moss: ['m01', 'm02', 'm03', 'm04', 'm05', 'm06', 'm07', 'm08', 'm09', 'm10', 'm11', 'm12', 'm13', 'm14', 'm15', 'm16'] /* Round 844: the overgrowth's dual-grid tiles (GEN.overgrowth) */, underside: [], islet: [], cloud: [], lake: ['lily-pads', 'blue-lily', 'teal-lotus', 'autumn-leaves', 'lily-drift', 'moss-ring', 'mossy-log', 'lantern-raft', 'lantern-ring', 'golden-leaves', 'ripples', 'seed-pods', 'buoy', 'reeds', 'boulder', 'stepping-stones', 'marker-post', 'mushroom-rocks', 'sunken-pod', 'drowned-spire', 'broken-arch', 'sunken-car', 'toppled-pillar', 'hatch', 'islet-orange', 'islet-maple', 'islet-ferns', 'islet-fir', 'islet-shrine', 'islet-birch', 'rowboat', 'hover-boat', 'tour-pod', 'swans', 'ducks', 'fish'] /* Round 843: genSkyTraffic's pieces (skyFlyers) */,
    landmark: ['el-elder-tree', 'el-pod-tower', 'el-guardian', 'el-fountain'],
    'building-market': ['el-market-hall', 'el-food-hall', 'el-trader-tower', 'el-repair-shop', 'el-canopy-arcade', 'el-tea-house', 'el-lantern-workshop'], 'building-homes': ['el-pod-flats', 'el-pod-row', 'el-pod-house', 'el-forest-cottage', 'el-apartment-court', 'el-pod-spire', 'el-bathhouse'],
    'building-tech': ['el-power-hall', 'el-relay-station', 'el-cooling-tower', 'el-data-spire', 'el-bio-lab', 'el-lift-station', 'el-rail-station', 'el-beacon-spire'], 'building-garden': ['el-greenhouse', 'el-seed-vault', 'el-water-tower', 'el-hydro-tower', 'el-archive', 'el-vine-spire'] } /* Round 843: the owner's techno-future forest city (tools/art-refresh/elaris-v2/prompts.md) */,
  roofKit: {}, doorWalls: [],
  landmarkAspect: { 'el-elder-tree': 0.915, 'el-pod-tower': 0.6258, 'el-guardian': 0.6247, 'el-fountain': 1.0032 }, landmarkPx: { 'el-elder-tree': 410, 'el-pod-tower': 281, 'el-guardian': 238, 'el-fountain': 309 },
  cargoSize: { 'el-cargo-pods': [88, 0.978], 'el-hover-pallet': [84, 0.947], 'el-drone-pad': [82, 1.274], 'el-cargo-crane': [92, 0.916], 'el-power-cells': [78, 0.901], 'el-log-sled': [86, 1.154], 'el-fruit-stall': [84, 0.956], 'el-map-kiosk': [62, 0.446], 'el-vending': [64, 0.6] } /* [longer side px, width / height] against the ~60px hero */,
  yardSets: { cargo: ['el-cargo-pods', 'el-hover-pallet', 'el-drone-pad', 'el-cargo-crane', 'el-power-cells', 'el-log-sled'], market: ['el-fruit-stall', 'el-map-kiosk', 'el-vending'] },
  clutterH: { 'el-bench': 32, 'el-planter': 32, 'el-recycle-bin': 36, 'el-crate-pile': 38, 'el-bollard': 30, 'el-banner-pole': 72, 'el-potted-tree': 50, 'el-ferns': 34, 'el-glow-mushrooms': 36, 'el-flame-shrub': 34 } });
// Round 673: the lakes of Vespera's machinery (its three sea inlets, Round 610), shared with the Chronospire's crossed chasms: o.n lakes
// of radius o.r + o.rv * rnd (50px cells), each kept only where every road over it is a straight crossing a bridge can carry;
// with o.crossOnly a lake no road crosses is not kept (the Chronospire has its own pits for those)
function genLakeSet(id, seed, o) { const T = GEN_THEMES[id], ck = String(seed);
    const keys = T.keys(), set = new Set(), rnd = chronoRng(ck + o.tag); // (seeded: chronoHash of keys that differ only in their last letter comes out almost the same)
    let mx = 0, my = 0; for (const k of keys) { const [x, y] = k.split(',').map(Number); mx = Math.max(mx, x); my = Math.max(my, y); }
    const NXc = (mx + 1) * CG_COLS, NYc = (my + 1) * CG_ROWS;
    // the roads come first (a room's roads never read the terrain): a lake is kept only where every road over it is a
    // straight crossing a bridge can carry (no junction or bend on the water), clear of the middle of the start and boss rooms
    const plans = {}, road = (X, Y) => { const k = Math.floor(X / FG_COLS) + ',' + Math.floor(Y / FG_ROWS); if (!(k in plans)) plans[k] = keys.includes(k) ? genWith(id, () => chronoRoomPlan(seed, k, { roadsOnly: true })) : null;
      const pl = plans[k]; return !!(pl && pl.floor[(Y - Math.floor(Y / FG_ROWS) * FG_ROWS) * FG_COLS + X - Math.floor(X / FG_COLS) * FG_COLS]); };
    const keep = T.landing().map(k => k.split(',').map(Number)).map(([x, y]) => [x * CG_COLS + 4, y * CG_ROWS + 2, x * CG_COLS + 12, y * CG_ROWS + 8]);
    const taken = new Set(), fits = cells => { if (cells.some(c => taken.has(c[0] + ',' + c[1]) || keep.some(r => c[0] >= r[0] && c[0] < r[2] && c[1] >= r[1] && c[1] < r[3]) || !keys.includes(Math.floor(c[0] / CG_COLS) + ',' + Math.floor(c[1] / CG_ROWS)))) return false;
      const wet = new Set(); for (const [x, y] of cells) for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) if (road(x * 2 + a, y * 2 + b)) wet.add((x * 2 + a) + ',' + (y * 2 + b));
      const seen = new Set(), boxes = []; for (const k0 of wet) { if (seen.has(k0)) continue; const q = [k0], g = []; seen.add(k0);
        while (q.length) { const k = q.pop(), [x, y] = k.split(',').map(Number); g.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (x + dx) + ',' + (y + dy); if (wet.has(n) && !seen.has(n)) { seen.add(n); q.push(n); } } }
        const x0 = Math.min(...g.map(c => c[0])), x1 = Math.max(...g.map(c => c[0])), y0 = Math.min(...g.map(c => c[1])), y1 = Math.max(...g.map(c => c[1])), w = x1 - x0 + 1, h = y1 - y0 + 1;
        if (Math.min(w, h) > 4 || Math.max(w, h) > 18) return false;
        // the road goes on past the water at both ends (a road that stops in the lake would leave a bridge to nowhere)
        const on = (x, y) => road(x, y) && !wet.has(x + ',' + y);
        // a crossing covers the road's whole width: dry road touches it only at its two ends, all at one side pair (a road that
        // only grazes the shore, or meets another on the water, has dry road beside it too)
        const sides = { ew: 0, ns: 0 }; for (const [x, y] of g) { if (on(x - 1, y) || on(x + 1, y)) sides.ew++; if (on(x, y - 1) || on(x, y + 1)) sides.ns++; }
        if (sides.ew && sides.ns) return false;
        const ends = sides.ew ? [x0 - 1, x1 + 1].map(x => g.some(([, y]) => on(x, y))) : [y0 - 1, y1 + 1].map(y => g.some(([x]) => on(x, y)));
        if (!ends.every(Boolean)) return false;
        // and two crossings never meet (no bridge corner)
        if (boxes.some(b => x0 <= b[2] + 6 && x1 >= b[0] - 6 && y0 <= b[3] + 6 && y1 >= b[1] - 6)) return false; boxes.push([x0, y0, x1, y1]); }
      return boxes.length + 1; }; // (1 + its crossings; false where it doesn't fit)
    const lake = [];
    for (let i = 0; i < o.n; i++) { for (let t = 0; t < 40; t++) { const cx = NXc * (i + 0.1 + 0.8 * rnd()) / o.n, cy = NYc * (0.15 + 0.7 * rnd()), rx = o.r + o.rv * rnd(), ry = o.r + o.rv * rnd(), p = 6.283 * rnd(), q = 6.283 * rnd(), cells = [];
      for (let y = Math.floor(cy - ry * 1.4); y <= Math.ceil(cy + ry * 1.4); y++) for (let x = Math.floor(cx - rx * 1.4); x <= Math.ceil(cx + rx * 1.4); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, ang = Math.atan2(dy, dx), wob = 1 + 0.16 * Math.sin(3 * ang + p) + 0.08 * Math.sin(5 * ang + q);
        if (Math.hypot(dx, dy) <= wob) cells.push([x, y]); }
      const f = fits(cells); if (f && !lake[i] && !o.crossOnly) lake[i] = cells; if (f > 1) { lake[i] = cells; break; } } // (a lake with a boardwalk over it first, as Elaris's lakes always had)
      if (lake[i]) for (const [x, y] of lake[i]) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) taken.add((x + a) + ',' + (y + b)); }
    for (const cells of lake) if (cells) for (const [x, y] of cells) set.add(x + ',' + y);
    return set; }
GEN_THEMES.vespera = Object.assign({}, GEN_THEMES.sky, genTileRooms('vespera'), { id: 'vespera', skyFlyers: undefined, bridgeRails: undefined, railDims: undefined, bridgeRoadOver: undefined, bridgeKerbClear: undefined, bridgeFitBank: undefined, furnitureAspect: { lamp: 0.36, 'traffic-light': 0.41, 'sign-traffic': 0.58 } /* Round 663: its own pictures' proportions (checked by tests/gen-theme-contract.test.cjs) */, art: 'assets/environment/vespera-gen/', version: () => '817' /* Round 817 */, shoreGap: 3, plainSea: false, noDocks: false, buildFit: null, yardsBuild: false, samePics: null, skyEdge: false, isleEdge: null /* (not the Sky Isles' settings) */,
  // three lakes (50px world cells), one in each third of the forest from west to east, each a rounded shape with a wavy
  // shore, kept small enough that a road crossing one is a bridge (cityBridgeSpans takes crossings of up to 20 cells of 25px)
  rivers: seed => { const T = GEN_THEMES.vespera, ck = String(seed); if (T.riverCache && T.riverCache.ck === ck) return T.riverCache.set;
    const set = genLakeSet('vespera', seed, { tag: ':inlets', n: 3, r: 3, rv: 0.8 }); T.riverCache = { ck, set }; return set; },
  noParks: false /* (crystal and sea-grass gardens) */, squareCells: 5, oasis: false, alleyVerge: false, lampGlow: .06, parkDim: 'rgba(10,0,30,.06)', floorRange: [1, 2], landmarkLot: 380, landmarkW: 320,
  roadDim: 'rgba(40,20,0,.10)', groundDim: 'rgba(10,0,30,.06)', pavingDim: 'rgba(10,0,30,.06)',
  tex: { pipes: 'surfaces/plaza/crystal-gravel', chasm: 'surfaces/water/storm-sea', overgrowth: 'surfaces/plaza/crystal-gravel', water: 'surfaces/water/storm-sea', sand: 'surfaces/sand/wet-shore', floor: 'surfaces/plaza/slate-flags', 'road-wet': 'surfaces/road/golden-sand', gravel: 'surfaces/plaza/crystal-gravel', yard: 'surfaces/lot/dock-gravel', 'yard-cargo': 'surfaces/lot/dock-gravel', 'yard-rubble': 'surfaces/lot/dock-gravel', 'yard-market': 'surfaces/market-floor/sandstone', 'pavement-old': 'surfaces/ground/slate-rock', ground: 'surfaces/ground/slate-rock', 'rubble-big': 'surfaces/ground/slate-rock' },
  texScale: { chasm: 0.4, gravel: 0.35, floor: 0.35, yard: 0.35, ground: 0.4, 'road-wet': 0.4, 'pavement-old': 0.35, plaza: 0.35, sand: 0.4, water: 0.4, overgrowth: 0.35, pipes: 0.35 },
  kerb: ['#14121e', '#d8c38a', '#5a5470'], yardRim: ['#14121e', '#9a8fb8'], groundShade: 'rgba(20,0,40,.05)', lamp: '190,240,230', vignette: '20,10,40',
  tdArt: { wall: [], roof: [], shop: [], 'market-wall': [], 'market-roof': [], 'market-shop': [], 'home-wall': [], 'home-roof': [], 'home-shop': [], 'tech-wall': [], 'tech-roof': [], 'tech-shop': [], 'garden-wall': [], 'garden-roof': [], 'garden-shop': [],
    curb: ['stone-edge'], 'park-edge': ['crystal-rim'], 'yard-edge': ['driftwood-fence'], 'bridge-edge': ['pier-rail'], bridge: ['west', 'mid', 'east', 'north', 'vmid', 'south'], sidewalk: ['slate-rock'] /* (the ground between the roads) */, park: ['crystal-gravel'], 'waterfront-edge': [] /* (the sea wall strip waits, as Elaris's reed bank: Round 507) */,
    'mall-wall': [], 'mall-roof': [], 'mall-shop': [], 'roof-hole': [], 'ruin-wall': [], rubble: [], 'traffic-light': ['orb-post'], 'prop-ac': [], 'prop-skylight': [], 'prop-heater': [], 'sign-h': [], 'sign-v': [],
    'prop-vent': ['lightning-rod'], 'prop-tank': ['stone-chimney'], 'prop-stairs': ['roof-crystal'], 'prop-solar': ['fish-vane'],
    car: ['boat-cart', 'net-cart'], tree: ['windswept-tree', 'bent-pine'], lamp: ['storm-lamp'], 'sign-traffic': ['signpost'], cargo: ['crate-stack', 'lobster-pots', 'rope-anchor', 'boat-trestles', 'fish-stall', 'crystal-stall', 'fish-barrels', 'net-rack'], clutter: ['barrel', 'bollard', 'buoys', 'crystal-cluster', 'driftwood-bench', 'driftwood-log', 'kelp-shells', 'storm-lantern', 'wet-rocks'],
    'ruinpic-garden': ['flooded-temple', 'lighthouse-stump', 'ruined-tide-mill'], 'ruinpic-homes': ['roofless-cottage'], 'ruinpic-tech': ['burnt-works', 'shattered-coil-tower'], 'ruinpic-market': ['mast-hall', 'wrecked-warehouse'],
    'parkpic-garden': ['tide-pool-garden', 'rock-garden'], 'parkpic-homes': ['shore-stepping-stones', 'sea-grass-meadow', 'awning-courtyard'], 'parkpic-market': ['storm-lantern-court', 'storm-fountain-court'], 'parkpic-tech': ['crystal-garden'],
    landmark: ['crystal-ring', 'lighthouse', 'lightning-tower', 'sailor-statue'],
    'building-market': ['fishmonger', 'net-warehouse', 'crystal-trader', 'storm-lantern-shop', 'tavern', 'ropewalk', 'smokehouse', 'chandler'], 'building-homes': ['storm-cottage', 'dome-house', 'keeper-house', 'stilt-house', 'fisher-house', 'boat-roof-cottage', 'tower-house', 'rock-cottage'],
    'building-tech': ['rod-workshop', 'power-house', 'coil-tower', 'storm-observatory', 'generator-hall', 'crystal-refinery', 'storm-battery-tower', 'signal-tower'], 'building-garden': ['crystal-shrine', 'tide-temple', 'storm-bell-tower', 'tide-greenhouse', 'sea-temple', 'crystal-pavilion', 'bell-gatehouse', 'tide-mill'] },
  roofKit: {}, doorWalls: [],
  landmarkAspect: { 'crystal-ring': 0.9896, lighthouse: 0.4729, 'lightning-tower': 0.5208, 'sailor-statue': 0.5854 }, landmarkPx: { 'crystal-ring': 475, lighthouse: 227, 'lightning-tower': 250, 'sailor-statue': 281 },
  cargoSize: { 'crate-stack': [70, 1.03], 'lobster-pots': [70, 1.07], 'rope-anchor': [60, 1.27], 'boat-trestles': [84, 1.03], 'fish-stall': [84, 1.0], 'crystal-stall': [84, 0.96], 'fish-barrels': [72, 1.05], 'net-rack': [80, 1.10] } /* [longer side px, width / height] against the ~60px hero */,
  yardSets: { cargo: ['crate-stack', 'lobster-pots', 'rope-anchor', 'boat-trestles', 'fish-barrels', 'net-rack'], market: ['fish-stall', 'crystal-stall'] },
  clutterH: { barrel: 30, bollard: 24, buoys: 26, 'crystal-cluster': 30, 'driftwood-bench': 26, 'driftwood-log': 22, 'kelp-shells': 16, 'storm-lantern': 46, 'wet-rocks': 24 },
  // the pier (Round 610), measured in each piece's own px: east to west, the deck between the outer beams, rows 200-462 of the
  // 465px pieces; north to south, the deck from the side beams' outer edges (the middle piece is cut between its cross railings
  // and scaled to the north piece's width), where each end's deck starts and ends
  bridgeDeck: [200, 462], bridgePieces: [654, 346, 654], bridgeTrim: { out: 0, inner: 120, v: { north: 200, south: 150 } },
  bridgeV: { north: { deckL: 0, w: 326, start: 95, cut: 440 }, mid: { deckL: 59, w: 326, top: 0, bottom: 194 }, south: { deckL: 0, w: 316, top: 0, end: 555 } } });
// =====================================================================
// Round 672: the Chronospire on the city's generator (Round 642, owner: "have it built more like neon city"), as a preview: the
// theme 'clockwork' (Round 679: the old generator, GEN_THEMES.chronospire, is retired). Its rooms are the Chronospire's own
// generated map (TILE_WORLD_DATA.chronospire after configureRegion), its art the Round 668-672 Canva set
// (assets/environment/chronospire-gen/). Gear chasms take the place of the sea: deep machine pits that never meet a road (there
// are no catwalk bridges yet), each ending at the riveted chasm lip as the Sky Isles' islands end at their rail.
// THEME=clockwork node tests/city-atlas.cjs paints it.
// =====================================================================
GEN_THEMES.clockwork = Object.assign({}, GEN_THEMES.vespera, genTileRooms('chronospire', 'clockwork'), { id: 'clockwork', tileWorld: 'chronospire',
  art: 'assets/environment/chronospire-gen/', version: () => '679' /* Round 679: the calmer road */,
  furnitureAspect: { lamp: 0.24, 'traffic-light': 0.24, 'sign-traffic': 0.45, barrel: 0.71, 'bent-pipe': 1.31, bollard: 0.84, 'brass-scrap': 1.28, 'broken-clock': 1.08, 'cog-pile': 1.28, 'crystal-cluster': 1.17, 'gear-bench': 1.69, 'small-hourglass': 0.65 },
  // the main roads for its taller map (8 rooms wide, 11 tall): three rows and three columns from the seed
  mains: seed => { const t = GEN_THEMES.clockwork, ck = String(seed); if (t.mainsCache && t.mainsCache.ck === ck) return t.mainsCache; const h = x => chronoHash(ck + ':clockwork-mains:' + x);
    return t.mainsCache = { ck, rows: [1 + h('r1') % 2, 4 + h('r2') % 3, 8 + h('r3') % 2], cols: [h('c1') % 2, 3 + h('c2') % 2, 6 + h('c3') % 2] }; }, mainsCache: null,
  skyEdge: true, plainSea: true, isleEdge: ['waterfront-edge', 'chasm-lip'], isleEdgeT: 16,
  // gear chasms (50px world cells): Round 673, three chasms a road crosses on a catwalk bridge (Vespera's lakes, genLakeSet), then
  // up to six pits in the blocks between the roads, never under a road or within a cell of one, clear of the middle of the start
  // and boss rooms and two cells clear of the crossed chasms
  rivers: seed => { const T = GEN_THEMES.clockwork, ck = String(seed); if (T.riverCache && T.riverCache.ck === ck) return T.riverCache.set;
    const keys = T.keys(), set = genLakeSet('clockwork', seed, { tag: ':chasm-cross', n: 3, r: 2.2, rv: 0.8, crossOnly: true }), rnd = chronoRng(ck + ':chasms');
    const near = new Set(); for (const c of set) { const [x, y] = c.split(',').map(Number); for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) near.add((x + a) + ',' + (y + b)); } let mx = 0, my = 0; for (const k of keys) { const [x, y] = k.split(',').map(Number); mx = Math.max(mx, x); my = Math.max(my, y); }
    const NXc = (mx + 1) * CG_COLS, NYc = (my + 1) * CG_ROWS, plans = {};
    const road = (X, Y) => { const k = Math.floor(X / FG_COLS) + ',' + Math.floor(Y / FG_ROWS); if (!(k in plans)) plans[k] = keys.includes(k) ? genWith('clockwork', () => chronoRoomPlan(seed, k, { roadsOnly: true })) : null;
      const pl = plans[k]; return !!(pl && pl.floor[(Y - Math.floor(Y / FG_ROWS) * FG_ROWS) * FG_COLS + X - Math.floor(X / FG_COLS) * FG_COLS]); };
    const keep = T.landing().map(k => k.split(',').map(Number)).map(([x, y]) => [x * CG_COLS + 3, y * CG_ROWS + 1, x * CG_COLS + 13, y * CG_ROWS + 9]);
    const fits = cells => cells.every(([x, y]) => keys.includes(Math.floor(x / CG_COLS) + ',' + Math.floor(y / CG_ROWS)) && !keep.some(r => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]) && !set.has(x + ',' + y) && !near.has(x + ',' + y))
      && cells.every(([x, y]) => { for (let b = -2; b < 4; b++) for (let a = -2; a < 4; a++) if (road(x * 2 + a, y * 2 + b)) return false; return true; });
    for (let i = 0; i < 6; i++) for (let t = 0; t < 60; t++) { const cx = NXc * rnd(), cy = NYc * rnd(), rx = 1.4 + 1.4 * rnd(), ry = 1.2 + 1.2 * rnd(), cells = [];
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) cells.push([x, y]);
      if (cells.length >= 4 && fits(cells)) { for (const [x, y] of cells) set.add(x + ',' + y); break; } }
    T.riverCache = { ck, set }; return set; },
  noParks: false, squareCells: 5, oasis: false, alleyVerge: false, lampGlow: .10, parkDim: 'rgba(20,10,0,.06)', floorRange: [1, 2], landmarkLot: 380, landmarkW: 300,
  roadDim: 'rgba(30,20,0,.08)', groundDim: 'rgba(10,10,20,.06)', pavingDim: 'rgba(10,10,20,.06)',
  tex: { pipes: 'surfaces/lot/iron-plate', chasm: 'surfaces/water/gear-chasm', overgrowth: 'surfaces/park/violet-gravel', water: 'surfaces/water/gear-chasm', sand: 'surfaces/lot/iron-plate', floor: 'surfaces/plaza/slate-inlay', 'road-wet': 'surfaces/road/brass-plates', gravel: 'surfaces/park/violet-gravel', yard: 'surfaces/lot/iron-plate', 'yard-cargo': 'surfaces/lot/iron-plate', 'yard-rubble': 'surfaces/lot/iron-plate', 'yard-market': 'surfaces/market-floor/brass-tiles', 'pavement-old': 'surfaces/sidewalk/slate-pavers', ground: 'surfaces/sidewalk/slate-pavers', 'rubble-big': 'surfaces/sidewalk/slate-pavers' },
  texScale: { chasm: 0.4, gravel: 0.35, floor: 0.35, yard: 0.35, 'yard-cargo': 0.35, 'yard-rubble': 0.35, 'yard-market': 0.35, ground: 0.35, 'road-wet': 0.35, 'pavement-old': 0.35, plaza: 0.35, sand: 0.35, water: 0.4, overgrowth: 0.35, pipes: 0.35, 'rubble-big': 0.35, 'surfaces/sidewalk/slate-pavers': 0.35 },
  kerb: ['#141420', '#d8b870', '#5a5a70'], yardRim: ['#141420', '#a89060'], groundShade: 'rgba(10,10,30,.05)', lamp: '255,220,160', vignette: '16,12,24',
  slotDir: { 'building-tech': 'building-foundry', 'building-garden': 'building-observatory', 'ruinpic-tech': 'ruinpic-foundry', 'ruinpic-garden': 'ruinpic-observatory', 'parkpic-tech': 'parkpic-foundry', 'parkpic-garden': 'parkpic-observatory', 'prop-tank': 'prop-chimney', 'prop-stairs': 'prop-gear', 'prop-solar': 'prop-vane' },
  tdArt: { wall: [], roof: [], shop: [], 'market-wall': [], 'market-roof': [], 'market-shop': [], 'home-wall': [], 'home-roof': [], 'home-shop': [], 'tech-wall': [], 'tech-roof': [], 'tech-shop': [], 'garden-wall': [], 'garden-roof': [], 'garden-shop': [],
    curb: ['brass-kerb'], 'park-edge': ['crystal-rim'], 'yard-edge': ['iron-railing'], 'bridge-edge': ['gear-rail'], bridge: ['west', 'mid', 'east', 'north', 'vmid', 'south'], sidewalk: ['slate-pavers'], park: ['violet-gravel'], 'waterfront-edge': ['chasm-lip'],
    'mall-wall': [], 'mall-roof': [], 'mall-shop': [], 'roof-hole': [], 'ruin-wall': [], rubble: [], 'traffic-light': ['clock-post'], 'prop-ac': [], 'prop-skylight': [], 'prop-heater': [], 'sign-h': [], 'sign-v': [],
    'prop-vent': ['steam-vent'], 'prop-tank': ['chimney'], 'prop-stairs': ['gear-post'], 'prop-solar': ['clock-vane'], cloud: [],
    car: ['steam-carriage', 'gear-cart'], tree: ['copper-tree', 'amber-tree'], lamp: ['lamp'], 'sign-traffic': ['signpost'],
    cargo: ['crate-stack', 'spare-gears', 'pipe-drum', 'steam-engine', 'clock-stall', 'crystal-stall', 'barrel-taps', 'watch-rack'],
    clutter: ['cog-pile', 'gear-bench', 'small-hourglass', 'barrel', 'broken-clock', 'crystal-cluster', 'bent-pipe', 'brass-scrap', 'bollard'],
    'ruinpic-garden': ['clock-tower-stump', 'pillared-temple-ruin', 'shattered-pendulum-tower'], 'ruinpic-homes': ['fallen-townhouse'], 'ruinpic-tech': ['burnt-foundry', 'cracked-gear-mill'], 'ruinpic-market': ['wrecked-clock-hall', 'gear-crashed-hall'],
    'parkpic-garden': [], 'parkpic-homes': [], 'parkpic-market': [], 'parkpic-tech': [] /* Round 679 (owner: "the angled gardens/parks are also no good, lets go back to the other style"): no garden pictures; parks are generated (violet gravel, crystal rim, trees). The tilted pictures are in unused assets/ */,
    landmark: ['clock-tower', 'great-hourglass', 'gear-monument', 'timekeeper-statue'],
    'building-market': ['clockmaker', 'market-hall', 'hourglass-shop', 'tea-house-chrono', 'watch-repair', 'brass-arcade', 'gear-bakery', 'bookshop'], 'building-homes': ['brass-terrace', 'clockface-inn', 'turret-house', 'round-window-house', 'pipe-apartments', 'gear-gate-house', 'spiral-stair-house', 'brass-door-cottage'],
    'building-tech': ['foundry', 'gear-mill', 'pump-house', 'boiler-tower', 'engine-hall', 'smelter', 'steam-works', 'crane-workshop'], 'building-garden': ['chrono-observatory', 'time-library', 'chrono-bell-tower', 'pendulum-tower', 'orrery-hall', 'temple-of-hours', 'crystal-shrine-chrono', 'chime-tower'] },
  roofKit: {}, doorWalls: [],
  landmarkAspect: { 'clock-tower': 0.4397, 'great-hourglass': 0.5461, 'gear-monument': 0.7055, 'timekeeper-statue': 0.4448 }, landmarkPx: { 'clock-tower': 124, 'great-hourglass': 154, 'gear-monument': 194, 'timekeeper-statue': 125 },
  cargoSize: { 'crate-stack': [70, 0.97], 'spare-gears': [72, 1.14], 'pipe-drum': [64, 1.02], 'steam-engine': [84, 1.23], 'clock-stall': [80, 0.85], 'crystal-stall': [80, 0.95], 'barrel-taps': [70, 0.88], 'watch-rack': [76, 0.85] } /* [longer side px, width / height] against the ~60px hero */,
  yardSets: { cargo: ['crate-stack', 'spare-gears', 'pipe-drum', 'steam-engine', 'barrel-taps'], market: ['clock-stall', 'crystal-stall', 'watch-rack'] },
  clutterH: { barrel: 30, 'bent-pipe': 22, bollard: 26, 'brass-scrap': 22, 'broken-clock': 22, 'cog-pile': 22, 'crystal-cluster': 28, 'gear-bench': 26, 'small-hourglass': 30 },
  // Round 673: the catwalk bridges (tools/cut_chrono_bridges.py, cut from the two whole bridges where the deck repeats): east to west
  // the deck's rows 79-171 of the 179px pieces; north to south the deck between the side beams, 122px from column 20. A short
  // crossing trims plain deck only (inside the lamps; the landings and pylons stay whole)
  bridgeDeck: [79, 171], bridgePieces: [366, 166, 454], bridgeTrim: { out: 0, inner: 38, v: { north: 115, south: 0 } },
  bridgeV: { north: { deckL: 20, w: 122, start: 24, cut: 308 }, mid: { deckL: 20, w: 122, top: 0, bottom: 168 }, south: { deckL: 20, w: 122, top: 0, end: 100 } } });
// Round 673: the Chronospire's room map comes from the seed (chronoGraph), so its start and boss rooms are read when asked for, not
// copied once when the theme is made (Object.assign copies a value)
Object.defineProperty(GEN_THEMES.clockwork, 'startKey', { get() { if (typeof chronoEnsure === 'function') chronoEnsure(); const d = TILE_WORLD_DATA.chronospire; return d && d.roles.start; }, enumerable: true, configurable: true });
GEN_THEMES.clockwork.bossRooms = () => { if (typeof chronoEnsure === 'function') chronoEnsure(); const R = TILE_WORLD_DATA.chronospire.roles; return [R.boss, R.boss1, R.boss2, R.mini1, R.mini2].filter(Boolean); };
let GEN = GEN_THEMES.city; // (Round 679: the city's theme by default; the old Chronospire theme is retired)
function genWith(id, fn) { const was = GEN; GEN = GEN_THEMES[id]; try { return fn(); } finally { GEN = was; } }
// A themed world's room plans, kept per seed (the Chronospire keeps its own, with its room map).
const genPlanCache = {};
function genPlan(id, key, seed = chronoSeed()) {
  const ck = id + ':' + seed; if (!genPlanCache[ck]) { for (const k of Object.keys(genPlanCache)) if (k.startsWith(id + ':')) delete genPlanCache[k]; genPlanCache[ck] = {}; }
  const c = genPlanCache[ck]; if (c[key]) return c[key];
  return genWith(id, () => GEN.exits(key) ? (c[key] = chronoRoomPlan(seed, key)) : null);
}
// =====================================================================
// Round 399 (owner: "improve our algorithm for city generation, it's just not good enough"; "try to find the best 2d
// city generation algorithm and copy that"). After ProbableTrain's MapGenerator: roads first, then the blocks they
// enclose, then each block split in two again and again (along its longer side, near the middle) until every piece
// is a building lot, then one building per lot, sized to it; some lots stay open as parks. The streets stay a straight
// grid (the owner ruled out curves) and come from the rooms' own plans, so doors and walk masks work as before. The
// squares where objects stand are street-front lots, chosen before the buildings. Built once per seed for the world.
// =====================================================================
const genWorldCache = {}, genWorldScore = {};
function genWorld(seed) {
  const ck = GEN.id + ':' + seed; if (genWorldCache[ck]) return genWorldCache[ck];
  for (const k of Object.keys(genWorldCache)) if (k.startsWith(GEN.id + ':')) delete genWorldCache[k];
  const keys = GEN.keys(), pos = {}; let NX = 0, NY = 0; for (const k of keys) { const [x, y] = GEN.world(k); pos[k] = [x, y]; NX = Math.max(NX, x + 1); NY = Math.max(NY, y + 1); }
  const CW = NX * FG_COLS, CH = NY * FG_ROWS, cell = new Uint8Array(CW * CH), mainCell = new Uint8Array(CW * CH); let rnd = chronoRng(seed + ':world:' + GEN.id); // 0 nothing, 1 open ground, 2 street, 3 water or its shore, 4 sidewalk (Round 445)
  for (const k of keys) { const [wx, wy] = pos[k], p = chronoRoomPlan(seed, k, { roadsOnly: true }), t = chronoTerrain(seed, k);
    for (let y = 0; y < FG_ROWS; y++) for (let x = 0; x < FG_COLS; x++) { const i = (wy * FG_ROWS + y) * CW + wx * FG_COLS + x; cell[i] = p.floor[y * FG_COLS + x] ? 2 : t.chasm(x >> 1, y >> 1) ? 3 : 1; if (p.main && p.main[y * FG_COLS + x]) mainCell[i] = 1; } }
  const at = (x, y) => x < 0 || y < 0 || x >= CW || y >= CH ? 0 : cell[y * CW + x];
  // The beach: the sand is 50px wide round the sea, its corners rounded, with the shoreline strip 18px beyond it. Round 445
  // (owner: "there is a square shape overlapping the beach ... make sure it cant happen"): nothing is built within 3 cells
  // (75px) of the sea, diagonals included. It was 2 cells straight across only, so a lot at a corner of the shore, or one
  // against the shoreline strip, lay over the sand.
  { const SH = GEN.shoreGap != null ? GEN.shoreGap : GEN.topdown ? 3 : 2 /* Round 553: a theme's own (the Sky Isles' islands are small) */, shore = []; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (cell[y * CW + x] === 1) { let near = false;
      if (GEN.topdown) { for (let b = -SH; b <= SH && !near; b++) for (let a = -SH; a <= SH; a++) if (at(x + a, y + b) === 3) { near = true; break; } }
      else for (let d = 1; d <= 2 && !near; d++) if ([[d, 0], [-d, 0], [0, d], [0, -d]].some(([a, b]) => at(x + a, y + b) === 3)) near = true;
      if (near) shore.push(y * CW + x); } for (const i of shore) cell[i] = 3; }
  // Round 445: a sidewalk one cell (25px) wide runs along every main road (round its corners too): open ground that is
  // never built on, so buildings stand back from the main roads and lamps, lights and signs have somewhere to stand.
  // Alleys have none: buildings stand right on them.
  if (GEN.topdown) { const walk = []; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { if (cell[y * CW + x] !== 1) continue;
      let m = false; for (let b = -1; b <= 1 && !m; b++) for (let a = -1; a <= 1; a++) { const nx = x + a, ny = y + b; if (nx >= 0 && ny >= 0 && nx < CW && ny < CH && cell[ny * CW + nx] === 2 && (mainCell[ny * CW + nx] || GEN.alleyVerge)) { m = true; break; } } // Round 486: Solaris's alleys have a sand verge too (an alley with a house on each side left the hero no way through)
      if (m) walk.push(y * CW + x); } for (const i of walk) cell[i] = 4; }
  const open = v => v === 1 || v === 4;
  // blocks: the open ground the streets enclose (4-connected)
  const block = new Int32Array(CW * CH).fill(-1), boxes = [];
  for (let i = 0; i < cell.length; i++) if (open(cell[i]) && block[i] < 0) { const id = boxes.length, q = [i], b = [CW, CH, 0, 0]; block[i] = id;
    for (let h = 0; h < q.length; h++) { const j = q[h], x = j % CW, y = (j - x) / CW; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x + 1); b[3] = Math.max(b[3], y + 1);
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + c; if (nx < 0 || ny < 0 || nx >= CW || ny >= CH) continue; const n = ny * CW + nx; if (open(cell[n]) && block[n] < 0) { block[n] = id; q.push(n); } } }
    boxes.push(b); }
  // lots: split each block's box in two, again and again, until a piece is lot-sized; keep pieces that are mostly this block
  const LW = 11, LH = 12, MIN = 5; let lots = [];
  const inside = (r, id) => { let n = 0; for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) if (block[y * CW + x] === id) n++; return n / ((r[2] - r[0]) * (r[3] - r[1])); };
  const front = r => { for (let x = r[0]; x < r[2]; x++) for (const y of [r[1] - 1, r[1] - 2, r[3], r[3] + 1]) if (at(x, y) === 2) return true; for (let y = r[1]; y < r[3]; y++) for (const x of [r[0] - 1, r[0] - 2, r[2], r[2] + 1]) if (at(x, y) === 2) return true; return false; };
  const split = (r, id) => { const w = r[2] - r[0], h = r[3] - r[1]; if (w < MIN || h < MIN) return;
    if (w <= LW && h <= LH) { if (inside(r, id) >= (GEN.topdown ? 1 : 0.85)) lots.push({ r, id, front: front(r) }); else if (w >= MIN * 2 || h >= MIN * 2) { /* Round 416 (owner: "some buildings are being drawn on top of the road path"): a lot lies wholly on its block; one that reaches over a street is split again */ if (w >= h) { const m = r[0] + (w >> 1); split([r[0], r[1], m, r[3]], id); split([m, r[1], r[2], r[3]], id); } else { const m = r[1] + (h >> 1); split([r[0], r[1], r[2], m], id); split([r[0], m, r[2], r[3]], id); } } return; }
    // Round 400 (owner: "a little bit too dense ... need some alleyways"): about a third of the cuts leave a one-cell alley.
    const gap = GEN.alleys && rnd() < GEN.alleys ? 1 : 0;
    if (w / LW >= h / LH) { const m = r[0] + Math.max(MIN, Math.min(w - MIN - gap, Math.round(w * (0.4 + rnd() * 0.2)))); split([r[0], r[1], m, r[3]], id); split([m + gap, r[1], r[2], r[3]], id); }
    else { const m = r[1] + Math.max(MIN, Math.min(h - MIN - gap, Math.round(h * (0.4 + rnd() * 0.2)))); split([r[0], r[1], r[2], m], id); split([r[0], m + gap, r[2], r[3]], id); } };
  if (!GEN.topdown) boxes.forEach((b, id) => split(b, id));
  // =====================================================================
  // Round 445 (owner: "review our neon aftermath procedural world generation algorithm, debug it, and improve it"). The
  // top-down city's lots, laid out along its streets:
  //   1. The buildable ground (open ground less the sidewalks) is cut into rectangles, the largest first, so every
  //      rectangle's sides lie on a street, a sidewalk, the shore or another rectangle: nothing is left over but slivers
  //      under 3 cells. (The old way split each block's bounding box and threw away pieces that crossed a street, which
  //      left buildings standing back from the streets at odd distances and bare patches between them.)
  //   2. Each rectangle is cut into rows 7 to 13 cells deep (175 to 325px), so every building has room for three storeys
  //      at one scale, with a one-cell back alley between some rows; each row into lots 5 to 11 cells wide, with a
  //      one-cell alley in about a third of the cuts.
  //   3. A piece too shallow or too narrow for a building at that scale is a `small` lot: a yard, a parking lot or a
  //      pocket park, never a building with squeezed storeys.
  // =====================================================================
  const BUILD_D = GEN.buildD || 7 /* Round 553: a theme's own (the Sky Isles' islands are small) */, BUILD_W = 5, ROW_MAX = 13, LOT_MAX = 11;
  const isBuild = r => r[2] - r[0] >= BUILD_W - 1 && r[3] - r[1] >= BUILD_D; // (a building may be 4 cells wide where a square was cut from its lot)
  if (GEN.topdown) { const free = new Uint8Array(CW * CH); for (let i = 0; i < cell.length; i++) free[i] = cell[i] === 1 ? 1 : 0;
    const rects = [], hgt = new Int16Array(CW);
    const bigRect = (X0, Y0, X1, Y1) => { let best = null; hgt.fill(0); // the largest rectangle of free cells inside a box, at least 3 cells each way
      for (let y = Y0; y < Y1; y++) { const st = [];
        for (let x = X0; x <= X1; x++) { const h = x < X1 ? (hgt[x] = free[y * CW + x] ? hgt[x] + 1 : 0) : 0; let start = x;
          while (st.length && st[st.length - 1][1] >= h) { const [sx, sh] = st.pop(), w = x - sx; if (sh >= 3 && w >= 3 && (!best || w * sh > best.a)) best = { a: w * sh, r: [sx, y - sh + 1, x, y + 1] }; start = sx; }
          st.push([start, h]); } }
      return best; };
    const takeRect = r => { for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) free[y * CW + x] = 0; };
    // Round 450 (owner: "a large shopping mall and parking lot style area ... it should take the size of 4 rooms"): one
    // mall a city. A window two rooms wide and two tall (64x40 cells) is slid over the city in half-room steps; the one
    // whose largest open rectangle is biggest (one of the best few, by the seed) is the mall's. In it, that rectangle's
    // north side is the mall, one building up to 900px wide whose front opens on a walkway and the parking lot below it;
    // every other piece of buildable ground in the window is parking too. The streets through it stay as they are.
    const mallLots = [];
    if (GEN.mall) { const MW = 2 * FG_COLS, MH = 2 * FG_ROWS, wins = [], sk = GEN.startKey && pos[GEN.startKey];
      for (let y0 = 0; y0 + MH <= CH; y0 += FG_ROWS / 2) for (let x0 = 0; x0 + MW <= CW; x0 += FG_COLS / 2) {
        if (sk && sk[0] * FG_COLS < x0 + MW && (sk[0] + 1) * FG_COLS > x0 && sk[1] * FG_ROWS < y0 + MH && (sk[1] + 1) * FG_ROWS > y0) continue; // not where the journey starts
        const b = bigRect(x0, y0, x0 + MW, y0 + MH); if (b && b.r[2] - b.r[0] >= 20 && b.r[3] - b.r[1] >= 14) wins.push({ x0, y0, b }); }
      if (wins.length) { wins.sort((a, b) => b.b.a - a.b.a); const top = wins.filter(w => w.b.a >= wins[0].b.a * 0.85), W = top[chronoHash(seed + ':mall') % top.length], M = W.b.r, w = M[2] - M[0], h = M[3] - M[1];
        const bw = Math.min(w, 36), bd = h >= 21 ? Math.min(15, Math.max(10, Math.round(h * 0.4))) : h, bx0 = M[0] + ((w - bw) >> 1);
        mallLots.push({ r: [bx0, M[1], bx0 + bw, M[1] + bd], mall: 'building' });
        if (bx0 - M[0] >= 4) mallLots.push({ r: [M[0], M[1], bx0 - 1, M[1] + bd], mall: 'parking' }); // beside a mall narrower than its ground
        if (M[2] - (bx0 + bw) >= 4) mallLots.push({ r: [bx0 + bw + 1, M[1], M[2], M[1] + bd], mall: 'parking' });
        if (h - bd - 1 >= 4) mallLots.push({ r: [M[0], M[1] + bd + 1, M[2], M[3]], mall: 'parking' }); // the walkway along the mall's front is the cell row left between
        takeRect(M);
        for (let g = 0; g < 200; g++) { const b = bigRect(W.x0, W.y0, W.x0 + MW, W.y0 + MH); if (!b) break; takeRect(b.r); mallLots.push({ r: b.r, mall: 'parking' }); } } }
    for (let guard = 0; guard < 4000; guard++) { const best = bigRect(0, 0, CW, CH); if (!best) break; rects.push(best.r); takeRect(best.r); }
    const rowsOf = D => { // a rectangle's depth as rows of 7 to 13 cells: [offset, depth] of each
      if (D < 2 * BUILD_D) return [[0, D]];
      const nmin = Math.ceil(D / ROW_MAX), nmax = Math.floor(D / BUILD_D), n = Math.max(nmin, Math.min(nmax, Math.round(D / 9.5)));
      let gaps = 0; for (let i = 0; i < n - 1; i++) if (D - gaps - 1 >= n * BUILD_D && rnd() < GEN.alleys) gaps++;
      const parts = new Array(n).fill(Math.floor((D - gaps) / n)); for (let i = 0, extra = (D - gaps) - parts[0] * n; i < extra; i++) parts[i % n]++;
      for (let t = 0; t < n * 2; t++) { const i = Math.floor(rnd() * n), j = Math.floor(rnd() * n); if (i !== j && parts[i] > BUILD_D + 1 && parts[j] < ROW_MAX - 1 && rnd() < 0.5) { parts[i]--; parts[j]++; } }
      const gapAfter = new Set(); while (gapAfter.size < gaps) gapAfter.add(Math.floor(rnd() * (n - 1)));
      const out = []; let o = 0; parts.forEach((d, i) => { out.push([o, d]); o += d + (gapAfter.has(i) ? 1 : 0); }); return out; };
    const colsOf = (x0, x1, out) => { const w = x1 - x0; // a row's width as lots of 5 to 11 cells
      if (w < 2 * BUILD_W || (w <= LOT_MAX && rnd() < 0.5)) { out.push([x0, x1]); return; }
      const gap = w > 2 * BUILD_W && rnd() < GEN.alleys ? 1 : 0, m = x0 + Math.max(BUILD_W, Math.min(w - BUILD_W - gap, Math.round(w * (0.4 + rnd() * 0.2))));
      colsOf(x0, m, out); colsOf(m + gap, x1, out); };
    const cov = new Uint8Array(CW * CH); // 1 a lot, 2 an alley left between lots on purpose
    for (const m of mallLots) { const r = m.r; lots.push({ r, id: block[r[1] * CW + r[0]], front: front(r), mall: m.mall }); for (let y = r[1]; y < r[3]; y++) for (let x = r[0]; x < r[2]; x++) cov[y * CW + x] = 1;
      if (m.mall === 'building') for (let x = r[0]; x < r[2]; x++) if (r[3] < CH && cell[r[3] * CW + x] === 1 && !cov[r[3] * CW + x]) cov[r[3] * CW + x] = 2; }
    for (const R of rects) { const id = block[R[1] * CW + R[0]], rows = rowsOf(R[3] - R[1]);
      rows.forEach(([o, d], ri) => { const cols = []; colsOf(R[0], R[2], cols);
        if (ri < rows.length - 1 && rows[ri + 1][0] > o + d) for (let x = R[0]; x < R[2]; x++) cov[(R[1] + o + d) * CW + x] = 2;
        cols.forEach(([a, b], ci) => { const r = [a, R[1] + o, b, R[1] + o + d]; lots.push({ r, id, front: front(r) });
          for (let y = r[1]; y < r[3]; y++) { for (let x = a; x < b; x++) cov[y * CW + x] = 1; if (ci < cols.length - 1 && cols[ci + 1][0] > b) cov[y * CW + b] = 2; } }); }); }
    // 4. Slivers one or two cells wide are left where a rectangle's edge was set by a jog in the street further along.
    //    Each lot grows over the open cells beside it (up to two cells each way, a whole edge at a time), so buildings
    //    stand up to the sidewalk all along a street.
    for (let pass = 0; pass < 2; pass++) for (const l of lots) { const r = l.r, clear = (x0, y0, x1, y1) => { if (x0 < 0 || y0 < 0 || x1 > CW || y1 > CH) return false; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (cell[y * CW + x] !== 1 || cov[y * CW + x]) return false; return true; };
      const take = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) cov[y * CW + x] = 1; };
      if (l.mall !== 'building' && clear(r[0], r[3], r[2], r[3] + 1)) { take(r[0], r[3], r[2], r[3] + 1); r[3]++; }
      if (clear(r[0], r[1] - 1, r[2], r[1])) { take(r[0], r[1] - 1, r[2], r[1]); r[1]--; }
      if (clear(r[2], r[1], r[2] + 1, r[3])) { take(r[2], r[1], r[2] + 1, r[3]); r[2]++; }
      if (clear(r[0] - 1, r[1], r[0], r[3])) { take(r[0] - 1, r[1], r[0], r[3]); r[0]--; }
      l.front = front(r); }
    // the score of the layout: the share of each room's cells that are open ground with nothing on them (sidewalks and alleys apart)
    let worst = 0, sum = 0; for (const k of keys) { const [wx, wy] = pos[k]; let bare = 0; for (let y = 0; y < FG_ROWS; y++) for (let x = 0; x < FG_COLS; x++) { const i = (wy * FG_ROWS + y) * CW + wx * FG_COLS + x; if (cell[i] === 1 && !cov[i]) bare++; }
      const sh = bare / (FG_COLS * FG_ROWS); worst = Math.max(worst, sh); sum += sh; }
    genWorldScore[GEN.id + ':' + seed] = { worst, mean: sum / keys.length }; }
  const cut = (r, h) => { const mg = GEN.topdown ? 0 : 1, g = [h[0] - mg, h[1] - mg, h[2] + mg, h[3] + mg]; // Round 445: in the top-down city a square is a notch in the street wall: the buildings stand right beside and behind it
    if (g[2] <= r[0] || g[0] >= r[2] || g[3] <= r[1] || g[1] >= r[3]) return [r]; // (Round 450: this line had been swallowed by the comment above since Round 445, so a lot with two squares could be cut into overlapping pieces)
    return [[r[0], r[1], g[0], r[3]], [g[2], r[1], r[2], r[3]], [Math.max(r[0], g[0]), r[1], Math.min(r[2], g[2]), g[1]], [Math.max(r[0], g[0]), g[3], Math.min(r[2], g[2]), r[3]]].filter(q => GEN.topdown ? isBuild(q) || (q[2] - q[0] >= 4 && q[3] - q[1] >= 4) : q[2] - q[0] >= 4 && q[3] - q[1] >= 4); }; // Round 445: what is left beside a square is a building where one fits, a small lot from 100px each way, else part of the square's paving // Round 428: 3 cells, like the filled lots
  const roomOf = (cx, cy) => { const k = keys.find(k2 => pos[k2][0] === Math.floor(cx / FG_COLS) && pos[k2][1] === Math.floor(cy / FG_ROWS)); return k || null; };
  // the squares for objects: up to two street-front lots in each room, wholly inside it, clear of the HUD corners
  const plazas = {}, used = new Set(), holes = {}; // Round 400: a square is cut out of its lot (holes); the rest stays built
  // A square: 5x5 cells inside a street-front lot, against the side the street runs along, joined to the street by a short
  // run of paving; it lies wholly in one room (the lot may not).
  const S5 = GEN.topdown ? (GEN.squareCells || 4) : 5 /* Round 445: 100px squares in the top-down city (its objects are 42px, Round 441); Round 552: a theme's own (Elaris 125px: the Cardsmith is 88px since Round 473) */, squareFor = (r, room) => { const [ox, oy] = room;
    for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const cx = Math.round((r[0] + r[2] - S5) / 2), cy = Math.round((r[1] + r[3] - S5) / 2);
      let q = a ? (a < 0 ? [r[0], cy, r[0] + S5, cy + S5] : [r[2] - S5, cy, r[2], cy + S5]) : (b < 0 ? [cx, r[1], cx + S5, r[1] + S5] : [cx, r[3] - S5, cx + S5, r[3]]);
      let ext = 0; for (; ext <= 3; ext++) { const probe = a ? [a < 0 ? q[0] - 1 - ext : q[2] + ext, q[1] + 2] : [q[0] + 2, b < 0 ? q[1] - 1 - ext : q[3] + ext]; if (at(probe[0], probe[1]) === 2) break; }
      if (ext > 3) continue;
      if (a < 0) q[0] -= ext; else if (a > 0) q[2] += ext; else if (b < 0) q[1] -= ext; else q[3] += ext;
      if (q[0] < ox + 1 || q[1] < oy + 1 || q[2] > ox + FG_COLS - 1 || q[3] > oy + FG_ROWS - 1) continue;
      // Round 412 (owner: "the squares around objects don't make any sense"): a square is a forecourt at a building's
      // entrance, so at least 4 cells of the building must stand behind it (the old cut could empty the whole lot)
      if (GEN.topdown && (b ? (r[3] - r[1]) - S5 - 1 < 4 : (r[2] - r[0]) - S5 - 1 < 4)) continue;
      const out = [q[0] - ox, q[1] - oy, q[2] - ox, q[3] - oy]; out.front = b > 0; return out; }
    return null; };
  // Round 445: in the top-down city a square may sit at either end of its lot's street side or in the middle; the place
  // that leaves the most building (and the fewest scraps) is taken, a building behind or beside it preferred.
  const squareBest = (r, room) => { const [ox, oy] = room; let best = null;
    for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { if (r[2] - r[0] < S5 || r[3] - r[1] < S5) continue; const lo = a ? r[1] : r[0], hi = (a ? r[3] : r[2]) - S5;
      for (const t of new Set([lo, hi, Math.round((lo + hi) / 2)])) { const q = a ? (a < 0 ? [r[0], t, r[0] + S5, t + S5] : [r[2] - S5, t, r[2], t + S5]) : (b < 0 ? [t, r[1], t + S5, r[1] + S5] : [t, r[3] - S5, t + S5, r[3]]);
        let ext = 0; for (; ext <= 3; ext++) { const probe = a ? [a < 0 ? q[0] - 1 - ext : q[2] + ext, q[1] + 2] : [q[0] + 2, b < 0 ? q[1] - 1 - ext : q[3] + ext]; if (at(probe[0], probe[1]) === 2) break; }
        if (ext > 3) continue;
        if (a < 0) q[0] -= ext; else if (a > 0) q[2] += ext; else if (b < 0) q[1] -= ext; else q[3] += ext;
        // Round 448: a square keeps 4 cells (100px) from the room's edges: one beside a door opened its object as you walked in
        if (q[0] < ox + 4 || q[1] < oy + 4 || q[2] > ox + FG_COLS - 4 || q[3] > oy + FG_ROWS - 4) continue;
        // what is left of the lot: a building kept is worth most; a lot that was never going to be a building loses nothing
        const pieces = cut(r, q), score = (isBuild(r) ? pieces.reduce((n, pc) => n + (isBuild(pc) ? 2 : -0.5), -2) : 2.5) + (b > 0 ? 1 : 0);
        if (!best || score > best.score) { best = [q[0] - ox, q[1] - oy, q[2] - ox, q[3] - oy]; best.front = b > 0; best.score = score; best.back = b > 0 ? 'n' : b < 0 ? 's' : a > 0 ? 'w' : 'e'; } } }
    return best; };
  for (const k of keys) { const [wx, wy] = pos[k], ox = wx * FG_COLS, oy = wy * FG_ROWS, got = [];
    // Round 448: what stands in a square keeps 115px from where each door sets you down, so nothing opens as you walk in
    const ex = GEN.exits(k) || {}, doorPts = GEN.topdown ? Object.keys(ex).filter(d => d.length === 1).map(d => { const c = chronoDoorCell(seed, k, d) * 2 + 2; return d === 'n' ? [c, 2] : d === 's' ? [c, FG_ROWS - 2] : d === 'w' ? [2, c] : [FG_COLS - 2, c]; }) : [];
    const doorClear = (x0, y0, x1, y1, back) => { const sx = back === 'w' ? x0 + 2 : back === 'e' ? x1 - 2 : (x0 + x1) / 2, sy = back === 'n' ? y0 + 2 : back === 's' ? y1 - 2 : (y0 + y1) / 2; // where the object stands: at the square's back
      // and 125px from every edge of the room: where a door sets you down is worked out from the ground on both sides of
      // the edge, so it can be anywhere along an edge, up to about 55px in
      return sx >= 5 && sy >= 5 && sx <= FG_COLS - 5 && sy <= FG_ROWS - 5 && !doorPts.some(([dx, dy]) => Math.hypot(sx - dx, sy - dy) < 4.6); };
    const cands = lots.map((l, i) => ({ l, i })).filter(({ l, i }) => l.front && l.mall !== 'building' && !used.has(i) && l.r[2] > ox && l.r[0] < ox + FG_COLS && l.r[3] > oy && l.r[1] < oy + FG_ROWS);
    const ranked = cands.map(c => ({ ...c, q: GEN.topdown ? squareBest(c.l.r, [ox, oy]) : squareFor(c.l.r, [ox, oy]), s: rnd() })).filter(c => c.q).sort((p, q2) => GEN.topdown ? (q2.q.score - p.q.score) || p.s - q2.s : (q2.q.front - p.q.front) || p.s - q2.s);
    for (const { i, q } of ranked) { if (got.length >= (GEN.topdown ? 3 : 2)) break; // Round 448: up to three squares in the city, so a room with three objects needs no spot on the sidewalk
      const mx = (q[0] + q[2]) / 2 * FG_CELL, my = (q[1] + q[3]) / 2 * FG_CELL - 22;
      if (typeof screenCovered === 'function' && [[0, 0], [-40, -40], [40, -40], [-40, 40], [40, 40]].some(([dx, dy]) => screenCovered(mx + dx, my + dy))) continue;
      if (got.some(g => Math.hypot((g.x0 + g.x1) / 2 - (q[0] + q[2]) / 2, (g.y0 + g.y1) / 2 - (q[1] + q[3]) / 2) < 8)) continue;
      if (!doorClear(q[0], q[1], q[2], q[3], q.back)) continue;
      got.push({ x0: q[0], y0: q[1], x1: q[2], y1: q[3], back: q.back }); if (GEN.topdown) (holes[i] = holes[i] || []).push([q[0] + ox, q[1] + oy, q[2] + ox, q[3] + oy]); else used.add(i); }
    // a room no lot gives a square to: any open 5x5 beside a street in the room; the lots under it stay open
    if (!got.length) { const spots = [];
      for (const [EM, loose] of GEN.topdown ? [[4, 0], [2, 0], [1, 0], [1, 1] /* Round 457: last, a square anywhere beside a street, even near a door or under the HUD: a room with no square had no open ground for its object but the street */] : [[1, 0]]) { if (spots.length) break; /* Round 448: well inside the room first */ for (let y = EM; y + S5 <= FG_ROWS - EM; y++) for (let x = EM; x + S5 <= FG_COLS - EM; x++) { let open = true; /* (the arrow `open` above is shadowed here) */ for (let j = 0; j < S5 && open; j++) for (let i2 = 0; i2 < S5; i2++) if (at(ox + x + i2, oy + y + j) !== 1 && at(ox + x + i2, oy + y + j) !== 4) { open = false; break; }
        if (!open) continue; let touch = false; for (let t = 0; t < S5; t++) if (at(ox + x - 1, oy + y + t) === 2 || at(ox + x + S5, oy + y + t) === 2 || at(ox + x + t, oy + y - 1) === 2 || at(ox + x + t, oy + y + S5) === 2) touch = true;
        const mx = (x + S5 / 2) * FG_CELL, my = (y + S5 / 2) * FG_CELL - 22;
        if (touch && !lots.some(l => l.mall === 'building' && l.r[0] < ox + x + S5 && l.r[2] > ox + x && l.r[1] < oy + y + S5 && l.r[3] > oy + y) && (loose || (doorClear(x, y, x + S5, y + S5) && !(typeof screenCovered === 'function' && [[0, 0], [-40, -40], [40, -40], [-40, 40], [40, 40]].some(([dx, dy]) => screenCovered(mx + dx, my + dy)))))) spots.push([x, y]); } }
      for (const [x, y] of seededShuffle(spots, rnd)) { if (got.length >= 2) break; if (got.some(g => Math.hypot(g.x0 - x, g.y0 - y) < 8)) continue;
        got.push({ x0: x, y0: y, x1: x + S5, y1: y + S5 }); lots.forEach((l, i) => { if (l.r[0] < ox + x + S5 && l.r[2] > ox + x && l.r[1] < oy + y + S5 && l.r[3] > oy + y) { if (GEN.topdown) (holes[i] = holes[i] || []).push([ox + x, oy + y, ox + x + S5, oy + y + S5]); else used.add(i); } }); } }
    plazas[k] = got; }
  // one building per lot: the biggest painting that fits it, from the room's quarter (sometimes another), never twice in a
  // room and never within REPEAT px of the same one; a lot nothing fits is a park now and then, else open ground
  const REPEAT = 450, C = FG_CELL, buildings = [], parks = [], names = {};
  const sizeOf = (table, name) => { const [iw, ih] = table[name]; let k = GEN.scale.building * (GEN.storey && GEN.storey[name] || 1); if (GEN.maxH && ih * k > GEN.maxH) k = GEN.maxH / ih; return [iw * k, ih * k]; };
  const order0 = lots.map((l, i) => i).filter(i => !used.has(i)); seededShuffle(order0, rnd); const order = order0.sort((i, j) => lots[j].front - lots[i].front);
  for (const i of order) { const { r } = lots[i], k = roomOf((r[0] + r[2]) >> 1, (r[1] + r[3]) >> 1); if (!k) continue;
    const district = chronoDistrict(seed, k), lw = (r[2] - r[0]) * C - 12, lh = (r[3] - r[1]) * C - 10, fx = (r[0] + r[2]) / 2 * C, fy = r[3] * C - 6;
    const pool = []; for (const [d, t] of Object.entries(GEN.districts)) for (const n of Object.keys(t)) { const [w, h] = sizeOf(t, n); if (w <= lw && h <= lh * 1.15) pool.push({ n, t, w, h, own: d === district }); }
    const ok = c => !(names[c.n] || []).some(([x, y, rk]) => rk === k || Math.hypot(x - fx, y - fy) < REPEAT);
    const own = pool.filter(c => c.own && ok(c)), other = pool.filter(c => !c.own && ok(c));
    const from = own.length && (rnd() < 0.85 || !other.length) ? own : other;
    if (!from.length) { if (rnd() < 0.35) parks.push(r); continue; }
    from.sort((a, b) => b.w * b.h - a.w * a.h); const c = from[Math.floor(rnd() * Math.min(3, from.length))];
    buildings.push({ name: c.n, x: fx, y: fy, w: c.w, h: c.h }); (names[c.n] = names[c.n] || []).push([fx, fy, k]); }
  // Round 399 (owner's reference: a top-down cyberpunk street map): with `topdown`, every lot that is not a square for an
  // object is a building seen from above that fills it (a few are parks), rather than a painting stood in it.
  // a lot with a square cut out of it is built on what is left: the pieces beside, behind and in front of the square
  // (a cell of sidewalk kept round the square), each at least 4 cells each way
  const lotsPx = [], parkCells = [];
  const parkOk = q => { const M = 3; if (parkCells.some(p => q[0] - 2 < p[2] && q[2] + 2 > p[0] && q[1] - 2 < p[3] && q[3] + 2 > p[1])) return false;
    for (let y = q[1] - M; y < q[3] + M; y++) for (let x = q[0] - M; x < q[2] + M; x++) if (at(x, y) === 3) return false; return true; };
  lots.forEach((l, i) => { let pieces = [l.r]; for (const h of holes[i] || []) pieces = pieces.flatMap(q => cut(q, h));
    for (const q of pieces) { const lseed = Math.floor(rnd() * 1e9); let dock = false; // Round 436: a lot within 4 cells of the shore is on the docks
      if (GEN.topdown && !GEN.noDocks) for (let y = q[1] - 4; !dock && y < q[3] + 4; y++) for (let x = q[0] - 4; x < q[2] + 4; x++) if (at(x, y) === 3) { dock = true; break; }
      // Round 413 (owner: "make a rule that there can never be edge on edge, there must be tile in between"): a park (edged
      // by a kerb) keeps at least one clear cell of paving from any other park and from the shore (whose strip is an edge too)
      // Round 445: what a lot is follows from its size. A lot with room for a building at full scale is a building (a few
      // are parks; half of those on the docks are cargo yards); a smaller one is a yard, or a pocket park now and then.
      let use = used.has(i) ? 'plaza' : 'roof'; const roll = rnd(), small = GEN.topdown && !isBuild(q);
      if (use === 'roof') { if (small) use = !dock && !GEN.noParks && roll < 0.3 && parkOk(q) ? 'park' : 'yard'; // Round 498 (owner: the city's grass parks "look weird"): GEN.noParks, a small lot is a yard
        else if (!GEN.noParks && roll < (GEN.topdown ? 0.06 : 0.08) && parkOk(q)) use = 'park'; // (and a big one stays a building, a picture where one fits)
        else if (GEN.topdown && dock && roll > 0.7) use = 'yard'; }
      if (l.mall && use !== 'plaza') use = l.mall === 'building' ? 'roof' : 'yard'; // Round 450: the mall and its parking
      if (use === 'park') parkCells.push(q);
      const rec = { r: [q[0] * C, q[1] * C, q[2] * C, q[3] * C], use, seed: lseed, dock, small, front: front(q) };
      if (GEN.topdown) { const cx = (q[0] + q[2]) >> 1, cy = (q[1] + q[3]) >> 1;
        // (Round 445) facts about a lot that every room it reaches into must agree on, worked out once from the whole city:
        // whether a street runs along its south side (its front then shows a shopfront and signs), and its quarter (the
        // quarter of the room its middle is in). They used to be worked out per room, so a building that crossed a room's
        // edge (about half of them do) could change its walls, its height and its shopfront at the seam.
        { let sy = q[3]; while (sy < q[3] + 2 && at(cx, sy) === 4) sy++; // Round 447: past the sidewalk (a main road's sidewalk lies between; without this no building on a main road had a shopfront)
          rec.south = at(cx, sy) === 2 || (sy === q[3] && at(cx, sy + 1) === 2); }
        const rk = roomOf(cx, cy) || keys.find(k2 => q[2] > pos[k2][0] * FG_COLS && q[0] < (pos[k2][0] + 1) * FG_COLS && q[3] > pos[k2][1] * FG_ROWS && q[1] < (pos[k2][1] + 1) * FG_ROWS);
        // Round 447: the quarter comes from smooth noise at the lot's own place (about two and a half rooms across), so a
        // quarter is a neighbourhood of several streets with one look; by the room, quarters changed building by building
        void rk; rec.qv = GEN.districtNames.map(d => chronoNoise(seed, 'quarter:' + d, cx / FG_COLS, cy / FG_ROWS, 2.2)); rec.district = GEN.districtNames[0]; // (settled below, once every lot's values are known)
        // ruins gather in blast zones (smooth noise over the city) instead of being sprinkled evenly: about 6 in 10 buildings
        // inside a zone, 1 in 40 outside
        rec.blast = chronoNoise(seed, 'blast', cx, cy, 30);
        if (l.mall) { rec.mall = l.mall; if (l.mall === 'building') { rec.south = true; rec.small = false; } } }
      lotsPx.push(rec); } });
  // Round 448: each quarter's noise is measured against its own average and spread over the whole city before the strongest
  // is taken, so every city has all four quarters in fair shares (the raw noises left some cities with three)
  if (GEN.topdown) { const Q = lotsPx.filter(l => l.qv), nq = GEN.districtNames.length, mean = new Array(nq).fill(0), sd = new Array(nq).fill(0);
    for (const l of Q) l.qv.forEach((v, i) => { mean[i] += v / Q.length; }); for (const l of Q) l.qv.forEach((v, i) => { sd[i] += (v - mean[i]) ** 2 / Q.length; });
    for (const l of Q) { let best = 0, bv = -1e9; l.qv.forEach((v, i) => { const z = (v - mean[i]) / (Math.sqrt(sd[i]) || 1); if (z > bv) { bv = z; best = i; } }); l.district = l.mall && GEN.districtNames.includes('market') ? 'market' : GEN.districtNames[best]; delete l.qv; } }
  // Round 447: landmarks. About 1 room in 5 gets one (twelve a city): a building lot on a street, with its middle well inside the room, becomes an open
  // square (the city's own paving, so no new border) with a landmark standing in it. The same landmark is never used
  // again until every other has been, and then as far from its last place as can be: a room is "the one with the statue".
  if (GEN.topdown && CITY_HAS('landmark')) { const names = CITY_TD_ART.landmark, placed = [];
    // Round 485 (owner: "bigger monuments"): with GEN.landmarkSpan a monument's square also takes the building lots beside it
    // in the same row (same top and bottom), up to that width; the lot is chosen for the largest monument it then holds,
    // and the larger squares go to the broad monuments (pyramid, sphinx; in Solaris since Round 793 the sun clock and the sun fountain) first.
    const growOf = c => { let r = c.r.slice(); const took = [];
      if (GEN.landmarkSpan) for (let grew = true; grew && r[2] - r[0] < GEN.landmarkSpan;) { grew = false;
        const ox = Math.floor((c.r[0] + c.r[2]) / 2 / 800) * 800, nb = lotsPx.filter(l => l !== c && !took.includes(l) && l.use === 'roof' && !l.mall && (c.south ? l.r[3] === r[3] : l.r[1] === r[1]) && Math.min(r[3], l.r[3]) - Math.max(r[1], l.r[1]) >= 175 && (l.r[0] === r[2] || l.r[2] === r[0]) && Math.max(r[2], l.r[2]) - Math.min(r[0], l.r[0]) <= GEN.landmarkSpan + 60)
          .sort((a, b) => Math.abs((a.r[0] + a.r[2]) / 2 - (ox + 400)) - Math.abs((b.r[0] + b.r[2]) / 2 - (ox + 400)))[0];
        if (nb) { r = [Math.min(r[0], nb.r[0]), Math.max(r[1], nb.r[1]), Math.max(r[2], nb.r[2]), Math.min(r[3], nb.r[3])]; took.push(nb); grew = true; } } // (sharing the street front; the square keeps the shallower depth and the rest of a deeper lot is open sand)
      return { r, took, w: Math.min(GEN.landmarkW || 170, r[2] - r[0] - 38, (r[3] - r[1] - 48) * 1.15) }; };
    for (const k of keys.slice().sort((a, b) => chronoHash(seed + ':lm:' + a) - chronoHash(seed + ':lm:' + b))) { if (placed.length >= 12) break; if (placed.some(q => Math.abs(q[3] - pos[k][0]) <= 1 && Math.abs(q[4] - pos[k][1]) <= 1)) continue; /* Round 448: twelve a city, never in rooms side by side (a chance per room gave some cities two) */ const ox = pos[k][0] * 800, oy = pos[k][1] * 500;
      const cand = lotsPx.filter(l => l.use === 'roof' && !l.mall && !l.small && (l.south || l.front) && (l.r[0] + l.r[2]) / 2 >= ox + 90 && (l.r[0] + l.r[2]) / 2 <= ox + 710 && (l.r[1] + l.r[3]) / 2 >= oy + 110 && (l.r[1] + l.r[3]) / 2 <= oy + 400 && l.r[2] - l.r[0] >= 125 && l.r[2] - l.r[0] <= (GEN.landmarkLot || 275));
      const c = GEN.landmarkSpan ? cand.map(l => [l, growOf(l).w]).sort((a, b) => (b[0].south - a[0].south) || b[1] - a[1] || a[0].seed - b[0].seed).map(a => a[0])[0]
        : cand.sort((a, b) => (b.south - a.south) || (a.r[2] - a.r[0]) * (a.r[3] - a.r[1]) - (b.r[2] - b.r[0]) * (b.r[3] - b.r[1]) || a.seed - b.seed)[0]; if (!c) continue;
      if (GEN.landmarkSpan && growOf(c).w < 180 && placed.filter(q => (CITY_LANDMARK_ASPECT[names[q[2]]] || 1) < 1).length >= 3) continue; // Round 485: at most three small (tall) monuments; a room with no room for a big one keeps its houses // on a street (one to its south first), the smallest such lot
      const g = GEN.landmarkSpan ? growOf(c) : null; if (g) { c.r = g.r; for (const t of g.took) { c.south = c.south || t.south; c.front = c.front || t.front; lotsPx.splice(lotsPx.indexOf(t), 1); } }
      const cx = (c.r[0] + c.r[2]) / 2, cy = (c.r[1] + c.r[3]) / 2, far = n => Math.min(1e9, ...placed.filter(q => q[2] === n).map(q => Math.hypot(q[0] - cx, q[1] - cy))), uses = n => placed.filter(q => q[2] === n).length;
      const broad = n => g && (CITY_LANDMARK_ASPECT[names[n]] || 1) >= 1 && g.w >= 200 ? 0 : g && g.w < 200 && (CITY_LANDMARK_ASPECT[names[n]] || 1) < 1 ? 0 : 1; // big squares for the broad monuments, small ones for the tall
      const n = names.map((_, i) => i).sort((a, b) => (g ? broad(a) - broad(b) : 0) || uses(a) - uses(b) || far(b) - far(a) || a - b)[0];
      c.use = 'landmark'; c.landmark = names[n]; placed.push([cx, cy, n, pos[k][0], pos[k][1]]); } }
  // the blast zones are the 18% of the city where that noise runs highest, so every journey's city has them, about as large
  if (GEN.topdown) { const bl = lotsPx.filter(l => l.use === 'roof').map(l => l.blast).sort((a, b) => a - b), T = bl.length ? bl[Math.floor(bl.length * (1 - (GEN.blastShare || 0.18)))] : 1;
    for (const l of lotsPx) { l.zone = l.blast >= T; l.ruin = !l.mall && (l.seed % 1000) / 1000 < (l.zone ? 0.6 : GEN.ruinOut || 0.02); } } // Round 803: a theme may widen its blast zones (blastShare) and scatter more ruins outside them (ruinOut)
  // =====================================================================
  // Round 501 (owner: "can we redesign the algorithm to build a world out to fit these pre drawn sprite buildings? I do not want
  // any procedurally generated buildings in the game"): with GEN.spriteWorld every building lot is built around one of the
  // owner's pictures, chosen here once for the world. Its own quarter's pictures first, any quarter's when none of those fits;
  // one scale for both sides, 0.75-1.25 (never distorted), the one that fills the lot best among the few best, not one a lot
  // within 40px already has where another fits. The lot then shrinks to the picture: its footprint is the picture plus the
  // 8px padding, on the 25px grid, on the lot's front (south) edge and centred; what is left over becomes a yard where it is
  // 3x3 cells or more, else open paving. A lot nothing fits is a yard. Ruins are rubble yards in their blast zones (until
  // ruin pictures come), and the mall is off (GEN.mall) since it is a generated building.
  // =====================================================================
  if (GEN.spriteWorld && GEN.topdown) {
    const slotsAll = Object.keys(CITY_TD_ART).filter(k => k.startsWith('building-') && (CITY_TD_ART[k] || []).length), F = GEN.buildFit ? Object.assign({}, CITY_BUILDING_FIT, GEN.buildFit) : CITY_BUILDING_FIT /* Round 556: a theme's own (the Sky Isles' islands are small) */, picked = [];
    const fits = (slots, bw, bh) => { const out = []; for (const slot of slots) for (const n of CITY_TD_ART[slot]) { const d = CITY_BUILDING_PX[n]; if (!d) continue; const sc = Math.min(bw / d[0], bh / d[1], F.max);
      if (sc >= F.min) out.push({ slot, n, s: sc, w: d[0] * sc, h: d[1] * sc, fill: (d[0] * sc * d[1] * sc) / (bw * bh) }); } return out.sort((x, y) => y.fill - x.fill || (x.n < y.n ? -1 : 1)); };
    const extra = [], has = k => (CITY_TD_ART[k] || []).length > 0;
    // Round 540 (Codex's review: the same facade twice ~150px apart passed the 40px rule): among the best-fitting few, a
    // picture not already standing within CITY_BUILDING_SPREAD px comes first; the 40px rule and the fallbacks are as before
    const usedNear = (l, d) => new Set(picked.filter(o => o.r[0] < l.r[2] + d && o.r[2] > l.r[0] - d && o.r[1] < l.r[3] + d && o.r[3] > l.r[1] - d).map(o => o.sprite.n));
    // Round 815 (owner: "I'm seeing buildings repeat in a single room, that should never happen"): a picture (building, ruin or
    // park) already standing in any room a lot reaches into is never used again there; with nothing else that fits, the lot is a yard
    const roomsOf = r => [Math.floor(r[0] / 800), Math.floor((r[2] - 1) / 800), Math.floor(r[1] / 500), Math.floor((r[3] - 1) / 500)];
    // (judged by where the picture's own lot would stand in its lot, as placed below, so a big lot crossing into a room its
    // building won't reach doesn't ban a picture there)
    const boxFor = (l, c) => { const needW = Math.min(l.r[2] - l.r[0], Math.ceil((c.w + 16) / C) * C), needD = Math.min(l.r[3] - l.r[1], Math.ceil((c.h + 16) / C) * C);
      const x0 = l.r[0] + (GEN.packLots ? ((l.seed >> 3) & 1) * ((l.r[2] - l.r[0]) - needW) : Math.floor(((l.r[2] - l.r[0]) - needW) / 2 / C) * C); return [x0, l.r[3] - needD, x0 + needW, l.r[3]]; };
    const clash = (l, c) => { const [a, b, cc, d] = roomsOf(boxFor(l, c)); return picked.some(o => o.sprite.n === c.n && (([e, f, g, h]) => e <= b && f >= a && g <= d && h >= cc)(roomsOf(o.r))); };
    // Round 502: the same placing for the owner's ruins (a blast-zone lot: its quarter's ruins and the blast zone's) and walkable
    // parks (a yard lot: its quarter's parks, which must fill 60% of its width and depth; what is left is paving)
    const place = (l, ownSlots, anySlots, minFill, leftYards) => {
      const bw = l.r[2] - l.r[0] - 16, bh = l.r[3] - l.r[1] - 16, ok = c => !clash(l, c) && (!minFill || (c.w >= bw * minFill && c.h >= bh * minFill));
      const own = fits(ownSlots.filter(has), bw, bh).filter(ok), all = own.length ? own : fits(anySlots.filter(has), bw, bh).filter(ok);
      if (!all.length) return false;
      const near = usedNear(l, 40), wide = usedNear(l, CITY_BUILDING_SPREAD);
      const top = all.slice(0, 3), st = chronoHash('bsprite:' + l.seed); let sp = null;
      for (let k = 0; k < top.length && !sp; k++) { const c = top[(st + k) % top.length]; if (!wide.has(c.n)) sp = c; } // Round 540: one not used nearby on screen
      for (let k = 0; k < top.length && !sp; k++) { const c = top[(st + k) % top.length]; if (!near.has(c.n)) sp = c; }
      if (!sp) sp = all.find(c => !near.has(c.n)) || (own.length ? fits(anySlots.filter(has), bw, bh).filter(ok).find(c => !near.has(c.n)) : null) || all[0];
      const needW = Math.min(l.r[2] - l.r[0], Math.ceil((sp.w + 16) / C) * C), needD = Math.min(l.r[3] - l.r[1], Math.ceil((sp.h + 16) / C) * C);
      const x0 = l.r[0] + (GEN.packLots ? ((l.seed >> 3) & 1) * ((l.r[2] - l.r[0]) - needW) : Math.floor(((l.r[2] - l.r[0]) - needW) / 2 / C) * C) /* Round 805: packed to one side (GEN.packLots), so what is left is one strip, not two thin ones */, top0 = l.r[3] - needD, old = l.r.slice();
      l.r = [x0, top0, x0 + needW, old[3]]; l.sprite = { slot: sp.slot, n: sp.n, s: sp.s, w: sp.w, h: sp.h }; l.front = front(l.r.map(v => v / C)); picked.push(l);
      if (leftYards) for (const [k, q] of [[1, [old[0], old[1], old[2], top0]], [2, [old[0], top0, x0, old[3]]], [3, [x0 + needW, top0, old[2], old[3]]]]) {
        if (q[2] - q[0] < 3 * C || q[3] - q[1] < 3 * C) continue;
        extra.push(Object.assign({}, l, { r: q, use: 'yard', small: true, seed: (l.seed * 31 + k * 7919) >>> 0, sprite: null, ruin: false, ruinPic: false, front: front(q.map(v => v / C)), south: false })); }
      return true; };
    for (const l of lotsPx) {
      if (l.use === 'roof' && l.ruin) { l.ruin = false; if (place(l, ['ruinpic-' + l.district, 'ruinpic-blast'], Object.keys(CITY_TD_ART).filter(k => k.startsWith('ruinpic-')), 0, true)) l.ruinPic = true; else { l.use = 'yard'; l.small = true; } continue; } // (no ruin picture fits: a rubble yard; cityYardKind picks rubble in a zone)
      // Round 581 (the Sky Isles' review: 33 of 51 rooms had no building and yards outnumbered buildings, the islands being too
      // small for three-storey lots): with GEN.yardsBuild a yard lot first tries a building picture of its quarter (any quarter's
      // when none fits), same fit rules; a yard only where nothing fits
      if (GEN.yardsBuild && l.use === 'yard' && !l.mall && !l.zone && !l.dock && place(l, ['building-' + l.district].filter(k => slotsAll.includes(k)), slotsAll, 0, true)) { l.use = 'roof'; continue; }
      if (l.use !== 'roof' || l.mall) continue;
      if (chronoHash('parklot:' + l.seed) % 100 < (GEN.parkShare || 8) /* (Round 843: a theme's own share, Elaris's overgrown city) */ && !l.dock && !l.zone && place(l, ['parkpic-' + l.district], Object.keys(CITY_TD_ART).filter(k => k.startsWith('parkpic-')), 0.6, true)) { l.use = 'parkpic'; continue; } // Round 502: about one building lot in twelve is a walkable park (where the old grass parks were ~6%)
      const free = c => !clash(l, c), bw = l.r[2] - l.r[0] - 16, bh = l.r[3] - l.r[1] - 16, own = fits(['building-' + l.district].filter(k => slotsAll.includes(k)), bw, bh).filter(free), all = own.length ? own : fits(slotsAll, bw, bh).filter(free);
      if (!all.length) { l.use = 'yard'; l.small = true; continue; }
      const near = usedNear(l, 40), wide = usedNear(l, CITY_BUILDING_SPREAD);
      const top = all.slice(0, 3), st = chronoHash('bsprite:' + l.seed); let sp = null;
      for (let k = 0; k < top.length && !sp; k++) { const c = top[(st + k) % top.length]; if (!wide.has(c.n)) sp = c; } // Round 540: one not used nearby on screen
      for (let k = 0; k < top.length && !sp; k++) { const c = top[(st + k) % top.length]; if (!near.has(c.n)) sp = c; }
      if (!sp) sp = all.find(c => !near.has(c.n)) || (own.length ? fits(slotsAll, bw, bh).filter(free).find(c => !near.has(c.n)) : null) || all[0]; // (another quarter's picture before a twin)
      const needW = Math.min(l.r[2] - l.r[0], Math.ceil((sp.w + 16) / C) * C), needD = Math.min(l.r[3] - l.r[1], Math.ceil((sp.h + 16) / C) * C);
      const x0 = l.r[0] + (GEN.packLots ? ((l.seed >> 3) & 1) * ((l.r[2] - l.r[0]) - needW) : Math.floor(((l.r[2] - l.r[0]) - needW) / 2 / C) * C) /* Round 805: packed to one side (GEN.packLots), so what is left is one strip, not two thin ones */, top0 = l.r[3] - needD, old = l.r.slice();
      l.r = [x0, top0, x0 + needW, old[3]]; l.sprite = { slot: sp.slot, n: sp.n, s: sp.s, w: sp.w, h: sp.h }; l.front = front(l.r.map(v => v / C)); picked.push(l);
      for (const [k, q] of [[1, [old[0], old[1], old[2], top0]], [2, [old[0], top0, x0, old[3]]], [3, [x0 + needW, top0, old[2], old[3]]]]) {
        if (q[2] - q[0] < 3 * C || q[3] - q[1] < 3 * C) continue;
        extra.push(Object.assign({}, l, { r: q, use: 'yard', small: true, seed: (l.seed * 31 + k * 7919) >>> 0, sprite: null, front: front(q.map(v => v / C)), south: false })); } }
    // Round 805 (owner: "make solaris a bit more dense"): with GEN.packLots a building stands at one side of its lot and the
    // ground left beside or behind it first tries a building picture of its own, same fit rules (its leftovers likewise); a
    // yard only where nothing fits
    if (GEN.packLots) for (let i = 0; i < extra.length; i++) { const e = extra[i]; if (e.zone || e.dock || e.mall) continue;
      if (place(e, ['building-' + e.district].filter(k => slotsAll.includes(k)), slotsAll, 0, true)) { e.use = 'roof'; e.small = false; } }
    for (const e of extra) lotsPx.push(e);
    // walkable parks on about half the yards (not the docks' cargo yards or the blast zones' rubble), where one fills the yard
    const parkSlots = Object.keys(CITY_TD_ART).filter(k => k.startsWith('parkpic-') && has(k));
    if (parkSlots.length) for (const l of lotsPx) { if (l.use !== 'yard' || l.mall || l.dock || l.zone || chronoHash('parkpic:' + l.seed) % 100 >= 50) continue;
      if (place(l, ['parkpic-' + l.district], parkSlots, 0.6, false)) l.use = 'parkpic'; } }
  // Round 445 (owner, Round 393: "shouldn't allow the same building more than once"): neighbours never share a wall or a
  // roof where the art allows. Each building takes numbers for its wall and roof pictures that no building beside or behind it has taken
  // (out of its own slot's list); the painter uses them in place of a random pick.
  if (GEN.topdown && typeof cityLotSlots === 'function') { const built = lotsPx.filter(l => l.use === 'roof'), near = (a, b) => { const ox = Math.min(a.r[2], b.r[2]) - Math.max(a.r[0], b.r[0]), oy = Math.min(a.r[3], b.r[3]) - Math.max(a.r[1], b.r[1]); return (ox > 0 && oy >= -C) || (oy > 0 && ox >= -C); }; // side by side or back to back, touching or across a one-cell alley
    built.sort((a, b) => a.r[1] - b.r[1] || a.r[0] - b.r[0]);
    for (let i = 0; i < built.length; i++) { const l = built[i], sl = cityLotSlots(l), around = []; for (let j = 0; j < i; j++) if (built[j].r[3] >= l.r[1] - 2 * C && near(l, built[j])) around.push(built[j]);
      for (const part of ['wall', 'roof']) { const n = Math.max(1, (CITY_TD_ART[sl[part]] || []).length), taken = new Set(around.filter(o => o.slots[part] === sl[part]).map(o => o[part + 'N'] % n)), start = l.seed % n;
        let pickN = -1; for (let t = 0; t < n; t++) if (!taken.has((start + t) % n)) { pickN = (start + t) % n; break; }
        if (pickN < 0 && sl[part] !== part && !l.ruin) { // every picture of its quarter's short list is taken next door: the city's general list instead
          sl[part] = part; l[part + 'Slot'] = part; const n2 = Math.max(1, (CITY_TD_ART[part] || []).length), taken2 = new Set(around.filter(o => o.slots[part] === part).map(o => o[part + 'N'] % n2));
          for (let t = 0; t < n2; t++) if (!taken2.has((l.seed + t) % n2)) { pickN = (l.seed + t) % n2; break; } }
        l[part + 'N'] = pickN < 0 ? start : pickN; }
      l.slots = sl; } }
  return genWorldCache[ck] = { cell, plazas, buildings, parks: parks.map(r => [r[0] * C, r[1] * C, r[2] * C, r[3] * C]), pos, lotsPx, block, CW, CH, blocks: boxes.length };
}
// Round 399: the city seen from straight above (owner's reference). Every lot is a rooftop that fills it: a drop
// shadow, a roof surface, a parapet, rooftop clutter (air units, vents, tanks, stair huts, solar panels, skylights) and a
// neon sign along its street side; parks are planted lots; the streets get zebra crossings, parked cars and pools of
// light. All drawn as placeholders for now (owner: "use placeholders as necessary") until the owner's art arrives.
// Round 402 (owner: "get it ready for new graphics"): art slots for the top-down city. Each slot lists file names under
// assets/environment/city-gen/td/ (no extension); a slot with art draws it, an empty slot keeps the drawn placeholder.
// Add files with `python3 tools/prepare_city_art.py <image> <slot> <name>`, which keys or tiles the image and adds it here.
// Slots: roof, wall, shop (seamless textures: a roof surface; one floor of wall; one floor of shopfront); prop-ac, prop-vent,
// prop-tank, prop-stairs, prop-solar, prop-skylight (rooftop things seen from above); sign-h, sign-v (neon signs, wide and
// tall); car (seen from above, facing east); tree (seen from above); sidewalk (Round 407: seamless paving; the first is
// the city's main paving, the rest by block); edge (Round 409: a border strip run round parks, outer side at the top);
// trim (Round 410: a border strip framing the squares where objects stand). Prompts: tools/art-refresh/city-topdown-prompts.md.
// Round 483: the city's art tables belong to the theme in use. A theme with its own table (GEN.tdArt, GEN.districtArt, ...)
// is read through these names while it is GEN; every other theme reads the city's.
function genThemed(name, base) { const t = () => (typeof GEN !== 'undefined' && GEN && GEN[name]) || base;
  return new Proxy(base, { get: (_, k) => Reflect.get(t(), k), set: (_, k, v) => Reflect.set(t(), k, v), has: (_, k) => Reflect.has(t(), k), deleteProperty: (_, k) => Reflect.deleteProperty(t(), k),
    ownKeys: () => Reflect.ownKeys(t()), getOwnPropertyDescriptor: (_, k) => { const d = Reflect.getOwnPropertyDescriptor(t(), k); if (d) d.configurable = true; return d; } }); }
const CITY_TD_ART_BASE = { 'market-wall': ['market-flats'], 'mall-wall': ['mall-glass-cyan', 'mall-glass-magenta'], 'mall-roof': ['mall-skylights'], 'mall-shop': ['mall-entrance'], 'waterfront-edge': ['seawall'] /* Round 506: the owner's sea wall */, curb: ['kerb-neon'] /* Round 505: the owner's edge sheet */, 'park-edge': ['rim-rail'] /* Round 505 */, sidewalk: ['paving-slabs', 'paving-hex'] /* Round 504 */, roof: ['roof-tar', 'roof-plate', 'roof-slab', 'roof-finegravel', 'roof-bitumen', 'roof-tarchip', 'roof-seam', 'roof-rubber'], wall: ['wall-concrete', 'wall-panel', 'wall-porthole'], shop: ['shop-noodle', 'shop-repair', 'shop-shutters'], 'prop-ac': ['ac-1', 'ac-2', 'ac-3', 'ac-twin'], 'prop-vent': ['vent-1', 'vent-3', 'vent-mesh'], 'prop-tank': ['tank-1', 'tank-sphere', 'tank-cylinder'], 'prop-stairs': ['stairs-1', 'stairs-hut', 'stairs-pod'], 'prop-solar': ['solar-1', 'solar-2'], 'prop-skylight': ['skylight-1', 'skylight-grid'], 'sign-h': ['sign-h-pink', 'sign-h-mixed', 'sign-h-pink2', 'sign-h-orange', 'sign-h-zigzag', 'sign-h-rings', 'sign-h-bulbs', 'sign-h-spiral'], 'sign-v': ['sign-v-cyan', 'sign-v-teal', 'sign-v-purple', 'sign-v-red', 'sign-v-tubes', 'sign-v-awning', 'sign-v-bulbs'], car: ['car-pickup', 'car-swat', 'car-forklift', 'car-digger', 'car-buggy', 'car-camper', 'car-trike', 'car-armour', 'car-crawler', 'car-sport', 'car-van', 'car-cargo', 'car-wreck', 'truck-wreck'], tree: ['tree-1', 'tree-2', 'tree-3', 'tree-oak', 'tree-cypress', 'tree-dead', 'tree-glow', 'bush-flower', 'grass-reeds', 'brambles'], park: ['park-clover', 'park-cracked', 'park-gravel', 'park-leaves', 'park-turf'], 'roof-hole': ['hole-crack', 'hole-double', 'hole-tear'], 'ruin-wall': ['ruin-concrete', 'ruin-cladding', 'ruin-panel', 'ruin-panel-blown', 'ruin-girder'], rubble: ['rubble-slabs', 'rubble-rebar', 'rubble-masonry', 'rubble-trolley', 'rubble-barrel', 'rubble-glass', 'rubble-cornice', 'rubble-panels'], lamp: ['lamp-arm', 'lamp-twin', 'lamp-led'], 'traffic-light': ['light-signal'], 'sign-traffic': ['sign-noentry', 'sign-holo'], cargo: ['container-red', 'container-blue', 'container-stack', 'drums', 'pods', 'hover-pallet', 'cable-drum', 'loader'], 'home-wall': ['home-shanty', 'home-pods'], 'home-roof': [], 'prop-heater': [], 'tech-wall': ['tech-megablock', 'tech-glass', 'tech-vents'], 'tech-roof': ['tech-led-plates', 'tech-glass-grid', 'tech-solar'], 'tech-shop': ['tech-lobby', 'tech-revolving'], 'garden-wall': ['garden-greenhouse', 'garden-planters', 'garden-moss'], 'garden-roof': ['garden-glass', 'garden-hydro'], 'garden-shop': ['garden-flowers', 'garden-plantshop'], 'market-roof': ['market-cables'], 'market-shop': ['market-food', 'market-screens', 'market-pawn', 'market-tech'], clutter: ['dumpster', 'bags', 'vending', 'barricade', 'barrier', 'tyres', 'bench-led', 'recycler', 'pay-bollard'], landmark: ['fountain', 'billboard', 'hovercar', 'sculpture', 'metro', 'holo-stage', 'mech', 'pylon', 'holo-beam'] };
const CITY_TD_ART = genThemed('tdArt', CITY_TD_ART_BASE);
Object.assign(CITY_TD_ART_BASE, {"building-market": ["noodle-bar", "arcade", "pawn-shop", "capsule-hotel", "karaoke-bar", "food-court", "tattoo-parlour", "cyber-repair"], "building-homes": ["tenement", "container-block", "pod-block", "shanty-block", "walkup-flats", "boarding-house", "roof-garden-block", "micro-tower"], "building-tech": ["glass-office", "server-block", "substation", "data-relay", "drone-hangar", "battery-depot", "robotics-workshop", "research-lab"], "building-garden": ["greenhouse", "tea-house", "hydro-farm", "bathhouse", "shrine-hall", "temple-hall", "flower-shop", "lantern-court"]}); // Round 496: the owner's whole buildings, by quarter (props/building-<quarter>/)
// Round 496 (owner: whole-building sprites, "we only place them where they fit and leave procedurally generated buildings
// everywhere else"; "never distort buildings to make them fit. you can increase or decrease the size but never distort"):
// each picture's size in the game at its sheet's scale (its floors as tall as a generated building's), width x height.
// Round 516: Solaris's ruins and walkable gardens (the owner's sheet, a doorway the size of the buildings' doorways)
const CITY_BUILDING_PX_SOL_RP = {"broken-flats": [174, 170], "half-tower": [147, 174], "gutted-solar-lab": [182, 156], "fallen-relay": [146, 152], "burnt-bazaar": [178, 172], "caved-food-hall": [179, 160], "cracked-greenhouse": [157, 172], "broken-waterworks": [164, 164], "palm-court": [166, 166], "herb-beds": [166, 158], "solar-shade": [166, 167], "water-rill": [167, 162], "sail-terrace": [166, 164], "mosaic-fountain": [167, 150], "date-grove": [166, 163], "reed-garden": [167, 156], "knot-garden": [166, 152], "sundial-plaza": [168, 152], "star-mosaic": [166, 156], "lily-pond": [168, 162], "broken-control-tower": [162, 168], "cracked-science-dome": [166, 151], "gutted-bazaar": [166, 154], "ruined-uplink": [168, 162], "spiral-ruin": [165, 160], "torn-turbine": [146, 163], "wrecked-foundry": [166, 152], "broken-bastion": [170, 160], "broken-museum": [167, 162], "cracked-observatory": [172, 162], "fallen-substation": [169, 158], "gutted-garage": [170, 160], "ruined-waterworks": [166, 163], "wrecked-dock": [166, 166]};
const CITY_BUILDING_PX = {"noodle-bar": [184, 193], "arcade": [193, 185], "pawn-shop": [109, 190], "capsule-hotel": [90, 185], "tenement": [178, 216], "container-block": [206, 210], "pod-block": [110, 202], "shanty-block": [99, 197], "glass-office": [167, 198], "server-block": [194, 205], "substation": [99, 200], "data-relay": [81, 211], "greenhouse": [176, 200], "tea-house": [199, 204], "hydro-farm": [103, 200], "bathhouse": [104, 201], "karaoke-bar": [254, 179], "food-court": [256, 176], "tattoo-parlour": [148, 162], "cyber-repair": [146, 183], "walkup-flats": [241, 187], "boarding-house": [250, 186], "roof-garden-block": [172, 186], "micro-tower": [94, 194], "drone-hangar": [229, 180], "battery-depot": [251, 179], "robotics-workshop": [174, 170], "research-lab": [132, 184], "shrine-hall": [248, 188], "temple-hall": [247, 187], "flower-shop": [157, 175], "lantern-court": [149, 185]};
// Round 816 (owner's Gemini sheet 3, src-buildings-3.jpeg, cut with tools/cut_building_sheet.py at 0.48 of the sheet, so floors match sheets 1 and 2): four more city buildings a quarter
['dumpling-house', 'holo-bazaar', 'sign-bar', 'kiosk-tower'].forEach(n => CITY_TD_ART_BASE['building-market'].push(n));
['stair-flats', 'prefab-block', 'balcony-tower', 'cabin-block'].forEach(n => CITY_TD_ART_BASE['building-homes'].push(n));
['fab-plant', 'security-hq', 'cooling-tower', 'transmitter'].forEach(n => CITY_TD_ART_BASE['building-tech'].push(n));
['vertical-farm', 'conservatory', 'herbal-clinic', 'purifier-tower'].forEach(n => CITY_TD_ART_BASE['building-garden'].push(n));
Object.assign(CITY_BUILDING_PX, {"dumpling-house": [170, 193], "holo-bazaar": [175, 187], "sign-bar": [104, 191], "kiosk-tower": [111, 190], "stair-flats": [158, 196], "prefab-block": [161, 190], "balcony-tower": [94, 191], "cabin-block": [97, 180], "fab-plant": [148, 187], "security-hq": [140, 209], "cooling-tower": [91, 187], "transmitter": [84, 203], "vertical-farm": [139, 186], "conservatory": [141, 182], "herbal-clinic": [97, 191], "purifier-tower": [84, 193]});
Object.assign(CITY_BUILDING_PX, CITY_BUILDING_PX_SOL_RP);
// Round 818 (owner: "Yes put them in"): the tan sheet made beside sheet 3 (tools/art-refresh/city-buildings-3-tan-gemini.jpg, cut at
// 0.48 like sheet 3) gives Solaris four flat-roofed desert buildings a quarter; names start dune- (CITY_BUILDING_PX is shared by every world)
[['market', ['dune-dumpling-house', 'dune-repair-shop', 'dune-cantina', 'dune-vend-tower']], ['homes', ['dune-stair-flats', 'dune-patch-block', 'dune-balcony-tower', 'dune-tin-shanty']],
 ['tech', ['dune-vent-works', 'dune-glass-office', 'dune-fan-tower', 'dune-relay-block']], ['garden', ['dune-vertical-farm', 'dune-conservatory', 'dune-planter-house', 'dune-tank-tower']]]
  .forEach(([q, ns]) => ns.forEach(n => GEN_THEMES.solaris.tdArt['building-' + q].push(n)));
Object.assign(CITY_BUILDING_PX, {"dune-dumpling-house": [162, 184], "dune-repair-shop": [161, 182], "dune-cantina": [124, 187], "dune-vend-tower": [118, 192], "dune-stair-flats": [155, 192], "dune-patch-block": [157, 184], "dune-balcony-tower": [102, 192], "dune-tin-shanty": [115, 180], "dune-vent-works": [148, 180], "dune-glass-office": [128, 192], "dune-fan-tower": [105, 188], "dune-relay-block": [98, 199], "dune-vertical-farm": [152, 181], "dune-conservatory": [156, 186], "dune-planter-house": [108, 186], "dune-tank-tower": [97, 191]});

Object.assign(CITY_BUILDING_PX, {"boiler-tower": [102, 207], "crane-workshop": [120, 199], "engine-hall": [186, 195], "foundry": [194, 201], "gear-mill": [195, 189], "pump-house": [91, 207], "smelter": [195, 194], "steam-works": [94, 207], "brass-terrace": [195, 192], "clockface-inn": [206, 188], "round-window-house": [117, 196], "turret-house": [104, 207], "bookshop": [111, 206], "brass-arcade": [203, 200], "clockmaker": [177, 204], "gear-bakery": [109, 207], "hourglass-shop": [101, 193], "market-hall": [196, 206], "tea-house-chrono": [116, 194], "watch-repair": [189, 200], "chime-tower": [104, 207], "chrono-bell-tower": [60, 207], "chrono-observatory": [171, 190], "crystal-shrine-chrono": [79, 207], "orrery-hall": [202, 194], "pendulum-tower": [63, 203], "temple-of-hours": [207, 187], "time-library": [180, 194], "pipe-apartments": [201, 195], "gear-gate-house": [200, 196], "spiral-stair-house": [85, 207], "brass-door-cottage": [121, 204], "brass-stepping-stones": [122, 202], "crystal-stream": [131, 200], "clockflower-walk": [194, 137], "lotus-gear-garden": [204, 152], "gear-fountain-court": [203, 158], "lamp-walk": [123, 202], "lantern-bench-court": [131, 202], "sundial-court": [194, 137], "burnt-foundry": [201, 168], "cracked-gear-mill": [127, 204], "fallen-townhouse": [90, 207], "gear-crashed-hall": [207, 184], "wrecked-clock-hall": [201, 168], "clock-tower-stump": [102, 207], "pillared-temple-ruin": [205, 187], "shattered-pendulum-tower": [121, 207]}); // Round 672: the Chronospire's buildings, ruins and gardens (building-px.json; one scale, the middle building 200px tall)
Object.assign(CITY_BUILDING_PX, {"fishmonger": [214, 185], "net-warehouse": [199, 179], "crystal-trader": [99, 192], "storm-lantern-shop": [102, 182], "storm-cottage": [195, 185], "dome-house": [177, 204], "keeper-house": [105, 192], "stilt-house": [102, 203], "rod-workshop": [194, 211], "power-house": [196, 171], "coil-tower": [101, 200], "storm-observatory": [99, 188], "crystal-shrine": [172, 209], "tide-temple": [226, 205], "storm-bell-tower": [75, 208], "tide-greenhouse": [115, 201], "tavern": [221, 181], "ropewalk": [192, 200], "smokehouse": [110, 195], "chandler": [106, 202], "fisher-house": [221, 175], "boat-roof-cottage": [198, 148], "tower-house": [103, 199], "rock-cottage": [125, 214], "generator-hall": [221, 181], "crystal-refinery": [201, 174], "storm-battery-tower": [89, 207], "signal-tower": [78, 227], "sea-temple": [186, 214], "crystal-pavilion": [175, 215], "bell-gatehouse": [84, 214], "tide-mill": [132, 197], "wrecked-warehouse": [215, 191], "burnt-works": [204, 215], "roofless-cottage": [100, 196], "lighthouse-stump": [154, 200], "flooded-temple": [204, 190], "mast-hall": [208, 229], "ruined-tide-mill": [124, 190], "shattered-coil-tower": [101, 223], "tide-pool-garden": [219, 200], "crystal-garden": [219, 200], "storm-lantern-court": [108, 204], "shore-stepping-stones": [108, 200], "storm-fountain-court": [219, 200], "sea-grass-meadow": [218, 200], "awning-courtyard": [108, 200], "rock-garden": [108, 205]}); // (Round 610: Vespera's, assets/environment/vespera-gen/building-px.json)
Object.assign(CITY_BUILDING_PX, {"sk-market-hall": [210, 218], "sk-food-hall": [210, 184], "sk-ticket-tower": [78, 219], "sk-traders-house": [97, 177], "sk-terrace-apts": [206, 194], "sk-townhouses": [208, 178], "sk-tower-house": [79, 221], "sk-dome-villa": [81, 193], "sk-engine-hall": [208, 216], "sk-airship-dock": [209, 214], "sk-beacon-house": [77, 228], "sk-weather-station": [81, 189], "sk-conservatory": [206, 219], "sk-garden-pavilion": [211, 197], "sk-bell-tower": [57, 216], "sk-hydro-farm": [81, 178], "sk-bazaar-arcade": [164, 180], "sk-apartment-court": [163, 177], "sk-chapel-hall": [119, 203], "sk-shop-spire": [64, 212], "sk-refinery": [163, 189], "sk-library": [169, 222], "sk-lift-station": [106, 180], "sk-slim-house": [65, 208], "sk-observatory": [163, 215], "sk-bathhouse": [164, 185], "sk-greenhouse-tower": [103, 188], "sk-relay-tower": [66, 204], "sk-wrecked-hall": [163, 164], "sk-burnt-engine": [160, 162], "sk-shattered-glasshouse": [109, 175], "sk-broken-block": [99, 178], "sk-snapped-spire": [75, 184], "sk-crashed-gondola": [161, 176], "sk-fallen-library": [162, 188], "sk-cracked-villa": [102, 178], "sk-broken-belfry": [106, 170], "sk-broken-gate": [75, 144], "sk-pool-court": [163, 136], "sk-ring-garden": [163, 132], "sk-lantern-garden": [101, 141], "sk-tree-path": [97, 134], "sk-blossom-strip": [72, 147], "sk-fountain-court": [164, 135], "sk-flower-beds": [164, 132], "sk-cushion-terrace": [101, 140], "sk-stepping-stones": [98, 132], "sk-potted-walk": [72, 132], "sk-sky-terrace": [164, 137], "sk-reflecting-pool": [162, 132], "sk-herb-garden": [101, 131], "sk-bench-lawn": [98, 132], "sk-shrub-garden": [72, 132]}); // Round 841: the Sky Isles' buildings, ruins and roof gardens (sky-gen/building-px.json; one scale, the middle building 200px tall)
Object.assign(CITY_BUILDING_PX, {"el-market-hall": [204, 209], "el-food-hall": [179, 191], "el-trader-tower": [116, 206], "el-repair-shop": [126, 192], "el-pod-flats": [185, 205], "el-pod-row": [204, 160], "el-pod-house": [105, 212], "el-forest-cottage": [121, 191], "el-power-hall": [180, 208], "el-relay-station": [179, 224], "el-cooling-tower": [113, 189], "el-data-spire": [97, 221], "el-greenhouse": [205, 220], "el-seed-vault": [178, 196], "el-water-tower": [83, 206], "el-hydro-tower": [97, 209], "el-canopy-arcade": [213, 204], "el-apartment-court": [211, 222], "el-tea-house": [131, 208], "el-pod-spire": [69, 224], "el-bio-lab": [206, 209], "el-archive": [210, 228], "el-lift-station": [120, 224], "el-vine-spire": [67, 220], "el-rail-station": [207, 204], "el-bathhouse": [209, 211], "el-lantern-workshop": [135, 206], "el-beacon-spire": [94, 225], "el-toppled-pod": [168, 169], "el-dead-core": [170, 160], "el-broken-dome": [110, 148], "el-broken-flats": [106, 147], "el-snapped-spire": [80, 170], "el-crashed-ship": [169, 162], "el-fallen-relay": [169, 174], "el-cracked-vault": [118, 127], "el-burst-tower": [112, 139], "el-broken-gate": [108, 115], "el-moss-court": [170, 151], "el-ring-garden": [166, 151], "el-lantern-garden": [101, 154], "el-fern-path": [103, 162], "el-maple-strip": [78, 167], "el-fountain-court": [170, 150], "el-flower-beds": [162, 146], "el-rest-terrace": [101, 160], "el-stepping-stones": [96, 145], "el-potted-walk": [73, 152], "el-star-terrace": [172, 158], "el-reflecting-pool": [162, 146], "el-herb-garden": [96, 145], "el-bench-lawn": [97, 145], "el-shrub-garden": [66, 145]}); // Round 843: Elaris's techno-future forest city (assets/environment/wilds-gen/building-px.json: one scale, 0.52 of the sheets)

Object.assign(CITY_BUILDING_PX, {"control-tower": [188, 200], "dome-lab": [207, 194], "ring-tower": [164, 237], "solar-foundry": [188, 182], "uplink-station": [177, 196], "walled-bazaar": [218, 166], "wind-turbine-yard": [174, 232], "antenna-spire": [148, 209], "castle-bazaar": [244, 203], "cooling-works": [237, 195], "crane-garage": [242, 208], "depot-warehouse": [252, 175], "domed-capitol": [225, 199], "greenhouse-hall": [243, 187], "helipad-office": [228, 192], "mirror-tower": [232, 188], "observatory-court": [231, 198], "refinery": [216, 197], "reservoir": [221, 160], "shuttle-pad": [229, 211], "tank-tower": [154, 208], "terrace-house": [226, 201], "courtyard-villa": [248, 203], "deep-dish": [204, 206], "drone-depot": [252, 189], "glass-pyramid": [264, 192], "gravel-works": [251, 190], "guarded-hq": [249, 202], "palm-conservatory": [265, 194], "palm-hotel": [264, 203], "power-grid": [262, 193], "sail-pavilion": [262, 189], "sail-stadium": [254, 189], "smelter-works": [237, 181], "solar-water-plant": [245, 192], "turbine-plant": [236, 197], "water-treatment": [253, 187], "battery-tower": [128, 194], "capsule-pods": [130, 197], "condenser-block": [195, 202], "courtyard-flats": [210, 202], "crown-hotel": [109, 220], "data-tower": [94, 209], "drone-delivery": [250, 195], "glass-arcade": [254, 195], "glass-spire": [108, 213], "neon-arcade": [210, 196], "night-market": [267, 188], "noodle-house": [156, 191], "security-post": [254, 185], "slim-apartments": [123, 202], "sun-clinic": [143, 195], "tech-workshop": [213, 195], "algae-tower": [104, 210], "car-port": [245, 203], "clinic-flats": [149, 198], "holo-spire": [92, 221], "holo-theatre": [187, 192], "ice-plant": [198, 200], "palm-dome": [261, 190], "reactor-hall": [244, 185], "robot-repair": [168, 198], "rooftop-cafe": [162, 194], "sail-souk": [254, 194], "server-vault": [231, 199], "sorting-works": [220, 200], "stacked-villas": [132, 215], "sun-clock-tower": [98, 195], "twist-tower": [82, 211]}); // Round 803: Gemini's intact buildings (sheet-17-buildings-gemini.jpg, three quarters of the cut size; sheets 18, 19, 22 and 23 (desert tech), 0.62 of it; the monorail hubs left out, owner) // Round 499: Solaris's buildings (one sheet scale: a two-floor house about 190px tall); Round 790: the futuristic ones (2x2 Canva sheets, half the cut size)
// Round 819 (owner: "make them all the same scale, removing any that don't scale to fit properly"): one scale for Solaris, the
// city's and the dune buildings' (a storey about 45px, a doorway a little over half the hero). Drawn too small: towers of six or
// more floors, stadiums, plants with cooling towers or turbines, the shuttle pad and the giant dish; scaled up they would be over
// 270 x 300, past the biggest lot, so they are out (their pictures deleted). A few others were a little small and are scaled up
// by one factor for both sides.
const SOLARIS_OFF_SCALE = ["domed-capitol", "sail-stadium", "glass-pyramid", "ring-tower", "palm-hotel", "helipad-office", "slim-apartments", "crown-hotel", "twist-tower", "mirror-tower", "shuttle-pad", "deep-dish", "power-grid", "glass-spire", "data-tower", "holo-spire", "server-vault", "wind-turbine-yard", "cooling-works", "tank-tower", "water-treatment", "turbine-plant", "algae-tower"];
for (const k of Object.keys(GEN_THEMES.solaris.tdArt)) if (/^building-/.test(k)) GEN_THEMES.solaris.tdArt[k] = GEN_THEMES.solaris.tdArt[k].filter(n => !SOLARIS_OFF_SCALE.includes(n));
SOLARIS_OFF_SCALE.forEach(n => { delete CITY_BUILDING_PX[n]; });
Object.assign(CITY_BUILDING_PX, {"holo-theatre": [243, 250], "terrace-house": [260, 231], "control-tower": [226, 240], "guarded-hq": [269, 218], "courtyard-flats": [231, 222], "capsule-pods": [156, 236], "stacked-villas": [152, 247], "smelter-works": [261, 199], "refinery": [259, 236]});
Object.assign(CITY_TD_ART_BASE, {"ruinpic-market": ["burned-noodle-bar", "collapsed-arcade", "gutted-pawn-shop", "spilled-capsule-hotel"], "ruinpic-homes": ["collapsed-tenement", "crushed-containers", "burned-shanty", "snapped-tower"], "ruinpic-tech": ["shattered-office", "blown-server-block", "wrecked-substation", "toppled-relay"], "ruinpic-blast": ["crater-block", "gutted-front", "halved-building", "fallen-pile"], "parkpic-market": ["night-market-square", "seating-court", "hologram-square", "vending-alley"], "parkpic-homes": ["veg-garden", "playground", "basketball-court", "laundry-garden"], "parkpic-tech": ["glow-plaza", "zen-data-garden", "solar-shade-court", "drone-pad-garden"], "parkpic-garden": ["koi-garden", "shrine-garden", "bamboo-grove", "moss-lantern-garden"]}); // Round 502: the owner's ruins (by quarter, and the blast zone's) and walkable parks
Object.assign(CITY_BUILDING_PX, {"burned-noodle-bar": [193, 187], "collapsed-arcade": [191, 187], "gutted-pawn-shop": [106, 187], "spilled-capsule-hotel": [103, 187], "collapsed-tenement": [193, 195], "crushed-containers": [191, 180], "burned-shanty": [106, 185], "snapped-tower": [103, 191], "shattered-office": [192, 198], "blown-server-block": [192, 194], "wrecked-substation": [106, 183], "toppled-relay": [103, 199], "crater-block": [192, 192], "gutted-front": [191, 199], "halved-building": [105, 200], "fallen-pile": [116, 179], "night-market-square": [175, 175], "seating-court": [174, 153], "hologram-square": [96, 153], "vending-alley": [93, 162], "veg-garden": [175, 175], "playground": [174, 156], "basketball-court": [96, 174], "laundry-garden": [94, 173], "glow-plaza": [175, 170], "zen-data-garden": [174, 177], "solar-shade-court": [96, 172], "drone-pad-garden": [93, 163], "koi-garden": [174, 163], "shrine-garden": [174, 175], "bamboo-grove": [103, 190], "moss-lantern-garden": [94, 157]});
const CITY_BUILDING_FIT = { min: 0.75, max: 1.25, fillW: 0.8, fillH: 0.75 };
// Which picture (if any) stands on a building lot: one of the lot's own quarter that fits its box (bx: the lot less its 8px
// padding) at one scale for both sides, 0.75-1.25 of its size, and fills at least 80% of the box's width and 75% of its depth.
// Chosen from the lot alone (its seed, size and quarter), so a building across a room's edge is the same in both rooms.
function cityLotSpriteFits(l, bw, bh) { if (!GEN.topdown || l.use !== 'roof' || l.mall || cityIsRuin(l)) return [];
  const slot = 'building-' + l.district; if (!CITY_HAS(slot)) return []; const F = CITY_BUILDING_FIT, ok = [];
  for (const n of CITY_TD_ART[slot]) { const d = CITY_BUILDING_PX[n]; if (!d) continue; const s = Math.min(bw / d[0], bh / d[1], F.max);
    if (s >= F.min && d[0] * s >= bw * F.fillW && d[1] * s >= bh * F.fillH) ok.push({ slot, n, s, w: d[0] * s, h: d[1] * s }); }
  return ok; }
// No two lots within 40px of each other (side by side, back to back or across a narrow street) show the same picture: the
// city's choices are made once, in the lots' own order, each avoiding those already made around it.
// Round 540 (Codex's review: the bare-ground score is taken before squares are cut, landmarks merged and lots shrunk to their
// pictures, so it can't say what the finished room is made of): every cell of the finished world, per room, sorted into
// street, sidewalk, sea and shore, building / ruin / landmark / yard / walkable park, the room's open square, and the
// residual ground no rule claimed, with the largest residual patch (4-connected) per room. A diagnostic for comparing seeds:
// open ground isn't a fault in itself.
function genFinalCoverage(theme = GEN.id, seed = chronoSeed()) {
  return genWith(theme, () => { const wl = genWorld(String(seed)), { CW, CH, cell } = wl, C = FG_CELL, tag = new Uint8Array(CW * CH);
    const KIND = ['residual', 'street', 'sidewalk', 'sea', 'building', 'ruin', 'landmark', 'yard', 'park', 'square'], id = n => KIND.indexOf(n);
    for (let i = 0; i < cell.length; i++) tag[i] = cell[i] === 2 ? id('street') : cell[i] === 4 ? id('sidewalk') : cell[i] === 3 ? id('sea') : 0;
    for (const l of wl.lotsPx) { const k = l.use === 'landmark' ? 'landmark' : l.use === 'parkpic' ? 'park' : l.use === 'yard' ? 'yard' : l.ruinPic || l.ruin ? 'ruin' : 'building';
      for (let y = Math.floor(l.r[1] / C); y < Math.ceil(l.r[3] / C); y++) for (let x = Math.floor(l.r[0] / C); x < Math.ceil(l.r[2] / C); x++) if (x >= 0 && y >= 0 && x < CW && y < CH && !tag[y * CW + x]) tag[y * CW + x] = id(k); }
    const rooms = {}, total = {}; for (const n of KIND) total[n] = 0;
    for (const k of Object.keys(wl.pos)) { const [wx, wy] = wl.pos[k], ox = wx * FG_COLS, oy = wy * FG_ROWS;
      for (const q of (wl.plazas && wl.plazas[k]) || []) for (let y = q.y0; y < q.y1; y++) for (let x = q.x0; x < q.x1; x++) { const i = (oy + y) * CW + ox + x; if (!tag[i]) tag[i] = id('square'); }
      const n = {}; for (const m of KIND) n[m] = 0; const seen = new Uint8Array(FG_COLS * FG_ROWS); let largest = 0;
      for (let y = 0; y < FG_ROWS; y++) for (let x = 0; x < FG_COLS; x++) n[KIND[tag[(oy + y) * CW + ox + x]]]++;
      for (let y = 0; y < FG_ROWS; y++) for (let x = 0; x < FG_COLS; x++) { if (seen[y * FG_COLS + x] || tag[(oy + y) * CW + ox + x]) continue;
        let size = 0; const q = [[x, y]]; seen[y * FG_COLS + x] = 1;
        while (q.length) { const [a, b] = q.pop(); size++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + dx, ny = b + dy; if (nx < 0 || ny < 0 || nx >= FG_COLS || ny >= FG_ROWS || seen[ny * FG_COLS + nx] || tag[(oy + ny) * CW + ox + nx]) continue; seen[ny * FG_COLS + nx] = 1; q.push([nx, ny]); } }
        largest = Math.max(largest, size); }
      const all = FG_COLS * FG_ROWS, share = {}; for (const m of KIND) { share[m] = n[m] / all; total[m] += n[m]; }
      rooms[k] = { share, largestResidual: largest }; }
    const sum = Object.values(total).reduce((a, b) => a + b, 0), totals = {}; for (const m of KIND) totals[m] = total[m] / sum;
    return { theme, seed: String(seed), kinds: KIND, rooms, totals, worstResidual: Math.max(...Object.values(rooms).map(r => r.share.residual)) }; });
}
const CITY_BUILDING_SPREAD = 360; // Round 540: px round a lot (about half a room) where the same building picture is avoided when another fits as well
function cityLotSprite(l) { const wl = genWorld(chronoSeed()); if (GEN.spriteWorld) { const own = wl.lotsPx.find(q => q.seed === l.seed); return own && own.sprite || null; } // Round 501: chosen when the world was built
  if (!wl.spritePick) { const pick = wl.spritePick = new Map(), L = wl.lotsPx;
    L.forEach((q, i) => { const c = cityLotSpriteFits(q, q.r[2] - q.r[0] - 16, q.r[3] - q.r[1] - 16); if (!c.length) return; const near = new Set();
      for (let j = 0; j < i; j++) { const o = L[j]; if (o.r[0] < q.r[2] + 40 && o.r[2] > q.r[0] - 40 && o.r[1] < q.r[3] + 40 && o.r[3] > q.r[1] - 40) { const p = pick.get(o.seed); if (p) near.add(p.n); } }
      const st = chronoHash('bsprite:' + q.seed); let ch = null; for (let k = 0; k < c.length && !ch; k++) { const cand = c[(st + k) % c.length]; if (!near.has(cand.n)) ch = cand; }
      pick.set(q.seed, ch); }); } // (every fitting picture already next door: the lot keeps a generated building)
  return wl.spritePick.get(l.seed) || null; }

// Round 415: for each wall and shopfront strip, the columns (image px) of plain wall between windows (tools/prepare_city_art.py).
// Round 459: the gaps of the walls from the Round 452-454 sheets were marked by hand (a ruler over each picture: pillars,
// seams and plain wall between window bays); the measuring tool took the flat insides of dark or lit windows for plain wall
const CITY_TD_GAPS = {'wall-concrete': [4, 19, 29, 41, 127, 134, 147, 258, 440, 446, 453], 'wall-brick': [2, 11, 19, 73, 81, 291, 299, 307, 362, 371, 377, 435, 441, 447, 456, 515, 523, 585, 595, 601, 674, 741, 750, 756, 804], 'wall-panel': [19, 30, 40, 47, 58, 64, 75, 158, 206, 213, 222, 237, 246, 286, 293, 304, 310, 618, 657, 667, 677, 687, 698, 740, 748], 'shop-noodle': [0, 6, 18, 24, 30, 38, 57, 66, 78, 84, 92, 103, 113, 302, 436, 443, 452], 'shop-repair': [25, 34, 41, 48, 56, 63, 76, 170, 176, 197, 280, 287, 401, 409, 437, 444, 450, 457, 596, 606, 628, 641, 655, 662, 669, 675], 'shop-shutters': [12, 28, 40, 79, 85, 100, 107, 125, 238, 252, 306, 320, 473, 479, 506, 515, 527, 538, 544, 559, 665, 671, 688, 698, 717], 'ruin-brick': [2, 8, 19, 33, 91, 131, 138, 167, 173, 180, 186, 281, 348, 362, 429, 435, 442, 448, 519, 544, 611, 624, 692, 698, 705, 711, 783, 796, 806, 872, 880, 890], 'ruin-concrete': [5, 14, 21, 79, 105, 113, 162, 174, 254, 265, 276, 366, 466, 474, 529, 543, 655, 715, 725, 822, 842, 899, 906, 925, 977], 'ruin-cladding': [3, 186, 283, 365, 376, 566, 613, 626, 657, 664, 673, 685, 692, 705, 713, 725, 733, 752, 759, 771, 779, 787, 799, 810, 818, 831, 842, 850, 945], 'ruin-plaster': [53, 68, 80, 104, 131, 175, 196, 402, 426, 434, 441, 576, 591, 601, 640, 656, 672, 686, 697, 844, 854, 885, 914, 920, 928, 935], 'home-tenement': [23, 47, 69, 106, 119, 218, 225, 239, 248, 334, 345, 361, 445, 457, 471, 481, 564, 570, 578, 785, 795, 804, 888, 899, 952, 1022, 1029, 1133, 1144, 1151, 1163, 1244, 1253, 1262, 1351, 1400, 1480, 1492, 1499, 1579, 1589, 1596, 1610, 1618], 'home-shanty': [13, 68, 77, 139, 145, 151, 157, 163, 169, 175, 239, 246, 261, 269, 374, 381, 491, 498, 513, 527, 578, 681, 692, 725, 735, 854, 886], 'tech-megablock': [43, 68, 125, 131, 142, 190, 232, 286, 336, 388, 394, 431, 439, 482, 524, 572, 583, 625, 706, 717, 757, 801, 813, 860, 866, 873, 915, 1010], 'tech-lobby': [0, 26, 37, 61, 75, 87, 100, 129, 142, 152, 158, 172, 394, 402, 410, 426, 434, 697, 710, 743, 752, 791, 972, 982, 989, 1002, 1018], 'garden-ivy': [1, 12, 62, 71, 82, 96, 104, 113, 187, 443, 451, 479, 539, 632, 647, 665, 805, 811], 'garden-greenhouse': [115, 125, 140, 234, 252, 335, 353, 367, 376, 471, 575, 590, 687, 709, 720], 'garden-flowers': [15, 23, 44, 62, 76, 90, 107, 115, 124, 131, 148, 170, 578, 590, 602, 609, 643, 665, 673, 682], 'market-food': [3, 88, 105, 114, 124, 131, 159, 187, 196, 206, 274, 496, 1126, 1149, 1178, 1211, 1219, 1253, 1277, 1305, 1358, 1396, 1424, 1432, 1438, 1453, 1466, 1474, 1486, 1494, 1509, 1526, 1536, 1549, 1579, 1588, 1601, 1611, 1625, 1713], 'market-screens': [41, 61, 99, 105, 119, 126, 132, 140, 150, 278, 284, 293, 301, 559, 612, 689, 713, 719, 860, 873, 895, 901, 946, 952, 962, 968, 977, 1206, 1216, 1236, 1246, 1344, 1352, 1360, 1371, 1505, 1529, 1541, 1628, 1635, 1642, 1704, 1711], 'market-cloth': [13, 24, 67, 74, 83, 89, 142, 155, 319, 336, 450, 460, 467, 479, 498, 505, 515, 523, 590, 605, 769, 781, 793, 804, 835, 846, 890, 925, 959, 973, 981, 990, 1189, 1203, 1225, 1314, 1329, 1343, 1357, 1549, 1555, 1561, 1639, 1647, 1654, 1664, 1684, 1697], 'market-pawn': [12, 30, 46, 59, 68, 83, 94, 102, 113, 125, 136, 155, 301, 310, 340, 352, 575, 608, 782, 944, 953, 959, 966, 980, 988, 997, 1189, 1199, 1210, 1391, 1430, 1439, 1538, 1545, 1567, 1594, 1603, 1610, 1617, 1624, 1635, 1643, 1651, 1661, 1695, 1703, 1718, 1736, 1742], 'wall-strip': [12], 'wall-strip-dark': [12], 'wall-porthole': [17, 99, 187, 275], 'home-pods': [1, 128], 'ruin-panel': [15, 144], 'ruin-panel-blown': [12, 141], 'ruin-girder': [57, 205, 350], 'market-flats': [95, 195, 292], 'tech-glass': [33, 70, 143, 180, 217, 254, 290], 'tech-vents': [18, 102, 183, 265], 'garden-moss': [20, 118, 312], 'garden-planters': [12, 186], 'mall-glass-cyan': [38, 92, 145, 197, 250, 302], 'mall-glass-magenta': [38, 92, 145, 197, 250, 302], 'mall-entrance': [36, 166], 'tech-revolving': [20, 136], 'garden-plantshop': [4, 162], 'market-tech': [66, 168] };
// Round 420 (owner: "we need to have a rule for each texture tile, there should be tile for under buildings, tile for road,
// tile for curb, tile for waterfront, tile for roofs, and they should all be labeled and sorted clearly and accounted for in
// our algorithm for world generation"). Every surface of the top-down city, in drawing order, with its rule, whether it
// can be walked on, its folder (assets/environment/city-gen/surfaces/<key>/) and how its art is laid. `base` are the
// textures the generator lays (loaded by name, see GEN_THEMES.city.tex); `slot` names a list in CITY_TD_ART (art added
// with tools/prepare_city_art.py). Things that stand on the surfaces (rooftop props, signs, cars, trees) live in
// city-gen/props/<slot>/. tests/city-surfaces.test.cjs checks that every surface has its art, that every file in
// surfaces/ and props/ is listed here or in CITY_TD_ART, and the walk rules; tools/art-refresh/city-surfaces.md lists them.
const CITY_SURFACES = [
  { key: 'sea', label: 'Sea', kind: 'ground', walk: false, base: ['water'], rule: 'Only along the city edge, never inland. Round 446: its outline is the sea cells blurred into bays and headlands (never a staircase of cells), wobbled by world-wide noise; darker far out, pale teal shallows at the shore, a thin broken line of foam.' },
  { key: 'waterfront', label: 'Waterfront (beach sand)', kind: 'ground', walk: true, base: ['sand'], rule: 'The beach: from the shoreline to about one cell inland, wider in bays and narrower on points (Round 446); a darker wet band at the water; meets the sea with no border. Nothing is built within 75px of the sea.' },
  { key: 'waterfront-edge', label: 'Waterfront edge (sea wall)', kind: 'edge', walk: true, slot: 'waterfront-edge', drawn: true, rule: 'Round 506 (owner): the owner\'s sea wall strip laid along the beach (GEN.coastWall), coping against the paving, placed by world position; without it, Round 461: no strip art; the paving ends in a concrete lip drawn by the painter (GEN.coastLip) at full resolution along the sand, with a soft shadow on the sand. A strip bent round the curving coast broke into slices.' },
  { key: 'sidewalk', label: 'Sidewalk paving', kind: 'ground', walk: true, base: ['pavement-old'], slot: 'sidewalk', scale: 0.22, scales: { 'paving-slabs': 0.3, 'paving-hex': 0.3 }, rule: 'All ground that is not road, sea, sand, lot or park. One paving for the whole city, picked by the journey\'s seed (Round 445; a paving per block clashed across every alley). A strip one cell (25px) wide runs along every main road and round its corners, never built on; alleys have none. The squares where objects stand are sidewalk too: a 100px notch in the street wall.' },
  { key: 'road', label: 'Road (asphalt)', kind: 'ground', walk: true, base: ['road-wet'], scale: 0.45, rule: 'One texture for every road and alley (Round 430, owner: never mix textures without a border between them); main roads 100px, alleys 50px; crossings exactly as wide as the roads meeting in them. Round 445: street corners, squares and dead ends all turn on one 22px radius; a waypoint room has a plain crossing (no court); only a boss\'s room has a square. Vehicles park along east-west streets only (they are painted side-on).' },
  { key: 'curb', label: 'Curb (kerb along every road)', kind: 'edge', walk: true, slot: 'curb', rule: 'A kerb-stone strip along both edges of every road, on the sidewalk side, bent round corners.' },
  { key: 'lot', label: 'Under buildings (lot footing)', kind: 'ground', walk: false, base: ['yard', 'yard-cargo', 'yard-rubble'] /* Round 504: parking, cargo and rubble yards each their own ground */, scale: 0.3, rule: 'Under every building, yard and parking lot. Round 445: lots are laid out along the streets. The buildable ground (open ground less the sidewalks) is cut into rectangles, largest first; each into rows 7 to 13 cells deep and lots 5 to 11 cells wide, with one-cell alleys in about a third of the cuts; lots then grow over any sliver beside them. A lot with room for three full storeys is a building; a smaller one is a yard (cargo on the docks, rubble in a blast zone, a parking lot elsewhere) or a pocket park. Never over a street, a sidewalk or the shore.' },
  { key: 'park', label: 'Park (grass)', kind: 'ground', walk: true, base: ['overgrowth'], slot: 'park', rule: 'About 6% of building lots and 3 in 10 of the small lots; corners rounded; trees and rubble on it block; at least one clear cell of sidewalk from any other park and from the shore. Each park lays one grass from its folder over the whole park (Round 430: only one, never mixed), tiled 140px; with no grass art, the base overgrowth.' },
  { key: 'park-edge', label: 'Park edge (kerb round the grass)', kind: 'edge', walk: true, slot: 'park-edge', rule: 'One strip per park, round its rounded outline, on a solid base.' },
  { key: 'roof', label: 'Roofs', kind: 'building', walk: false, slot: 'roof', rule: 'One per building part, tiled 160px; a raised parapet and a cast shadow; rooftop props (props/) sized per kind, 18px clear of the edge. Round 445: no building has the same roof as the one beside or behind it, where the art allows.' },
  { key: 'wall', label: 'Building walls (one floor)', kind: 'building', walk: false, slot: 'wall', rule: 'Floor by floor, each starting and ending on plain wall between windows (CITY_TD_GAPS). Round 445: three floors at least, every storey 42 to 50px on screen (cityLotFloors): a lot too shallow for that is not a building. A building\'s street side and quarter come from the city\'s plan, so it looks the same in every room it reaches into; no building has the same wall as the one beside or behind it, where the art allows.' },
  { key: 'shop', label: 'Shopfronts (street floor)', kind: 'building', walk: false, slot: 'shop', rule: 'The street floor of a building whose street is to the south, fitted like a wall.' },
  // Round 424 (owner: "also destroyed buildings"): about one building in eight is a ruin, once both of its slots have art
  // Round 439 (owner's Sheets G, H, I): each quarter's own walls, roofs and street floors (CITY_DISTRICT_ART)
  { key: 'tech-wall', label: 'Downtown (tech quarter): walls (one floor)', kind: 'building', walk: false, slot: 'tech-wall', rule: 'The upper floors of every building in this quarter (chronoDistrict), fitted floor by floor between windows.' },
  { key: 'tech-roof', label: 'Downtown (tech quarter): roofs', kind: 'building', walk: false, slot: 'tech-roof', rule: 'Every building in this quarter, tiled 160px.' },
  { key: 'tech-shop', label: 'Downtown (tech quarter): street floor', kind: 'building', walk: false, slot: 'tech-shop', rule: 'The street floor of a building in this quarter whose street is to the south.' },
  { key: 'garden-wall', label: 'Garden quarter: walls (one floor)', kind: 'building', walk: false, slot: 'garden-wall', rule: 'The upper floors of every building in this quarter (chronoDistrict), fitted floor by floor between windows.' },
  { key: 'garden-roof', label: 'Garden quarter: roofs', kind: 'building', walk: false, slot: 'garden-roof', rule: 'Every building in this quarter, tiled 160px.' },
  { key: 'garden-shop', label: 'Garden quarter: street floor', kind: 'building', walk: false, slot: 'garden-shop', rule: 'The street floor of a building in this quarter whose street is to the south.' },
    { key: 'market-shop', label: 'Market quarter: street floor', kind: 'building', walk: false, slot: 'market-shop', rule: 'The street floor of a building in this quarter whose street is to the south.' },
    { key: 'market-wall', label: 'Market quarter: walls (one floor)', kind: 'building', walk: false, slot: 'market-wall', rule: 'Round 454: the upper floors of a building in this quarter, fitted floor by floor between windows.' },
    { key: 'market-roof', label: 'Market quarter: roofs', kind: 'building', walk: false, slot: 'market-roof', rule: 'Round 454: the roofs of this quarter (CITY_ROOF_KIT says what stands on each).' },
    { key: 'mall-wall', label: 'The mall: walls (one floor)', kind: 'building', walk: false, slot: 'mall-wall', rule: 'Round 453: the upper floors of the city\'s one mall (GEN.mall), fitted floor by floor between windows.' },
    { key: 'mall-roof', label: 'The mall: roof', kind: 'building', walk: false, slot: 'mall-roof', rule: 'Round 453: the mall\'s one roof; only small kit stands on it (CITY_ROOF_KIT).' },
    { key: 'mall-shop', label: 'The mall: street floor', kind: 'building', walk: false, slot: 'mall-shop', rule: 'Round 453: the mall\'s front, facing its walkway and parking: entrances and display windows.' },
  // Round 436 (owner's Sheet F): the homes district's own walls and roofs
  { key: 'home-wall', label: 'Homes district: walls (one floor)', kind: 'building', walk: false, slot: 'home-wall', rule: 'Every building in the homes quarter: 3 or 4 floors, no shopfront and no signs; fitted floor by floor between windows (CITY_TD_GAPS).' },
  { key: 'ruin-wall', label: 'Destroyed buildings (burnt-out wall, one floor)', kind: 'building', walk: false, slot: 'ruin-wall', rule: 'A ruin\'s walls, floor by floor between window holes. Round 445: ruins gather in blast zones (the 18% of the city where a smooth noise runs highest): about 6 in 10 buildings there, 1 in 50 elsewhere. A ruin has an ordinary roof and parapet with a large hole in it (props/roof-hole/), no rooftop kit, no shopfront and no signs.' }
];
const CITY_SURFACE_SLOTS = new Set(CITY_SURFACES.map(x => x.slot).filter(Boolean));
// Round 583: the scale a ground picture is drawn at, one answer for the painter and the world contract test. A theme's own
// setting for that picture first (as the theme was defined, before any painting); for a sidewalk picture with none, the surface
// list's (CITY_SURFACES: 'sidewalk' scale, or its per-picture scales); else full size.
function genTexScale(n) {
  if (!GEN.texScaleOwn) GEN.texScaleOwn = Object.assign({}, GEN.texScale || {});
  if (n in GEN.texScaleOwn) return GEN.texScaleOwn[n];
  if (typeof CITY_TD_ART !== 'undefined' && (CITY_TD_ART.sidewalk || []).some(x => cityArtPath('sidewalk', x) === n)) { const r = CITY_SURFACES.find(x => x.key === 'sidewalk'); return (r.scales && r.scales[n.split('/').pop()]) || r.scale; }
  return 1; }
// Round 583: two loaded pictures are the same picture: the same file, or files a theme declares as copies (GEN.samePics: lists
// of art paths holding one picture, e.g. the Sky Isles' ground and sidewalk decks).
function genSamePicture(a, b) {
  const f = i => String(i && i.src || '').split('?')[0].replace(/^.*?assets\//, 'assets/'); const fa = f(a), fb = f(b); if (!fa || !fb) return false; if (fa === fb) return true;
  return (GEN.samePics || []).some(l => l.some(p => fa.endsWith(p + '.webp')) && l.some(p => fb.endsWith(p + '.webp'))); }
function cityArtPath(slot, n) { const sl = GEN.surfaceSlots || CITY_SURFACE_SLOTS; return (sl.has(slot) ? 'surfaces/' : 'props/') + ((GEN.slotDir && GEN.slotDir[slot]) || slot) + '/' + n; }
function cityTdArtNames() { return Object.entries(CITY_TD_ART).flatMap(([slot, l]) => l.map(n => cityArtPath(slot, n))); }
// Round 413 (owner: "the edges dont have rounded corner which is a problem, we need edges that can be curved and used at
// 90 degree angles"): a border strip laid along any outline, as spline and path tools in 2D editors bend a strip. The
// outline of `mask` (alpha over half, the mask's top-left at room px ox,oy) is traced with marching squares every 4 room
// px, the crossing points placed by the mask's own alpha so curves come out smooth, and each little segment draws a
// slice of the strip turned to the outline, its top on the line and its depth T going inward. The slice is taken from the
// strip at the segment's world position, so straight runs read as one strip and it runs on across rooms.
// Round 463 (owner: "are you using 3x3 bitmasking for this? can you implement it?"): the streets and their kerbs from the
// city's 25px cells. Each street cell reads its 3x3 neighbourhood: a corner with no street on either side is rounded off
// (radius r), and a sidewalk cell with street on two sides of a corner gets a fillet there; so the road's edge always lies
// on a grid line or on one of those arcs. The kerb is laid centred on that edge (half over the road, half over what is
// beside it): each straight run is one piece of strip, each corner an arc of it, the strip taken from world position.
function cityGridRoad(road, x0, y0, nx, ny, C, r, K, W, H) { // road(cx, cy) over cells x0..x0+nx; returns the road's mask
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff';
  for (let cy = -2; cy < ny + 2; cy++) for (let cx = -2; cx < nx + 2; cx++) { const X = cx * C * K, Y = cy * C * K, S = C * K, R = r * K, at = (a, b) => road(x0 + cx + a, y0 + cy + b);
    if (at(0, 0)) { const tl = !at(-1, 0) && !at(0, -1) ? R : 0, tr = !at(1, 0) && !at(0, -1) ? R : 0, br = !at(1, 0) && !at(0, 1) ? R : 0, bl = !at(-1, 0) && !at(0, 1) ? R : 0;
      g.beginPath(); g.moveTo(X + tl, Y); g.lineTo(X + S - tr, Y); if (tr) g.arc(X + S - tr, Y + tr, tr, -Math.PI / 2, 0); g.lineTo(X + S, Y + S - br); if (br) g.arc(X + S - br, Y + S - br, br, 0, Math.PI / 2);
      g.lineTo(X + bl, Y + S); if (bl) g.arc(X + bl, Y + S - bl, bl, Math.PI / 2, Math.PI); g.lineTo(X, Y + tl); if (tl) g.arc(X + tl, Y + tl, tl, Math.PI, Math.PI * 1.5); g.closePath(); g.fill(); }
    else for (const [a, b, px, py, a0, a1] of [[-1, -1, X, Y, Math.PI * 1.5, Math.PI], [1, -1, X + S, Y, Math.PI, Math.PI / 2], [1, 1, X + S, Y + S, Math.PI / 2, 0], [-1, 1, X, Y + S, 0, -Math.PI / 2]]) {
      if (!(at(a, 0) && at(0, b))) continue; // a fillet in this corner: the corner square less a quarter circle centred r in from it
      const cx2 = px - a * R, cy2 = py - b * R, A = Math.atan2(0, px - cx2), B = Math.atan2(py - cy2, 0); let dl = B - A; while (dl > Math.PI) dl -= 2 * Math.PI; while (dl <= -Math.PI) dl += 2 * Math.PI; void a0; void a1;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px, cy2); g.arc(cx2, cy2, R, A, B, dl < 0); g.closePath(); g.fill(); } }
  return c; }
// Round 465 (owner: "overlapping edges, any way to create a rule to keep this from happening?"): one edge per seam. A lot's
// rim is drawn only where the cell beside it is open paving: a seam with a street is the kerb's, a seam with a building is
// the building's own wall, and of two yards or parks side by side only the lower-numbered one draws the shared seam.
var cityRimWorld = null; // Round 824: the world being finished (cityYardNamesBuild), when it is not the journey's own seed
function cityRimKeep(l) { const wl = cityRimWorld || genWorld(chronoSeed()), C = FG_CELL;
  if (!wl.lotIndex) { wl.lotIndex = new Int32Array(wl.CW * wl.CH).fill(-1); wl.lotsPx.forEach((q, i) => { for (let y = q.r[1] / C; y < q.r[3] / C; y++) for (let x = q.r[0] / C; x < q.r[2] / C; x++) wl.lotIndex[y * wl.CW + x] = i; }); }
  // Round 475 (owner: "found an issue with edges, can we fix this with rules?"): yards beside yards and parks beside parks are
  // one area (`wl.rimLead`, the lowest lot of each group): one rim round the whole of it, none down the middle
  if (!wl.rimLead) { const kind = q => q.use === 'park' ? 'park' : cityIsYard(q) ? 'yard' : null, lead = wl.lotsPx.map((q, i) => i), find = i => lead[i] === i ? i : (lead[i] = find(lead[i]));
    for (let y = 0; y < wl.CH; y++) for (let x = 0; x < wl.CW; x++) { const a = wl.lotIndex[y * wl.CW + x]; if (a < 0 || !kind(wl.lotsPx[a])) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) { if (x + dx >= wl.CW || y + dy >= wl.CH) continue; const b = wl.lotIndex[(y + dy) * wl.CW + x + dx]; if (b < 0 || b === a || kind(wl.lotsPx[b]) !== kind(wl.lotsPx[a])) continue; const ra = find(a), rb = find(b); if (ra !== rb) { if (ra < rb) lead[rb] = ra; else lead[ra] = rb; } } }
    wl.rimLead = wl.lotsPx.map((q, i) => find(i)); }
  const idx = wl.lotsPx.indexOf(l) >= 0 ? wl.lotsPx.indexOf(l) : wl.lotsPx.findIndex(q => q.seed === l.seed), me = wl.rimLead[idx];
  const fn = (X, Y, NX, NY) => { if (NX < 0 || NY < 0 || NX >= wl.CW || NY >= wl.CH) return true; const c = wl.cell[NY * wl.CW + NX]; if (c === 2) return false;
    const o = wl.lotIndex[NY * wl.CW + NX]; if (o < 0) return true; const lo = wl.rimLead[o]; if (lo === me) return false; const ol = wl.lotsPx[o]; if (ol.use === 'roof' || ol.use === 'landmark' || ol.use === 'plaza' || ol.use === 'parkpic' /* Round 502: a park picture has its own kerb */ || ol.bare /* Round 824: an empty yard is plain paving */) return true; return me < lo; };
  fn.lead = idx === me; fn.me = me; fn.inArea = (X, Y) => { if (X < 0 || Y < 0 || X >= wl.CW || Y >= wl.CH) return false; const o = wl.lotIndex[Y * wl.CW + X]; return o >= 0 && wl.rimLead[o] === me; };
  { const q = wl.lotsPx[idx].r, x0 = q[0] / C, y0 = q[1] / C, x1 = q[2] / C - 1, y1 = q[3] / C - 1; // which of the lot's corners the rim turns round (else the ground runs square to the corner)
    fn.corners = [fn(x0, y0, x0, y0 - 1) && fn(x0, y0, x0 - 1, y0), fn(x1, y0, x1, y0 - 1) && fn(x1, y0, x1 + 1, y0), fn(x1, y1, x1, y1 + 1) && fn(x1, y1, x1 + 1, y1), fn(x0, y1, x0, y1 + 1) && fn(x0, y1, x0 - 1, y1)]; } fn.street = (X, Y) => X >= 0 && Y >= 0 && X < wl.CW && Y < wl.CH && wl.cell[Y * wl.CW + X] === 2; return fn; } // Round 469: a building no longer borders its lot's edge (it stands 8px in, Round 466), so a rim is drawn against it; only a street (its kerb) or a neighbouring yard/park that draws the shared rim takes it over
function cityGridKerb(ctx, road, x0, y0, nx, ny, C, r, K, art, T, wx0, wy0, keep, off) { off = off || 0; // off: Round 469, px the strip is moved toward the inside (a lot's rim lies wholly inside its lot) // keep(X, Y, NX, NY): whether the seam between world cell X,Y (inside) and NX,NY gets this edge (Round 465) // wx0, wy0: the room's origin in world px
  if (!art || !art.naturalWidth) return; const key = (x, y) => x + ',' + y, out = new Map();
  for (let cy = -2; cy < ny + 2; cy++) for (let cx = -2; cx < nx + 2; cx++) { if (!road(x0 + cx, y0 + cy)) continue; const at = (a, b) => road(x0 + cx + a, y0 + cy + b);
    // edges with the road on their right (screen y down)
    const X = x0 + cx, Y = y0 + cy, ok = (a, b) => !at(a, b) && (!keep || keep(X, Y, X + a, Y + b));
    if (ok(0, -1)) out.set(key(cx, cy), [cx + 1, cy]); if (ok(1, 0)) out.set(key(cx + 1, cy), [cx + 1, cy + 1]); if (ok(0, 1)) out.set(key(cx + 1, cy + 1), [cx, cy + 1]); if (ok(-1, 0)) out.set(key(cx, cy + 1), [cx, cy]); }
  // (two edges from one point only where streets touch at a corner; the Map keeps one, the other loop is found from its own start)
  const seen = new Set(), loops = [], into = new Set([...out.values()].map(v => key(...v)));
  const walk = k0 => { const pts = []; let k = k0, guard = 0; while (!seen.has(k) && guard++ < 5000) { seen.add(k); const [x, y] = k.split(',').map(Number); pts.push([x, y]); if (!out.has(k)) break; k = key(...out.get(k)); } return { pts, closed: k === k0 && out.has(pts[pts.length - 1].join(',')) }; };
  for (const [k0] of out) if (!into.has(k0)) loops.push(walk(k0)); // open lines first (they run off the area), from their start
  for (const [k0] of out) if (!seen.has(k0)) loops.push(walk(k0));
  const k = art.height / T, AW = art.width / k, S = C, R = r;
  const strip = (s0, len) => { let x = 0, sx = ((s0 % AW) + AW) % AW; while (x < len - 0.01) { const piece = Math.min(AW - sx, len - x); ctx.drawImage(art, sx * k, 0, Math.max(0.5, piece * k), art.height, x * K, 0, piece * K + 0.6, T * K); x += piece; sx = 0; } };
  for (const { pts, closed } of loops) { const n = pts.length; if (n < 2) continue; // corners: where the direction changes
    const dir = i => { const a = pts[((i % n) + n) % n], b = pts[(((i + 1) % n) + n) % n]; return [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]; }, corners = [];
    for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) { const d0 = dir(i - 1), d1 = dir(i); if (d0[0] !== d1[0] || d0[1] !== d1[1]) corners.push(i); }
    const ends = closed ? corners : [0, ...corners, n - 1]; if (closed && !corners.length) continue;
    for (let j = 0; j < (closed ? ends.length : ends.length - 1); j++) { const i0 = ends[j], i1 = ends[(j + 1) % ends.length], d = dir(i0), L = closed ? ((((i1 - i0) % n) + n) % n || n) : i1 - i0; if (L <= 0) continue;
      // (Round 471, owner: "make the park edge run up until the curb edge"): a rim's open end runs on to the edge it gives way
      // to: up to the kerb's inner face (3.5px, half the kerb) where a street touches that corner, else right to the corner
      const openCut = i => { if (!keep || !keep.street) return 0; const [px, py] = pts[i], X = x0 + px, Y = y0 + py; return [[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([a, b]) => keep.street(X + a, Y + b)) ? 3.5 : 0; };
      // Round 583 (owner: "change the sky edges to clean straight cuts so that its easier to edge"): r = 0 turns each corner square.
      // An outer corner is covered where the two runs overlap; at an inner one each run goes on by the strip's width to close it
      const inner = i => { const d0 = dir(i - 1), d1 = dir(i); return d0[0] * d1[1] - d0[1] * d1[0] <= 0; }, sq = i => (R ? R : inner(i) ? -T : 0);
      const cutA = closed || j > 0 ? sq(i0) : openCut(i0), cutB = closed || j < ends.length - 2 ? sq(i1) : openCut(i1);
      const A = [pts[i0][0] * S, pts[i0][1] * S], nr = [-d[1], d[0]] /* the road's side */, cut = cutA, len = L * S - cutA + cutB;
      if (!R) { // Round 584 (owner: "corners of the edges don't align ... the texture doesnt align"): square corners are mitred like a
        // picture frame: each run's strip is cut at 45 degrees at a corner, so the two runs' patterns meet on the diagonal instead
        // of lying one over the other. Local frame: u along the run from its start vertex, v 0 = the strip's inner edge, T = the seam.
        const conv = i => { const d0 = dir(i - 1), d1 = dir(i); return d0[0] * d1[1] - d0[1] * d1[0] > 0; }, Lf = L * S, openA = !(closed || j > 0), openB = !(closed || j < ends.length - 2);
        const oA = openA ? cutA : 0, iA = openA ? cutA : (conv(i0) ? T : -T), oB = openB ? Lf - cutB : Lf, iB = openB ? Lf - cutB : (conv(i1) ? Lf - T : Lf + T), u0 = Math.min(oA, iA), u1 = Math.max(oB, iB);
        ctx.save(); ctx.translate((A[0] + nr[0] * (T / 2 + off)) * K, (A[1] + nr[1] * (T / 2 + off)) * K); ctx.rotate(Math.atan2(d[1], d[0])); ctx.scale(1, -1);
        ctx.beginPath(); ctx.moveTo(oA * K, T * K); ctx.lineTo(oB * K, T * K); ctx.lineTo(iB * K, 0); ctx.lineTo(iA * K, 0); ctx.closePath(); ctx.clip();
        ctx.translate(u0 * K, 0); strip(wx0 * d[0] + wy0 * d[1] + (A[0] + d[0] * u0) * d[0] + (A[1] + d[1] * u0) * d[1], u1 - u0); ctx.restore(); continue; } // the run, less r at each end that turns into an arc
      ctx.save(); ctx.translate((A[0] + d[0] * cut + nr[0] * (T / 2 + off)) * K, (A[1] + d[1] * cut + nr[1] * (T / 2 + off)) * K); ctx.rotate(Math.atan2(d[1], d[0])); ctx.scale(1, -1);
      strip(wx0 * d[0] + wy0 * d[1] + (A[0] + d[0] * cut) * d[0] + (A[1] + d[1] * cut) * d[1], L * S - cutA - cutB); ctx.restore(); void len; if (!closed && j === ends.length - 2) continue;
      if (!R) continue; // (square corners: no arc)
      // the arc at the run's end: centre r back along this run and r on along the next
      const V = [pts[i1][0] * S, pts[i1][1] * S], e = dir(i1), cen = [V[0] - d[0] * R + e[0] * R, V[1] - d[1] * R + e[1] * R], convex = d[0] * e[1] - d[1] * e[0] > 0;
      const aStart = Math.atan2(V[1] - d[1] * R - cen[1], V[0] - d[0] * R - cen[0]), aEnd = Math.atan2(V[1] + e[1] * R - cen[1], V[0] + e[0] * R - cen[0]); let sweep = aEnd - aStart; while (sweep > Math.PI) sweep -= 2 * Math.PI; while (sweep < -Math.PI) sweep += 2 * Math.PI;
      const steps = Math.max(4, Math.ceil(Math.abs(sweep) * (R + T) / 1.5)), sg2 = convex ? -off : off, rr = (convex ? R - T / 2 : R + T / 2) + sg2, r0 = Math.max(0, R - T / 2 + sg2), r1 = R + T / 2 + sg2;
      for (let q = 0; q < steps; q++) { const t0 = aStart + sweep * q / steps, t1 = aStart + sweep * (q + 1) / steps, tm = (t0 + t1) / 2;
        ctx.save(); ctx.beginPath(); ctx.arc(cen[0] * K, cen[1] * K, (r1 + 0.5) * K, t0 - 0.002 * Math.sign(sweep), t1 + 0.002 * Math.sign(sweep), sweep < 0); ctx.arc(cen[0] * K, cen[1] * K, Math.max(0, r0 - 0.5) * K, t1 + 0.002 * Math.sign(sweep), t0 - 0.002 * Math.sign(sweep), sweep > 0); ctx.closePath(); ctx.clip();
        const tan = [-Math.sin(tm) * Math.sign(sweep), Math.cos(tm) * Math.sign(sweep)], P0 = [cen[0] + Math.cos(tm) * rr, cen[1] + Math.sin(tm) * rr], toRoad = convex ? [-Math.cos(tm), -Math.sin(tm)] : [Math.cos(tm), Math.sin(tm)];
        ctx.translate(P0[0] * K, P0[1] * K); ctx.rotate(Math.atan2(tan[1], tan[0])); if (toRoad[0] * -tan[1] + toRoad[1] * tan[0] > 0) ctx.scale(1, -1); // (the strip's top on the road's side, running away from the road)
        ctx.translate(-T * K, 0); strip(q * 1.3, 2 * T); ctx.restore(); } } } }
// Round 517: a world's bridges near a room (world 25px cells x0..x0+32, y0..y0+20, with a margin): each group of road cells
// over a river, its box stretched to the road's full width and one cell onto land at both ends along the crossing.
function cityBridgeSpans(road, river, x0, y0) { const M = 8, seen = new Set(), out = [];
  for (let Y = y0 - M; Y < y0 + FG_ROWS + M; Y++) for (let X = x0 - M; X < x0 + FG_COLS + M; X++) { const k = X + ',' + Y; if (seen.has(k) || !road(X, Y) || !river(X, Y)) continue;
    const q = [[X, Y]], cells = []; seen.add(k);
    while (q.length) { const [a, b] = q.pop(); cells.push([a, b]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nk = (a + dx) + ',' + (b + dy); if (!seen.has(nk) && road(a + dx, b + dy) && river(a + dx, b + dy)) { seen.add(nk); q.push([a + dx, b + dy]); } } }
    let bx0 = Math.min(...cells.map(c => c[0])), bx1 = Math.max(...cells.map(c => c[0])) + 1, by0 = Math.min(...cells.map(c => c[1])), by1 = Math.max(...cells.map(c => c[1])) + 1;
    // the crossing runs the way the road goes on past the water: road cells beyond the box's left and right, or above and below
    const run = (xa, ya, dx, dy, n) => { let c = 0; for (let t = 0; t < n; t++) if (road(xa + dx * t, ya + dy * t)) c++; return c; };
    let h = 0, v = 0; for (let y = by0; y < by1; y++) { if (road(bx0 - 1, y)) h++; if (road(bx1, y)) h++; } for (let x = bx0; x < bx1; x++) { if (road(x, by0 - 1)) v++; if (road(x, by1)) v++; } void run;
    const horiz = h >= v;
    if (horiz) { while (road(bx0, by0 - 1) && by0 > y0 - M - 8) by0--; while (road(bx0, by1) && by1 < y0 + FG_ROWS + M + 8) by1++; // the road's full width
      // (the road's width is where it runs on past the water, measured one cell beyond the deck)
      let t0 = by0, t1 = by1; for (let y = by0 - 6; y < by1 + 6; y++) if (road(bx0 - 1, y) && road(bx1, y)) { t0 = Math.min(t0, y); t1 = Math.max(t1, y + 1); } by0 = t0; by1 = t1; bx0 -= 1; bx1 += 1; }
    else { let t0 = bx0, t1 = bx1; for (let x = bx0 - 6; x < bx1 + 6; x++) if (road(x, by0 - 1) && road(x, by1)) { t0 = Math.min(t0, x); t1 = Math.max(t1, x + 1); } bx0 = t0; bx1 = t1; by0 -= 1; by1 += 1; }
    const across = horiz ? by1 - by0 : bx1 - bx0, along = horiz ? bx1 - bx0 : by1 - by0; if (across > 6 || along > 20 || along < 3) continue; // Round 519: only a true crossing (a road running along a river is not a bridge)
    // Round 587 (owner: "lets not have the bridge overlap with other edges as a rule, it can overlap the road"): how far its own road
    // runs on straight past the water on each side, in cells (from the span's land cell), with no side street joining: the
    // bridge may reach that far onto land and no further, so it never covers a junction's kerbs or anything beside the road
    const straight = horiz ? X => { for (let y = by0; y < by1; y++) if (!road(X, y) || river(X, y)) return false; return !road(X, by0 - 1) && !road(X, by1); }
      : Y => { for (let x = bx0; x < bx1; x++) if (!road(x, Y) || river(x, Y)) return false; return !road(bx0 - 1, Y) && !road(bx1, Y); };
    // Round 809: rails run on over the river's sandy banks to the first paving past them (where the ground beside the road on both
    // sides is sand: a cell whose 50px square or any square round it is water), up to 4 cells each way, so the bridge spans the whole beach
    if (GEN.bridgeRails && !GEN.skyEdge /* (Round 841: a floating world has no beach: its rails end at the island's edge) */) { const W50 = (x, y) => river(x * 2, y * 2), sandy = (X, Y) => { const x = Math.floor(X / 2), y = Math.floor(Y / 2); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (W50(x + i, y + j)) return true; return false; };
      const across = horiz ? [by0, by1] : [bx0, bx1], onRoad = t => { for (let u = across[0]; u < across[1]; u++) if (!(horiz ? road(t, u) : road(u, t))) return false; return true; }, sandAt = t => horiz ? sandy(t, across[0] - 1) && sandy(t, across[1]) : sandy(across[0] - 1, t) && sandy(across[1], t); // (the ground beside the road on both sides)
      // (Round 811, owner: "Your inner corner of the bridges is also not a smooth edge corner": never into a junction's corner: the
      // span stops a cell short of any road joining from the side, so the rail's end post stands clear of the kerb's arc)
      const sideRoad = t => horiz ? road(t, across[0] - 1) || road(t, across[1]) : road(across[0] - 1, t) || road(across[1], t);
      for (let n = 0; n < 4 && onRoad((horiz ? bx0 : by0) - 1) && sandAt(horiz ? bx0 : by0) && !sideRoad((horiz ? bx0 : by0) - 1) && !sideRoad((horiz ? bx0 : by0) - 2); n++) { if (horiz) bx0--; else by0--; }
      for (let n = 0; n < 4 && onRoad(horiz ? bx1 : by1) && sandAt((horiz ? bx1 : by1) - 1) && !sideRoad(horiz ? bx1 : by1) && !sideRoad((horiz ? bx1 : by1) + 1); n++) { if (horiz) bx1++; else by1++; } }
    let runA = 0, runB = 0; if (horiz) { for (let X = bx0; straight(X) && runA < 8; X--) runA++; for (let X = bx1 - 1; straight(X) && runB < 8; X++) runB++; }
    else { for (let Y = by0; straight(Y) && runA < 8; Y--) runA++; for (let Y = by1 - 1; straight(Y) && runB < 8; Y++) runB++; }
    // Round 807 (owner: "it's larger than the land on the right side and overlaps the water", "the landing plates should never
    // touch water"): with GEN.bridgeFitBank each end lands at the first distance past the water (from GEN.bridgeLand on, within its
    // road's straight run) where its whole landing plate lies on dry ground (landA / landB, px); clear is the fewest dry cells
    // beside the road under the plates as placed, which genBridgeWide shrinks the bridge to where no landing fits
    let clear = 8, landA = 0, landB = 0;
    if (GEN.bridgeFitBank) { const roadW = (horiz ? by1 - by0 : bx1 - bx0) * FG_CELL, wide = genBridgeWide(roadW), band = horiz ? (GEN.bridgeDeck || CITY_BRIDGE_DECK_BASE)[1] - (GEN.bridgeDeck || CITY_BRIDGE_DECK_BASE)[0] : (GEN.bridgeV || CITY_BRIDGE_V).north.w;
      const need = Math.ceil(Math.max(0, genBridgePlate(horiz) * wide - roadW) / 2 / FG_CELL) + 1, depth = Math.max(1, Math.ceil((GEN.bridgePlateDepth || 95) * wide / band / FG_CELL));
      const dry = (X, Y, dx, dy) => { let n = 0; while (n < 8 && !river(X + dx * n, Y + dy * n)) n++; return n; };
      const side = (c) => horiz ? (river(c, by0) ? 0 : Math.min(dry(c, by0 - 1, 0, -1), dry(c, by1, 0, 1))) : (river(bx0, c) ? 0 : Math.min(dry(bx0 - 1, c, -1, 0), dry(bx1, c, 1, 0)));
      const first = horiz ? [bx0 + 1, bx1 - 1] : [by0 + 1, by1 - 1], t0 = Math.ceil((GEN.bridgeLand != null ? GEN.bridgeLand : 20) / FG_CELL);
      const windowMin = (edge, d, t) => { let m = 8; for (let i = 0; i < depth; i++) m = Math.min(m, side(edge + d * (t - i))); return m; };
      [[first[0], -1, runA], [first[1], 1, runB]].forEach(([edge, d, run], e) => { let got = 0, m = windowMin(edge, d, Math.min(run, t0));
        for (let t = t0; t <= run; t++) { const w = windowMin(edge, d, t); if (w >= need) { got = t; m = w; break; } }
        if (e === 0) landA = got * FG_CELL; else landB = got * FG_CELL; clear = Math.min(clear, m); }); }
    if (!out.some(o => o.x0 === bx0 && o.y0 === by0)) out.push({ x0: bx0, y0: by0, x1: bx1, y1: by1, horiz, runA, runB, clear, landA, landB }); }
  return out; }
// Round 519 (owner: "lets just generate an over the top bridge graphic"): the owner's grand bridge in three pieces (src/bridge-sheet.jpeg):
// gate towers at each end and a middle section that repeats. Every piece is scaled by one factor so the deck between its
// balustrades (rows 100-452 of the 506px-tall pieces) is the road's width; the ends stand on the banks and the middle repeats
// across the water, the last copy cut short. A bridge shorter than its two ends is lengthened along the road, centred. North
// to south it is the same picture turned 90 degrees (it is drawn straight down). World positions, so both rooms at a seam
// draw the same bridge.
const CITY_BRIDGE_DECK_BASE = [124, 266] /* Round 806: Gemini's simpler Solaris bridge (no glass), cut by tools/cut_solaris_bridges.py (was Round 800's glass bridge); Round 807: the band between its parapets matched the road; Round 808 (owner: "expand the bridge so the road fits without cutting off pillars"): the band between the posts' inner edges (the bottom posts' caps reach up to row 270 in the tilted view), so the road and its kerb pass between them */, CITY_BRIDGE_COVER = 1.3; /* Round 526 (owner: "make the bridge bigger so it covers the road underneath better"): the deck between the balustrades is 1.3 x the road's width, centred on it */
const CITY_BRIDGE_PIECES = [198, 350, 207]; // (the west, middle and east pieces' widths in their own px)
// Round 528 (the owner's north-south sheet, src/bridge-vertical-sheet.jpeg): the same bridge running top to bottom, drawn tilted
// like the buildings (towers upright). Measured in each piece's own px: the deck between the balustrades' outer edges starts
// at x deckL and is 450 wide (the south piece 445: it has its own scale); the north piece's deck starts at y 194 and its cut is
// its bottom (489); the middle's deck runs from cut 31 to cut 435 (it repeats every 404); the south piece's top cut is at 35 and
// its deck ends at 689 (its towers hang below, the front of them showing).
const CITY_BRIDGE_V = { north: { deckL: 68, w: 242, start: 6, cut: 178 }, mid: { deckL: 68, w: 242, top: 0, bottom: 240 }, south: { deckL: 68, w: 242, top: 0, end: 198 } }; // (Round 806; Round 808: between the posts, as above)
// Round 553 (owner: "i want some variation in clouds"): the owner's loose clouds (props/cloud/) scattered over the open sky
// from the seed, in world positions (a cloud over a room's edge is drawn by both rooms), one chance in two on each 260px of
// sky, only where the cloud's middle is over the sky, clipped to the sky so it passes under the islands; never drawn wider
// than its picture (a third to a half of it).
function genSkyClouds(ctx, key, seaMask, K, W, H, imgs) {
  const list = (CITY_TD_ART.cloud || []).map(n => imgs[cityArtPath('cloud', n)]).filter(i => i && i.naturalWidth); if (!list.length) return;
  const seed = chronoSeed(), [wx, wy] = GEN.world(key), ox = wx * 800, oy = wy * 500, STEP = 260, M = 320, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); let any = false;
  for (let gy = Math.floor((oy - M) / STEP); gy <= Math.floor((oy + 500 + M) / STEP); gy++) for (let gx = Math.floor((ox - M) / STEP); gx <= Math.floor((ox + 800 + M) / STEP); gx++) {
    const h = chronoHash(seed + ':cloud:' + gx + ',' + gy), u = k => ((h >>> k) & 255) / 255; if (u(0) > 0.5) continue;
    const img = list[(h >>> 8) % list.length], w = img.naturalWidth * (0.33 + 0.17 * u(16)), hh = w * img.naturalHeight / img.naturalWidth;
    const cx = gx * STEP + STEP * (0.15 + 0.7 * u(24)), cy = gy * STEP + STEP * (0.15 + 0.7 * u(4));
    if (!(GEN.hole && GEN.hole(seed, Math.floor(cx / 50), Math.floor(cy / 50)))) continue; // (its middle over the sky)
    const x = cx - w / 2 - ox, y = cy - hh / 2 - oy; if (x > 800 || y > 500 || x + w < 0 || y + hh < 0) continue;
    g.save(); g.globalAlpha = 0.92; if (u(12) < 0.5) { g.translate((x + w) * K, y * K); g.scale(-1, 1); g.drawImage(img, 0, 0, w * K, hh * K); } else g.drawImage(img, x * K, y * K, w * K, hh * K); g.restore(); any = true; }
  if (!any) return; g.globalCompositeOperation = 'destination-in'; g.drawImage(seaMask, 0, 0); ctx.drawImage(c, 0, 0); }
// Round 841 (owner: the Sky Isles as a white, silver and sapphire city floating over the clouds): what hangs under and drifts
// round the islands, drawn into the sky (clipped to it, so the islands, roads and bridges stay on top), in world positions so
// both rooms at a seam draw the same.
// The rock under each island (props/underside/): along every south edge (a row of island cells, GEN.hole's ground, with open sky
// below; a bridge's road over the sky is not an island) a left end, middle sections side by side and a right end, every piece at
// GEN.undersideScale of its picture, its flat top hidden behind the island's edge; a run too short for its two ends takes one
// whole underside, scaled by one factor to the run's width.
function genSkyUndersides(ctx, key, seaMask, K, W, H, imgs) {
  const get = re => (CITY_TD_ART.underside || []).filter(n => re.test(n)).map(n => imgs[cityArtPath('underside', n)]).filter(i => i && i.naturalWidth);
  const mids = get(/^mid-/), lefts = get(/^left-/), rights = get(/^right-/), wholes = get(/^whole-/); if (!mids.length || !lefts.length || !rights.length) return;
  const seed = chronoSeed(), wl = genWorld(seed), [wx, wy] = GEN.world(key), ox = wx * 800, oy = wy * 500, C = FG_CELL, s = GEN.undersideScale || 0.25, TOP = 0.16;
  const isle = (X, Y) => X >= 0 && Y >= 0 && X < wl.CW && Y < wl.CH && !GEN.hole(seed, Math.floor(X / 2), Math.floor(Y / 2));
  const edge = (X, Y) => isle(X, Y) && !genSkyEdgeLand(seed, X, Y + 1);
  const deep = Math.max(...[...mids, ...lefts, ...rights, ...wholes].map(i => i.naturalHeight)) * s * 1.6;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); let any = false;
  const put = (img, x, y, k) => { const w = img.naturalWidth * k, h = img.naturalHeight * k, X = x - ox, Y = y - oy - h * TOP; if (X > 800 || Y > 500 || X + w < 0 || Y + h < 0) return; g.drawImage(img, X * K, Y * K, w * K, h * K); any = true; };
  for (let Y = Math.floor((oy - deep) / C) - 1; Y <= Math.ceil((oy + 500) / C); Y++) {
    const seen = new Set();
    for (let X = Math.floor((ox - 60) / C); X <= Math.ceil((ox + 860) / C); X++) { if (!edge(X, Y)) continue;
      let a = X; while (edge(a - 1, Y)) a--; if (seen.has(a)) continue; seen.add(a); let b = X; while (edge(b + 1, Y)) b++;
      const xa = a * C, xb = (b + 1) * C, L = xb - xa, y = (Y + 1) * C, h = chronoHash(seed + ':under:' + a + ',' + Y), pick = (l, k) => l[(h >>> k) % l.length];
      const lf = pick(lefts, 3), rt = pick(rights, 6), lw = lf.naturalWidth * s, rw = rt.naturalWidth * s;
      if (L < (lw + rw) * 0.9 && wholes.length) { const wh = pick(wholes, 9), k = L / wh.naturalWidth; put(wh, xa, y, k); continue; }
      for (let x = xa + lw * 0.55, i = 0; x < xb - rw * 0.55; i++) { const m = mids[(h + i * 7) % mids.length], mw = m.naturalWidth * s; put(m, Math.min(x, xb - rw * 0.55 - mw * 0.5), y, s); x += mw * 0.9; }
      put(lf, xa, y, s); put(rt, xb - rw, y, s); } }
  if (!any) return; g.globalCompositeOperation = 'destination-in'; g.drawImage(seaMask, 0, 0); ctx.drawImage(c, 0, 0); }
// Distant islets and loose rocks (props/islet/) over the open sky, below the loose clouds: from the seed, one chance in four on each
// 320px of sky, only where the whole picture and the 60px above it (an island's underside) are open sky; islets 56-84px wide,
// rocks 22-34px (never drawn wider than their pictures).
function genSkyIslets(ctx, key, seaMask, K, W, H, imgs) {
  const all = (CITY_TD_ART.islet || []).map(n => [n, imgs[cityArtPath('islet', n)]]).filter(([, i]) => i && i.naturalWidth); if (!all.length) return;
  const isl = all.filter(([n]) => !/^rock/.test(n)).map(e => e[1]), rocks = all.filter(([n]) => /^rock/.test(n)).map(e => e[1]);
  const seed = chronoSeed(), [wx, wy] = GEN.world(key), ox = wx * 800, oy = wy * 500, STEP = 320, M = 120, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); let any = false;
  const sky = (x, y) => GEN.hole(seed, Math.floor(x / 50), Math.floor(y / 50));
  for (let gy = Math.floor((oy - M) / STEP); gy <= Math.floor((oy + 500 + M) / STEP); gy++) for (let gx = Math.floor((ox - M) / STEP); gx <= Math.floor((ox + 800 + M) / STEP); gx++) {
    const h = chronoHash(seed + ':islet:' + gx + ',' + gy), u = k => ((h >>> k) & 255) / 255; if (u(0) > 0.25) continue;
    const rock = rocks.length && (!isl.length || u(8) < 0.35), l = rock ? rocks : isl, img = l[(h >>> 12) % l.length];
    const w = Math.min(img.naturalWidth, rock ? 22 + 12 * u(16) : 56 + 28 * u(16)), hh = w * img.naturalHeight / img.naturalWidth;
    const x0 = gx * STEP + (STEP - w) * (0.1 + 0.8 * u(24)), y0 = gy * STEP + (STEP - hh) * (0.1 + 0.8 * u(4));
    let clear = true; for (let y = y0 - 60; y <= y0 + hh + 25 && clear; y += 25) for (let x = x0 - 25; x <= x0 + w + 25; x += 25) if (!sky(x, y)) { clear = false; break; }
    if (!clear) continue; const x = x0 - ox, y = y0 - oy; if (x > 800 || y > 500 || x + w < 0 || y + hh < 0) continue;
    g.drawImage(img, x * K, y * K, w * K, hh * K); any = true; }
  if (!any) return; g.globalCompositeOperation = 'destination-in'; g.drawImage(seaMask, 0, 0); ctx.drawImage(c, 0, 0); }
// Round 841 (owner: "run the road edge/curb along the inside of the bridge ... currently it stops at the bridge and theres a gap")
// and Round 842 (owner: "need an edge here, fix the generator so it can't happen in other areas"): in a floating world the island's
// rim is never drawn along a road (coastWallDraw skips road cells), so a street's kerb owns every side of it that faces the open
// sky: on a bridge (inside the rails), on the island, and where a bridge's rails stop short. Elsewhere a street's kerb stops at
// the sand (Round 462). Whether the street kerb is drawn on the seam between street cell X,Y and the cell NX,NY beside it.
function genKerbFacesSky(X, Y, NX, NY, sandCell) { return !!GEN.skyEdge || !sandCell(NX, NY); }
// Round 842 (owner: "lets add some objects like birds, hover cars, transport ships, floating cargo, birds, futuristic transport
// to the sky/cloud area"): traffic over the open sky, above the clouds and under the islands, roads and bridges. GEN.skyFlyers
// lists [slot, picture, width px]; one may stand in each STEP-px cell of the world (a seeded roll), facing either way, only
// where open sky clears its box by 25px. World positions, so both rooms at a seam draw the same.
function genSkyTraffic(ctx, key, seaMask, K, W, H, imgs) {
  const all = (GEN.skyFlyers || []).map(([slot, n, w]) => [imgs[cityArtPath(slot, n)], w]).filter(([i]) => i && i.naturalWidth); if (!all.length) return;
  const seed = chronoSeed(), [wx, wy] = GEN.world(key), ox = wx * 800, oy = wy * 500, STEP = GEN.skyFlyStep || 180, M = 160, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); let any = false;
  const sky = (x, y) => GEN.skyEdge ? !genSkyEdgeLand(seed, Math.floor(x / 25), Math.floor(y / 25)) : GEN.hole(seed, Math.floor(x / 50), Math.floor(y / 50)); // (Round 843: never under a road over the water or sky)
  for (let gy = Math.floor((oy - M) / STEP); gy <= Math.floor((oy + 500 + M) / STEP); gy++) for (let gx = Math.floor((ox - M) / STEP); gx <= Math.floor((ox + 800 + M) / STEP); gx++) {
    const h = chronoHash(seed + ':flyer:' + gx + ',' + gy), u = k => ((h >>> k) & 255) / 255; if (u(0) > (GEN.skyFlyChance || 0.6)) continue;
    const [img, base] = all[(((gx + 2 * gy + (chronoHash(seed + ':flyers') % all.length)) % all.length) + all.length) % all.length] /* side by side and above and below never the same picture (and with 4+ pictures, not on the diagonals either) */, w = Math.min(img.naturalWidth, base * (0.9 + 0.2 * u(16))), hh = w * img.naturalHeight / img.naturalWidth;
    const x0 = gx * STEP + (STEP - w) * (0.1 + 0.8 * u(24)), y0 = gy * STEP + (STEP - hh) * (0.1 + 0.8 * u(4));
    const G = GEN.skyFlyGap != null ? GEN.skyFlyGap : 25; // (Round 843: Elaris's small lakes keep 8px clear of their rim)
    let clear = true; for (let y = y0 - G; y <= y0 + hh + G + 12 && clear; y += 12) for (let x = x0 - G; x <= x0 + w + G + 12; x += 12) if (!sky(Math.min(x, x0 + w + G), Math.min(y, y0 + hh + G))) { clear = false; break; }
    if (!clear) continue; const x = x0 - ox, y = y0 - oy; if (x > 800 || y > 500 || x + w < 0 || y + hh < 0) continue;
    g.save(); if (u(20) < 0.5) { g.translate((x + w / 2) * K * 2, 0); g.scale(-1, 1); } g.drawImage(img, x * K, y * K, w * K, hh * K); g.restore(); any = true; }
  if (!any) return; g.globalCompositeOperation = 'destination-in'; g.drawImage(seaMask, 0, 0); ctx.drawImage(c, 0, 0); }
// Round 809 (owner: "Roads continue over water and then bridge pieces are added around the road to make it resemble a bridge"):
// a bridge is its road run on over the river, with a rail laid along each side of it from bank to bank (the span's box, one
// land cell past the water at each end, where the street's kerb stops). Each rail is its middle tiled along the road (cut
// short at the end) with an end post over each end, every piece scaled by GEN.bridgeRails; the rails' inner edges lie on the
// road's edges (the north rail's bottom, the south rail's strip top below its posts' caps, the side rails' inner sides).
// World positions, so both rooms at a seam draw the same rails.
const CITY_RAIL_CAP = 15, CITY_RAIL_GAP = 2; // (Round 810, owner: "add edge to every road going over water, then add the bridge sections next to the edges, not over them": the rails stand this far out from the road's edge, past the outer half of its kerb) // (the south rail's posts' caps stand this far above its strip, in the piece's own px)
// Round 841: a world's rails can differ from Solaris's (GEN.railDims: each rail's cross size and where its bar lies across it, in
// the piece's own px: n the bar's bottom row, s its top row, w its east edge, e its west edge; with w and e, the west and east
// rails are their own pieces, w-* and e-*, their lamps and bays on the outer side)
function cityRailDims() { return GEN.railDims || { n: [134, 134], s: [155, CITY_RAIL_CAP], w: [58, 58], e: [58, 0] }; }
function cityBridgeRailBox(b) { const s = GEN.bridgeRails, C = FG_CELL, D = cityRailDims(); // the box the rails cover, world px
  const G = CITY_RAIL_GAP; return b.horiz ? [b.x0 * C, b.y0 * C - D.n[1] * s - G, b.x1 * C, b.y1 * C + (D.s[0] - D.s[1]) * s + G] : [b.x0 * C - D.w[1] * s - G, b.y0 * C, b.x1 * C + (D.e[0] - D.e[1]) * s + G, b.y1 * C]; }
function cityBridgeRails(ctx, b, ox, oy, K, P) { const s = GEN.bridgeRails, C = FG_CELL, px = v => Math.round(v * K);
  const run = (img, x, y, w, h, horiz, len) => { // tile img from (x, y) along the road for len px, each copy w x h, on whole pixels
    ctx.save(); ctx.beginPath(); if (horiz) ctx.rect(px(x), px(y) - 1, px(x + len) - px(x), px(y + h) - px(y) + 2); else ctx.rect(px(x) - 1, px(y), px(x + w) - px(x) + 2, px(y + len) - px(y)); ctx.clip();
    for (let t = 0; t < len; t += horiz ? w : h) { const X = horiz ? x + t : x, Y = horiz ? y : y + t; ctx.drawImage(img, px(X), px(Y), px(X + w) - px(X) + (horiz ? 1 : 0), px(Y + h) - px(Y) + (horiz ? 0 : 1)); }
    ctx.restore(); };
  const put = (img, x, y) => ctx.drawImage(img, px(x), px(y), px(x + img.naturalWidth * s) - px(x), px(y + img.naturalHeight * s) - px(y));
  const D = cityRailDims();
  if (b.horiz) { const a = b.x0 * C - ox, len = (b.x1 - b.x0) * C, yN = b.y0 * C - oy, yS = b.y1 * C - oy;
    for (const [n, y] of [['n', yN - CITY_RAIL_GAP - D.n[1] * s], ['s', yS + CITY_RAIL_GAP - D.s[1] * s]]) { const M = P[n + '-mid'];
      run(M, a, y, M.naturalWidth * s, M.naturalHeight * s, true, len); put(P[n + '-a'], a, y); put(P[n + '-b'], a + len - P[n + '-b'].naturalWidth * s, y); } }
  else { const a = b.y0 * C - oy, len = (b.y1 - b.y0) * C;
    for (const [n, x] of [['w', b.x0 * C - ox - CITY_RAIL_GAP - D.w[1] * s], ['e', b.x1 * C - ox + CITY_RAIL_GAP - D.e[1] * s]]) { const own = P[n + '-mid'], M = own || P['v-mid'], w = M.naturalWidth * s, cx = x + w / 2;
      const A = own ? P[n + '-a'] : P['v-a'], B = own ? P[n + '-b'] : P['v-b']; run(M, x, a, w, M.naturalHeight * s, false, len);
      put(A, cx - A.naturalWidth * s / 2, a); put(B, cx - B.naturalWidth * s / 2, a + len - B.naturalHeight * s); } } }
// Round 584: how long a bridge is drawn over `water` px of open water or sky, its two ends `ends` px long and half a middle
// section `half` px: never more than CITY_BRIDGE_REACH (or the theme's GEN.bridgeReach) past the water on each side. Returns the
// length and the factor (1, or less when even the two ends don't fit) the whole bridge is scaled by.
const CITY_BRIDGE_REACH = 100;
function genBridgeFit(water, ends, half, b) { const RR = GEN.bridgeReach != null ? GEN.bridgeReach : CITY_BRIDGE_REACH, C = FG_CELL;
  // Round 587: each side's reach is also held to its own road's straight run (b.runA / b.runB, cells), so it stops before any other edge
  const rA = b && b.runA != null ? Math.min(RR, b.runA * C) : RR, rB = b && b.runB != null ? Math.min(RR, b.runB * C) : RR, max = Math.max(0, water) + rA + rB;
  // Round 587 (owner: "bridge needs to go over that edge"): it always lands at least GEN.bridgeLand px (default 20: the island rim's
  // 16 and a little) onto each bank, where its road goes on that far, so it covers the edge it crosses instead of stopping at it
  // Round 660 (owner: "fix the edge not touching the bridge there ... find a fix that permanently fixes this procedurally"): the
  // street's kerb leaves off one whole cell past the water at each end (the span's box, cityBridgeSpans), as that seam is the
  // bridge's; so the bridge lands at least that cell (FG_CELL) onto each bank, or a few px of road edge showed with neither
  const LAND = Math.max(C, GEN.bridgeLand != null ? GEN.bridgeLand : 20), mA = Math.min(rA, Math.max(LAND, (b && b.landA) || 0)), mB = Math.min(rB, Math.max(LAND, (b && b.landB) || 0)); // (Round 807: or further, where its landing plate fits on dry ground)
  const len = Math.max(Math.max(0, water) + mA + mB, ends + half <= max ? ends + half : ends <= max ? Math.max(ends, Math.min(max, ends + half)) : max);
  // where it lies: over the water, then on past each bank as evenly as the two reaches allow, never less than its landing
  const extra = Math.max(0, len - Math.max(0, water)); let eA = Math.max(mA, Math.min(rA, extra / 2)), eB = Math.max(mB, Math.min(rB, extra - eA)); eA = Math.max(mA, Math.min(rA, extra - eB));
  return { len, f: ends <= max ? 1 : Math.max(0.35, max / ends), eA, eB }; } // (never below 0.35: a crossing with no room at all once scaled the bridge to nothing, and its middle sections, 0px long, were laid for ever)
// Round 608 (owner: "bridge in this image is over a tile and that tile is showing"): a bridge scaled down to fit a short crossing
// (fit.f < 1) came out narrower than its road, and the road's tiles showed beside it over the sky. Where the theme says how much of
// an end piece can go (GEN.bridgeTrim, source px: `out`, the landing plate outside the pylons; `inner`, plain deck inside them),
// the ends are cut shorter instead (never distorted) and the bridge keeps its full width; only past that is it still scaled.
function genBridgeEnds(fit, endsFull, k, availSrc) { const T = GEN.bridgeTrim; if (fit.f >= 1 || !T) return { f: fit.f, trim: 0 };
  const need = endsFull - fit.len, avail = (availSrc != null ? availSrc : 2 * (T.out + T.inner)) * k; return need <= avail ? { f: 1, trim: need } : { f: fit.f, trim: 0 }; }
// Round 587: a bridge is as wide as its road and the road's kerbs (GEN.bridgeKerbPad px each side, default 5), so its sides lie on
// the kerbs instead of across them (it was 1.3 x the road, Round 526, which on land covered the kerbs and what lay beside them)
function genBridgePlate(horiz) { // (a landing plate's width over the band matched to the road)
  if (horiz) { const DK = GEN.bridgeDeck || CITY_BRIDGE_DECK_BASE; return (2 * DK[0] + DK[1] - DK[0]) / (DK[1] - DK[0]); }
  const V = GEN.bridgeV || CITY_BRIDGE_V; return (2 * V.north.deckL + V.north.w) / V.north.w; }
function genBridgeWide(road, b) { const wide = road + 2 * (GEN.bridgeKerbPad != null ? GEN.bridgeKerbPad : 5);
  // Round 807 (owner): with GEN.bridgeFitBank, a bridge whose landing plates (wider than its deck) would hang past the dry land
  // beside its road (b.clear cells each side) is drawn smaller, by one factor, never below its road's width (the road is drawn over
  // the bridge, GEN.bridgeRoadOver, so a narrower one's parapets would be hidden); cityBridgeSpans first looks for a landing that fits
  if (!GEN.bridgeFitBank || !b || b.clear == null) return wide;
  const plate = genBridgePlate(b.horiz);
  return Math.max(road + 2 * (GEN.bridgeKerbClear || 0), Math.min(wide, (road + 2 * Math.max(0, b.clear - 1) * FG_CELL) / plate)); } // (a cell less: the water is drawn a little past its 50px river cells)
// Round 608: when GEN_BRIDGE_LOG is an array, each bridge drawn adds its deck's box in world px (tests/sky-bridges.cjs reads it)
var GEN_BRIDGE_LOG = null;
function cityBridgeGrandV(ctx, b, ox, oy, K, [N, M, S]) { const C = FG_CELL, V = GEN.bridgeV || CITY_BRIDGE_V; /* Round 548: a theme's own pieces */
  const road = (b.x1 - b.x0) * C; let wide = genBridgeWide(road, b), k = wide / V.north.w, kS = wide / V.south.w;
  let a0 = b.y0 * C, a1 = b.y1 * C;
  const endsV = (V.north.cut - V.north.start) * k + (V.south.end - V.south.top) * kS, TV = (GEN.bridgeTrim && GEN.bridgeTrim.v) || { north: 0, south: 0 };
  const reach = genBridgeFit(a1 - a0 - 2 * C, endsV, (V.mid.bottom - V.mid.top) * k * 0.5, b), endsFitV = genBridgeEnds(reach, endsV, k, TV.north + TV.south); reach.f = endsFitV.f; k *= reach.f; kS *= reach.f; wide *= reach.f; // (Round 584: at most CITY_BRIDGE_REACH past the water)
  // (Round 608: a short crossing cuts the plain deck below the north end's pylons, then above the south end's, instead of shrinking the bridge)
  const tN = Math.min(TV.north, endsFitV.trim / k), tS = Math.min(TV.south, Math.max(0, endsFitV.trim / k - tN));
  const deckX = b.x0 * C - (wide - road) / 2 - ox;
  { const w0 = a0 + C, w1 = a1 - C; a0 = w0 - reach.eA; a1 = w1 + reach.eB; if (a1 - a0 < reach.len) { const c = (a0 + a1) / 2; a0 = c - reach.len / 2; a1 = c + reach.len / 2; } }
  if (GEN_BRIDGE_LOG) GEN_BRIDGE_LOG.push({ horiz: false, x0: deckX + ox, x1: deckX + ox + wide, y0: a0, y1: a1 });
  const nCut = a0 + (V.north.cut - V.north.start - tN) * k, sTop = a1 - V.south.end * kS, sCut = sTop + (V.south.top + tS) * kS, step = (V.mid.bottom - V.mid.top) * k;
  const RY = v => Math.round((v - oy) * K), D = (img, x, y, kk) => ctx.drawImage(img, x * K, RY(y), img.width * kk * K, RY(y + img.height * kk) - RY(y)); // (Round 587: top and bottom on whole pixels, so pieces meet without a line)
  ctx.save(); ctx.beginPath(); ctx.rect(-1e4, -1e4, 2e4, RY(nCut) + 1e4); ctx.clip(); D(N, deckX - V.north.deckL * k, a0 - V.north.start * k, k); ctx.restore(); // (cut where its trimmed deck ends)
  ctx.save(); ctx.beginPath(); ctx.rect(-1e4, -1e4, 2e4, RY(sCut) + 1e4); ctx.clip(); // (the last middle copy is cut short where the south end begins)
  if (step > 1) for (let u = nCut; u < sCut; u += step) D(M, deckX - V.mid.deckL * k, u - V.mid.top * k, k);
  ctx.restore();
  // Round 585 (owner: "these are upside down"): the south end's pylons, drawn hanging below its deck, came out upside down; until
  // the regenerated bridge (prompt 12) comes, the south piece is drawn only down to the end of its deck (V.south.clip)
  ctx.save(); ctx.beginPath(); ctx.rect(-1e4, RY(sCut), 2e4, 2e4); ctx.clip(); // (Round 608: from where its trimmed deck begins)
  if (V.south.clip) { ctx.beginPath(); ctx.rect(-1e4, -1e4, 2e4, (a1 - oy) * K + 1e4); ctx.clip(); }
  D(S, deckX - V.south.deckL * kS, sTop, kS); ctx.restore(); }
// Round 660 (owner: "fix the edge not touching the bridge there ... find a fix that permanently fixes this procedurally"): how far
// in from a bridge end piece's outer end its picture starts on the rows where the street's kerbs meet it (source px, the largest
// over those rows), read from the picture's own alpha; the bridge is laid that much further out, so the kerb runs into it
const genBridgeInsetMemo = new Map();
function genBridgeInset(img, rows, fromRight) { const ck = (img.src || '') + '|' + rows.map(r => r.map(Math.round).join('-')).join(',') + '|' + !!fromRight; if (genBridgeInsetMemo.has(ck)) return genBridgeInsetMemo.get(ck);
  let out = 0; try { const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, w, h).data;
    for (const [r0, r1] of rows) for (let y = Math.max(0, Math.round(r0)); y <= Math.min(h - 1, Math.round(r1)); y++) { let x = 0; while (x < w && d[(y * w + (fromRight ? w - 1 - x : x)) * 4 + 3] < 128) x++; if (x < w) out = Math.max(out, x); } } catch (e) { out = 0; }
  out = Math.min(out, (img.naturalWidth || img.width) * 0.25); genBridgeInsetMemo.set(ck, out); return out; }
function cityBridgeGrand(ctx, b, ox, oy, K, [W, M, E]) { const C = FG_CELL, horiz = b.horiz, CITY_BRIDGE_DECK = GEN.bridgeDeck || CITY_BRIDGE_DECK_BASE; /* Round 548: a theme's own pieces */
  const road = horiz ? (b.y1 - b.y0) * C : (b.x1 - b.x0) * C; let wide = genBridgeWide(road, b), k = wide / (CITY_BRIDGE_DECK[1] - CITY_BRIDGE_DECK[0]);
  let a0 = (horiz ? b.x0 : b.y0) * C, a1 = (horiz ? b.x1 : b.y1) * C;
  // Round 584 (owner: "the bridge also extends too far onto the road, we need a rule where it maybe extends only 100px over the
  // edge"): a bridge reaches at most CITY_BRIDGE_REACH px past the open water or sky on each side (the span is the water plus a
  // cell each side). A short crossing gives up the extra half middle section first; if even its two ends are too long, the whole
  // bridge is drawn smaller, by one factor (never stretched)
  const reach = genBridgeFit(a1 - a0 - 2 * C, (W.width + E.width) * k, M.width * k * 0.5, b), endsFit = genBridgeEnds(reach, (W.width + E.width) * k, k); reach.f = endsFit.f; k *= reach.f; wide *= reach.f;
  // (Round 608: the trim, in source px, is taken from each end alike: the landing plate first, then the plain deck inside the pylons)
  const TR = GEN.bridgeTrim || { out: 0, inner: 0 }, cutEach = endsFit.trim / 2 / k, cutOut = Math.min(TR.out, cutEach), cutIn = Math.min(TR.inner, cutEach - cutOut);
  const grow = (wide - road) / 2, ew = (W.width - cutOut - cutIn) * k, eeW = (E.width - cutOut - cutIn) * k, mw = M.width * k, ph = W.height * k; { const w0 = a0 + C, w1 = a1 - C; a0 = w0 - reach.eA; a1 = w1 + reach.eB; if (a1 - a0 < reach.len) { const c = (a0 + a1) / 2; a0 = c - reach.len / 2; a1 = c + reach.len / 2; }
    // (Round 660: the kerb stops a cell past the water, at the span's box; the picture, from where it shows on the kerb rows, reaches it)
    const kr = 8 / k, e0 = CITY_BRIDGE_DECK[0] + grow / k, e1 = CITY_BRIDGE_DECK[1] - grow / k, rows = [[e0 - kr, e0 + kr], [e1 - kr, e1 + kr]];
    const inA = Math.max(0, genBridgeInset(W, rows, false) - cutOut) * k, inB = Math.max(0, genBridgeInset(E, rows, true) - cutOut) * k;
    a0 = Math.min(a0, w0 - C - inA); a1 = Math.max(a1, w1 + C + inB); }
  const L = a1 - a0, top = -CITY_BRIDGE_DECK[0] * k; if (GEN_BRIDGE_LOG) GEN_BRIDGE_LOG.push(horiz ? { horiz, x0: a0, x1: a1, y0: b.y0 * C - grow, y1: b.y1 * C + grow } : { horiz, x0: b.x0 * C - grow, x1: b.x1 * C + grow, y0: a0, y1: a1 }); ctx.save();
  if (horiz) ctx.translate((a0 - ox) * K, (b.y0 * C - grow - oy) * K); else { ctx.translate((b.x1 * C + grow - ox) * K, (a0 - oy) * K); ctx.rotate(Math.PI / 2); }
  // (turned, the deck's top edge lies on the east side: local v runs from x1 back to x0)
  // Round 587: each piece's ends land on whole pixels (Math.round), so two pieces share one exact boundary; at a fractional one the
  // edge pixel was only partly covered and the walkway showed through as a pale line at every join
  const R = v => Math.round(v * K), put = (img, sx, sw, u0, u1) => ctx.drawImage(img, sx, 0, sw, img.height, R(u0), top * K, R(u1) - R(u0), ph * K);
  if (mw > 1) for (let u = ew; u < L - eeW; u += mw) { const w = Math.min(mw, L - eeW - u); put(M, 0, w / k, u, u + w); }
  put(W, cutOut, W.width - cutOut - cutIn, 0, ew); put(E, cutIn, E.width - cutOut - cutIn, L - eeW, L); ctx.restore(); }
// Round 517: one bridge: the parapet strip down both long sides of the deck (its outer face outward, world-anchored along its
// length so it meets itself across a room's edge) and a square pier block at each of the four corners
function cityBridgeDraw(ctx, b, ox, oy, K, art) { const C = FG_CELL, T = 16, x0 = b.x0 * C - ox, y0 = b.y0 * C - oy, x1 = b.x1 * C - ox, y1 = b.y1 * C - oy;
  const k = art.height / T, AW = art.width / k;
  const strip = (len, phase) => { let x = 0, sx = ((phase % AW) + AW) % AW; while (x < len - 0.01) { const piece = Math.min(AW - sx, len - x); ctx.drawImage(art, sx * k, 0, Math.max(0.5, piece * k), art.height, x * K, 0, piece * K + 0.6, T * K); x += piece; sx = 0; } };
  const side = (ax, ay, dir, outward, len, phase) => { ctx.save(); ctx.translate(ax * K, ay * K); ctx.rotate(dir); if (outward) { ctx.scale(1, -1); ctx.translate(0, -T * K); } strip(len, phase); ctx.restore(); };
  if (b.horiz) { side(x0, y0, 0, true, x1 - x0, b.x0 * C); side(x0, y1 - T, 0, false, x1 - x0, b.x0 * C); }
  else { side(x0 + T, y0, Math.PI / 2, false, y1 - y0, b.y0 * C); side(x1, y0, Math.PI / 2, true, y1 - y0, b.y0 * C); }
  // piers: a block a little wider than the parapet at each corner, cut from the strip's own cap so it matches
  const P = T + 6; for (const [px, py] of [[x0, y0], [x1 - P, y0], [x0, y1 - P], [x1 - P, y1 - P]]) {
    ctx.save(); ctx.beginPath(); ctx.rect(px * K, py * K, P * K, P * K); ctx.clip(); ctx.drawImage(art, 0, 0, art.height * 0.9, art.height * 0.9, px * K, py * K, P * K, P * K);
    ctx.lineWidth = Math.max(1, K); ctx.strokeStyle = 'rgba(60,40,20,.85)'; ctx.strokeRect((px + 0.5) * K, (py + 0.5) * K, (P - 1) * K, (P - 1) * K); ctx.restore(); } }
function cityEdgeAlong(ctx, mask, ox, oy, K, art, T, wx, wy) {
  const g = mask.getContext && mask.getContext('2d'); if (!g || !g.getImageData || !art || !art.naturalWidth) return;
  const mw = mask.width, mh = mask.height, D = g.getImageData(0, 0, mw, mh).data, st = 4, nx = Math.floor(mw / (st * K)), ny = Math.floor(mh / (st * K));
  const A = (i, j) => D[(Math.min(mh - 1, Math.round(j * st * K)) * mw + Math.min(mw - 1, Math.round(i * st * K))) * 4 + 3];
  const val = []; for (let j = 0; j <= ny; j++) { const row = []; for (let i = 0; i <= nx; i++) row.push(A(i, j)); val.push(row); }
  const k = art.height / T, cross = (va, vb) => va === vb ? 0.5 : Math.max(0, Math.min(1, (127.5 - va) / (vb - va)));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = val[j][i], b = val[j][i + 1], c = val[j + 1][i + 1], d = val[j + 1][i], A2 = a > 127, B2 = b > 127, C2 = c > 127, D2 = d > 127; if (A2 === B2 && B2 === C2 && C2 === D2) continue;
    const pts = []; if (A2 !== B2) pts.push([i + cross(a, b), j]); if (B2 !== C2) pts.push([i + 1, j + cross(b, c)]); if (C2 !== D2) pts.push([i + 1 - cross(c, d), j + 1]); if (D2 !== A2) pts.push([i, j + 1 - cross(d, a)]);
    for (let q = 0; q + 1 < pts.length; q += 2) { const p0 = pts[q], p1 = pts[q + 1], x0 = ox + p0[0] * st, y0 = oy + p0[1] * st, x1 = ox + p1[0] * st, y1 = oy + p1[1] * st, L = Math.hypot(x1 - x0, y1 - y0); if (L < 0.01) continue;
      let ang = Math.atan2(y1 - y0, x1 - x0); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      // the strip goes inward: turn it round if the inside is on the other side
      const tx = Math.round((cx - ox - Math.sin(ang) * 3) * K), ty = Math.round((cy - oy + Math.cos(ang) * 3) * K);
      if (!(tx >= 0 && ty >= 0 && tx < mw && ty < mh && D[(ty * mw + tx) * 4 + 3] > 127)) ang += Math.PI;
      const ca = Math.abs(Math.cos(ang)), sa = Math.abs(Math.sin(ang)), sAlong = (ca >= sa ? wx * 800 + cx : wy * 500 + cy);
      const sx = (((sAlong - L / 2) * k) % art.width + art.width) % art.width, sw = Math.min(art.width - sx, (L + 1.2) * k);
      ctx.save(); ctx.translate(cx * K, cy * K); ctx.rotate(ang); ctx.drawImage(art, sx, 0, sw, art.height, (-L / 2 - 0.6) * K, 0, sw / k * K, T * K); ctx.restore(); } }
}
// Round 415: where a park's trees stand and where cars park, shared by the painter and the walk mask.
// Round 489 (owner: "cut off textures"): a tree is drawn 2.6 x its radius across, inside its park's outline, and was placed
// only 14px from the park's edge: a canopy near the edge was sliced flat by the outline (palms in Solaris's oases, trees in the
// city's parks). Now the whole canopy (1.3 x the radius) stands inside the park and clear of its rim (16px); a tree that
// doesn't fit is made smaller, or left out under 8px. The same draws are taken, so the park's other choices stay.
const CITY_TREE_INSET = 16;
const GEN_MASS_OVER = 125; // Round 491: how far a tower may rise over the building behind it (massing prototype)
// Round 670 (owner: "go with your gut on those sizes"): trees stand taller than the hero: a radius of 20-40px (drawn 52-104px,
// 0.9-1.7 hero heights; it was 12-24, so the largest tree was the hero's height), fewer of them a park, none crowding another
const CITY_TREE_R = [20, 40];
function cityParkTrees(rr, bx, bw, bh) { const out = [], n = Math.min(3 + Math.floor(rr() * 4), Math.max(1, Math.round(bw * bh / 9000))); /* Round 445: fewer in a pocket park */
  for (let i = 0; i < n; i++) { const a = rr(), b = rr(); let r = CITY_TREE_R[0] + rr() * (CITY_TREE_R[1] - CITY_TREE_R[0]); r = Math.min(r, (bw / 2 - CITY_TREE_INSET) / 1.3, (bh / 2 - CITY_TREE_INSET) / 1.3); if (r < CITY_TREE_R[0]) continue;
    const m = 1.3 * r + CITY_TREE_INSET, t = [bx[0] + m + a * (bw - 2 * m), bx[1] + m + b * (bh - 2 * m), r]; if (!out.some(o => Math.hypot(o[0] - t[0], o[1] - t[1]) < (o[2] + r) * 0.75)) out.push(t); } const pool = cityOasisPool(bx, bw, bh); if (!pool) return out;
  // Round 490 (owner: "palms should never start in the pool"): a tree's trunk meets the ground at the bottom of its picture
  // (1.3 x its radius below its middle, 0.4 x its radius wide): that base stands 4px or more clear of the water. The canopy
  // may hang over the pool.
  const kept = out.filter(t => !cityTreeFootInPool(t, pool));
  // Round 489: palms round the pool: in each corner of the ring between the pool and the rim, and halfway along a long side
  const r = Math.min(CITY_TREE_R[0] + 6, (pool[0] - bx[0] - CITY_TREE_INSET) / 1.9, (pool[1] - bx[1] - CITY_TREE_INSET) / 1.9); if (r < CITY_TREE_R[0]) return kept; const m = 1.3 * r + CITY_TREE_INSET;
  const spots = [[bx[0] + m, bx[1] + m], [bx[2] - m, bx[1] + m], [bx[0] + m, bx[3] - m], [bx[2] - m, bx[3] - m]];
  if (bw > 220) spots.push([(bx[0] + bx[2]) / 2, bx[1] + m], [(bx[0] + bx[2]) / 2, bx[3] - m]); if (bh > 200) spots.push([bx[0] + m, (bx[1] + bx[3]) / 2], [bx[2] - m, (bx[1] + bx[3]) / 2]);
  for (const [x, y] of spots) { const rr2 = Math.max(CITY_TREE_R[0], r * (0.85 + rr() * 0.15)); if (!kept.some(t => Math.hypot(t[0] - x, t[1] - y) < (t[2] + rr2) * 1.1) && !cityTreeFootInPool([x, y, rr2], pool)) kept.push([x, y, rr2]); }
  return kept; }
// Round 483: an oasis (a park in Solaris, GEN.oasis) has a pool of water in its middle, with a stone lip; palms stand round it.
function cityTreeFootInPool([x, y, r], pool) { const P = 4; return x + 0.2 * r > pool[0] - P && x - 0.2 * r < pool[2] + P && y + 1.3 * r > pool[1] - P && y + 1.1 * r < pool[3] + P; }
function cityOasisPool(bx, bw, bh) { if (!GEN.oasis || bw < 120 || bh < 130) return null; const mx = Math.max(40, bw * 0.28), myT = Math.max(54, bh * 0.32), myB = Math.max(30, bh * 0.2); /* Round 489: a ring round the pool wide enough for its palms; Round 490: deeper on the north side, where a palm's trunk stands below its canopy */ return [bx[0] + mx, bx[1] + myT, bx[2] - mx, bx[3] - myB]; }
function cityParkedCars(seed, plan) { const out = [];
  for (const rd of plan.shapes) { if (rd.t !== 'road' || rd.pave || rd.w < 90) continue; const rr = chronoRng(seed + ':cars:' + plan.key + ':' + rd.pts.join());
    for (let i = 1; i < rd.pts.length; i++) { const a = rd.pts[i - 1], b = rd.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), hz = Math.abs(b[1] - a[1]) < 1;
      if (!hz) continue; // Round 445: the vehicles are painted side-on, so they park along east-west streets only (one across a north-south lane looked crashed); the rest stand in parking lots (cityYardPieces)
      for (let d = 70; d < L - 70; d += 80 + rr() * 120) { if (rr() < 0.45) continue; const t = d / L, cx = a[0] + (b[0] - a[0]) * t, cy = a[1] + (b[1] - a[1]) * t, side = rr() < 0.5 ? -1 : 1;
        const off = hz ? (side < 0 ? rd.w / 2 - 38 : rd.w / 2 - 22) : rd.w / 2 - 40; // Round 425: the larger cars still inside the street // the whole car inside the street (Round 410)
        const px = hz ? cx : cx + side * off, py = hz ? cy + side * off : cy; let skip = Math.hypot(px - plan.hub[0], py - plan.hub[1] - 22) < 110 || px < 70 || px > 730 || py < 70 || py > 430 || (plan.plazas || []).some(([qx, qy]) => Math.hypot(px - qx, py - qy) < 90);
        // Round 415: a car blocks the way, so none at a room's crossing (where the game sets you down), at its doors, or by an object
        const nearBridge = genBridgeBoxes(seed, plan.key).some(q => cityBoxesTouch(cityCarBox({ px, py }), q, CITY_BRIDGE_CLEAR)); // (Round 608: never under or against a bridge; Round 663: by the car's picture, CITY_CAR_BOX, not ±31 x ±20)
        const rec = { px, py, hz, col: ['#c9a227', '#8a1c2b', '#2d4f7c', '#d8d8d8', '#1d1d1d', '#3f6b4a'][Math.floor(rr() * 6)], artR: rr(), flip: rr() < 0.5 }; if (!skip && !nearBridge) out.push(rec); } } }
  // Round 824 (owner: "don't have objects such as cars repeat in rooms"): each car in a room is a different picture (the painter
  // reads cars[floor(artR * cars.length)]); a room holds at most as many cars as there are pictures, the rest of the street left open
  const nPics = (CITY_TD_ART.car || []).length; if (nPics) { const rq = chronoRng(seed + ':carpics:' + plan.key), order = seededShuffle([...Array(nPics).keys()], rq);
    return out.slice(0, nPics).map((c, i) => Object.assign(c, { artR: (order[i] + 0.5) / nPics })); }
  return out; }
// Round 424 (owner: "more grass variety to make those grass areas more like park areas with rubble"; "street lights and
// stop lights and traffic signs"; "destroyed buildings"). Where each of these stands is worked out here, from the seed
// alone, so the painter and the walk mask agree. A slot with no art in CITY_TD_ART places nothing (nothing drawn, nothing
// blocking: never an invisible wall). Every piece keeps clear of the others, of cars, crossings' centres, doors, squares
// where objects stand, lots and the sea (owner: "objects never overlap").
// Round 467 (owner: "shadows should only drop on walkable tiles, not on anything else"; "dont drop it on edges either"):
// every edge drawn in a room (kerbs, park and yard rims, the beach's lip) is drawn into this mask too, and building shadows
// are cut out of it, out of every lot but the building's own, and out of every building.
let cityEdgeMask = null, cityKerbLayer = null; // (Round 512: the street kerbs alone, stamped again over yard ground)
const CITY_HAS = slot => typeof CITY_TD_ART !== 'undefined' && (CITY_TD_ART[slot] || []).length > 0;
// a ruin: about 1 lot in 8, a fixed hash of the lot, once both ruin slots have art
// Round 436 (owner's Sheet E): about half the building lots on the docks are cargo yards: open ground edged by a kerb,
// with containers, pallets, drums, crates, a forklift or rope standing on it. Each piece blocks the way (its box, the
// lower part of its picture); the ground between them is open. Needs art in props/cargo/ and a lot at least 4 cells each way.
const CITY_CARGO_SIZE = genThemed('cargoSize', { 'container-red': [150, 1.09], 'container-blue': [150, 1.09], 'container-stack': [150, 0.85], drums: [66, 1.07], pods: [84, 1.07], 'hover-pallet': [76, 1.14], 'cable-drum': [62, 0.94], loader: [72, 1.09] }) /* Round 452: the futuristic cargo (the wooden crates, pallets, rope and forklift are gone) */;
// Round 447: where a landmark stands in its square (r: the lot in room px, less its 4px footing): centred, up to 170px
// across, at its picture's own proportions (CITY_LANDMARK_ASPECT: width over height).
const CITY_LANDMARK_ASPECT = genThemed('landmarkAspect', { fountain: 1.2367, billboard: 1.1082, 'holo-stage': 1.1301, pylon: 0.3298, 'holo-beam': 0.9378, mech: 1.0360, hovercar: 1.2611, sculpture: 1.5329, metro: 1.0119 }); // Round 543: the pictures' exact proportions
function cityLandmarkBox(l, r) { const asp = CITY_LANDMARK_ASPECT[l.landmark] || 1, bw = r[2] - r[0], bh = r[3] - r[1], nat = GEN.landmarkPx && GEN.landmarkPx[l.landmark], w = Math.min(GEN.landmarkW || 170, bw - 30, (bh - 40) * asp, nat ? nat / 2 : Infinity), h = w / asp;
  return { x: (r[0] + r[2]) / 2 - w / 2, y: (r[1] + r[3]) / 2 - h / 2, w, h }; }
// Round 445: a yard is its own kind of lot (genWorld: lots too small for a building at full scale, and half the building
// lots on the docks). What stands in it: cargo on the docks; rubble in a blast zone; parked vehicles elsewhere (they are
// painted side-on, so a parking lot is where they belong). Each piece is { slot, n | artR, x, y, w, h, flip, block }.
function cityIsYard(l) { return l.use === 'yard' && !l.bare; } // Round 824: a yard left with no piece (l.bare) is plain paving
function cityYardKind(l) { if (GEN.yardKind) return GEN.yardKind(l); /* Round 516 */ return l.mall ? (CITY_HAS('car') ? 'cars' : null) : l.dock && CITY_HAS('cargo') && (!l.small || l.seed % 2 === 0) ? 'cargo' : (l.zone || !CITY_HAS('car')) && CITY_HAS('rubble') ? 'rubble' : CITY_HAS('car') ? 'cars' : CITY_HAS('cargo') ? 'cargo' : null; }
// Round 824 (owner: "there are other objects in yards that shouldn't repeat either in a single room"): which pieces each cargo or market
// yard holds, chosen for the whole world at once, lot by lot: never a piece already standing in a yard that shares a room with
// this one (its own kind's pieces first, then the other kind's); a yard takes as many as its grid holds and fresh pieces allow.
function cityYardNames(seed, l, kind, n) { const wl = genWorld(seed), q = wl.lotsPx.includes(l) ? l : wl.lotsPx.find(o => o.seed === l.seed && o.r.join() === l.r.join()) || l;
  return (q.yardNames || []).slice(0, n); }
// handed out once per world (genWorld below), lot by lot in order; a cargo or market yard that gets none is left as plain paving (l.bare)
function cityYardNamesBuild(seed, wl) { const used = new Map(), rooms = r => { const out = []; for (let ry = Math.floor(r[1] / 500); ry <= Math.floor((r[3] - 1) / 500); ry++) for (let rx = Math.floor(r[0] / 800); rx <= Math.floor((r[2] - 1) / 800); rx++) out.push(rx + ',' + ry); return out; };
  if (!GEN.topdown && !GEN.yardSets && !(CITY_TD_ART.cargo || []).length) return;
  for (const q of wl.lotsPx) { if (GEN.yardsGrow && q.use === 'yard') { q.bare = true; q.yardNames = []; q.grown = true; continue; } // Round 845 (owner: "get rid of yards, lets only use swatches of overgrowth where they were"): a theme's yards are plain ground the overgrowth covers
    if (!cityIsYard(q)) continue; const kd = cityYardKind(q); if (kd !== 'cargo' && kd !== 'market') continue;
    const sets = GEN.yardSets || { cargo: CITY_TD_ART.cargo || [] }, own = sets[kd] || CITY_TD_ART.cargo || [], other = Object.values(sets).flat().filter(x => !own.includes(x));
    const rk = rooms(q.r), taken = new Set(rk.flatMap(k => [...(used.get(k) || [])])), rr = chronoRng(seed + ':yardnames:' + q.seed);
    const lay = cityYardGrid(q.r[2] - q.r[0] - 8, q.r[3] - q.r[1] - 8), free = [...seededShuffle(own.filter(x => !taken.has(x)), rr), ...seededShuffle(other.filter(x => !taken.has(x)), rr)];
    // only pieces that fit the yard's cells at 0.6 of their size or more
    const fits = x => { const [L, asp] = CITY_CARGO_SIZE[x] || [70, 1], w0 = asp >= 1 ? L : L * asp, h0 = asp >= 1 ? L / asp : L; return lay && Math.min(1, lay.cw / w0, lay.ch / h0) >= 0.6; };
    q.yardNames = free.filter(fits).slice(0, lay ? lay.n : 0); if (!q.yardNames.length && (own.length || other.length)) q.bare = true;
    for (const k of rk) { if (!used.has(k)) used.set(k, new Set()); for (const x of q.yardNames) used.get(k).add(x); } }
  delete wl.rimLead; } // the yards' rim groups are drawn again without the bare ones
if (typeof genWorld === 'function') { const genWorldBeforeYards = genWorld; genWorld = function (seed) { const wl = genWorldBeforeYards.apply(this, arguments);
  if (wl && !wl.yardNamesDone) { wl.yardNamesDone = true; const was = cityRimWorld; cityRimWorld = wl; try { cityYardNamesBuild(seed, wl); } finally { cityRimWorld = was; } } return wl; }; }
function cityYardGrid(bw, bh, cap) { const want = Math.min(cap || 1e9, Math.max(1, Math.round(bw * bh / 9000))), G = 10, iw = bw - 16, ih = bh - 16; let lay = null;
  for (let cols = 1; cols <= 5; cols++) for (let rows = 1; rows <= 5; rows++) { const cw = (iw - (cols - 1) * G) / cols, ch = (ih - (rows - 1) * G) / rows; if (cw < 48 || ch < 48) continue;
    const n = Math.min(want, cols * rows), sc = [n, -(cols * rows - n), Math.min(cw, ch)]; if (!lay || sc[0] > lay.sc[0] || (sc[0] === lay.sc[0] && (sc[1] > lay.sc[1] || (sc[1] === lay.sc[1] && sc[2] > lay.sc[2])))) lay = { cols, rows, cw, ch, n, sc }; }
  return lay; }
function cityYardPieces(seed, l, bx) { const kind = cityYardKind(l), rr = chronoRng(seed + ':yard:' + l.seed), out = [], bw = bx[2] - bx[0], bh = bx[3] - bx[1];
  if (kind === 'cargo' || kind === 'market') { const names = (GEN.yardSets && GEN.yardSets[kind]) || CITY_TD_ART.cargo, want = Math.max(1, Math.round(bw * bh / 9000));
    // Round 824 (owner: building-sized yards holding one object): the pieces stand on a grid that fits the yard, one to a cell, 10px
    // apart; dropped at random they overlapped the first piece nearly everywhere, so a yard meant for five held one. The grid is
    // the one that holds the most pieces (up to want) with cells at least 48px, then the fewest empty cells, then the biggest cells.
    const G = 10, lay0 = cityYardGrid(bw, bh), pick = cityYardNames(seed, l, kind, lay0 ? lay0.n : 0), /* Round 824 (owner): no yard piece twice in a room */ lay = pick.length ? cityYardGrid(bw, bh, pick.length) : null; // the grid for the pieces it got
    for (let c = 0; c < pick.length; c++) { const n = pick[c], [L, asp] = CITY_CARGO_SIZE[n] || [70, 1], w0 = asp >= 1 ? L : L * asp, h0 = asp >= 1 ? L / asp : L, k = Math.min(1, lay.cw / w0, lay.ch / h0), w = w0 * k, h = h0 * k, flip = rr() < 0.5;
      if (k < 0.6) continue; const cx = c % lay.cols, cy = Math.floor(c / lay.cols), x = bx[0] + 8 + cx * (lay.cw + G) + (lay.cw - w) / 2, y = bx[1] + 8 + cy * (lay.ch + G) + (lay.ch - h) / 2;
      out.push({ slot: 'cargo', n, x, y, w, h, flip, block: [x + w * 0.08, y + h * 0.3, x + w * 0.92, y + h * 0.95] }); }
    if (out.length) { // Round 803 (owner: "objects inside the small enclosed edged areas are not off center"): the pieces, as a group, stand in the middle of their yard
      const gx0 = Math.min(...out.map(o => o.x)), gx1 = Math.max(...out.map(o => o.x + o.w)), gy0 = Math.min(...out.map(o => o.y)), gy1 = Math.max(...out.map(o => o.y + o.h));
      const dx = (bx[0] + bx[2]) / 2 - (gx0 + gx1) / 2, dy = (bx[1] + bx[3]) / 2 - (gy0 + gy1) / 2;
      for (const o of out) { o.x += dx; o.y += dy; o.block = o.block.map((v, i) => v + (i % 2 ? dy : dx)); } } }
  else if (kind === 'cars' && l.mall) { // Round 450: the mall's parking: rows of bays in pairs with a 56px aisle between pairs, a cross aisle every six bays, about 6 bays in 10 taken
    const CWd = 61, CHt = 40; out.bays = [];
    for (let y = bx[1] + 10, ry = 0; y + CHt <= bx[3] - 10; y += CHt + (ry % 2 ? 56 : 6), ry++)
      for (let x = bx[0] + 12, cx = 0; x + CWd <= bx[2] - 12; x += CWd + (cx % 6 === 5 ? 56 : 8), cx++) { const take = rr() < 0.6, artR = rr(), flip = rr() < 0.5; out.bays.push([x, y, CWd, CHt]);
        if (take) out.push({ slot: 'car', artR, x, y, w: CWd, h: CHt, flip, block: [x + 3, y + 10, x + CWd - 3, y + CHt - 1] }); } }
  else if (kind === 'cars') { // a parking lot: bays in rows, about two in three taken
    const CWd = 61, CHt = 40, cols = Math.floor((bw - 16 + 12) / (CWd + 12)), rows = Math.floor((bh - 16 + 14) / (CHt + 14));
    const gx = cols > 1 ? (bw - 16 - cols * CWd) / (cols - 1) : 0, gy = rows > 1 ? (bh - 16 - rows * CHt) / (rows - 1) : 0;
    for (let ry = 0; ry < rows; ry++) for (let cx = 0; cx < cols; cx++) { const take = rr() < 0.66, artR = rr(), flip = rr() < 0.5; if (!take && !(out.length === 0 && ry === rows - 1 && cx === cols - 1)) continue;
      const x = bx[0] + 8 + (cols > 1 ? cx * (CWd + gx) : (bw - 16 - CWd) / 2), y = bx[1] + 8 + (rows > 1 ? ry * (CHt + gy) : (bh - 16 - CHt) / 2);
      out.push({ slot: 'car', artR, x, y, w: CWd, h: CHt, flip, block: [x + 3, y + 10, x + CWd - 3, y + CHt - 1] }); } }
  else if (kind === 'rubble') { const want = Math.max(1, Math.min(6, Math.round(bw * bh / 5000)));
    for (let t = 0; t < want * 8 && out.length < want; t++) { const L = 30 + rr() * 16, artR = rr(), flip = rr() < 0.5; if (bw < L + 16 || bh < L + 16) continue;
      const x = bx[0] + 8 + rr() * (bw - 16 - L), y = bx[1] + 8 + rr() * (bh - 16 - L);
      if (out.some(o => x < o.x + o.w + 8 && x + L > o.x - 8 && y < o.y + o.h + 8 && y + L > o.y - 8)) continue;
      out.push({ slot: 'rubble', artR, x, y, w: L, h: L, flip, block: [x + L * 0.15, y + L * 0.3, x + L * 0.85, y + L * 0.9] }); } }
  return out; }
// Round 445: which art slots a building takes its wall, roof and street floor from: its quarter's own (CITY_DISTRICT_ART)
// where that quarter has art, the city's general ones otherwise; a quarter with fewer than three pictures for a part uses
// the general ones on about half its buildings. From the lot and the registry alone, so genWorld and the painter agree.
function cityLotSlots(l) { const DA = CITY_DISTRICT_ART[l.district], ruin = cityIsRuin(l);
  const d = k => DA && DA[k] && CITY_HAS(DA[k]) && ((CITY_TD_ART[DA[k]] || []).length >= 3 || chronoHash('d' + k + ':' + l.seed) % 2 === 0) ? DA[k] : null;
  if (l.mall === 'building') return { wall: CITY_HAS('mall-wall') ? 'mall-wall' : d('wall') || 'wall', roof: CITY_HAS('mall-roof') ? 'mall-roof' : d('roof') || 'roof', shop: CITY_HAS('mall-shop') ? 'mall-shop' : d('shop') || 'shop', home: false }; // Round 453: the mall's own art
  return { wall: ruin ? 'ruin-wall' : l.wallSlot || d('wall') || 'wall', roof: l.roofSlot || d('roof') || 'roof', shop: d('shop') || 'shop', home: !ruin && l.district === 'homes' && !!(DA && DA.wall && CITY_HAS(DA.wall)) }; }
// Round 445: a building's storeys. Three at least (owner, Round 427), each CITY_STOREY px on screen where the lot has the
// depth (its roof keeps 40px), and never under 42px: lots too shallow for that are not buildings (genWorld).
const CITY_STOREY = 50;
// Round 459: wall pictures with doors in them; the painter lays them only as a building's ground floor
const CITY_DOOR_WALLS = genThemed('doorWalls', ['home-pods']);
// Round 446 (owner: "certain roof textures clash with certain roof objects"): what may stand on each roof. A roof that is
// already a thing in itself takes nothing (a glass roof, vegetable beds: a tank on a greenhouse made no sense); a roof with
// its own lights or drain takes only small kit. Roofs not listed take everything.
// Round 462 (owner: "object sprites can only be placed on roofs with simple tile textures, not more complex ones"): rooftop
// kit stands only on the plain roofs listed here; every other roof (glass, gardens, plates, seams, cables, solar, skylights,
// lit panels, a roof with its own drain or windows) takes nothing.
const CITY_ROOF_KIT_ALL = ['prop-ac', 'prop-vent', 'prop-tank', 'prop-stairs', 'prop-solar', 'prop-skylight', 'prop-heater'];
const CITY_ROOF_KIT = genThemed('roofKit', { 'roof-finegravel': CITY_ROOF_KIT_ALL, 'roof-bitumen': CITY_ROOF_KIT_ALL, 'roof-tarchip': CITY_ROOF_KIT_ALL, 'roof-rubber': CITY_ROOF_KIT_ALL });
function cityLotFloors(l, floors0) { const bh = l.r[3] - l.r[1] - 8, share = l.district === 'tech' ? 0.82 : 0.66 /* Round 448: downtown is towers: more wall, less roof */, fmax = Math.max(3, Math.floor(bh * share / CITY_STOREY)), floors = GEN.floorRange ? Math.max(1, Math.min(fmax, GEN.floorRange[0] + floors0 % (GEN.floorRange[1] - GEN.floorRange[0] + 1))) /* Round 483: Solaris's low houses */ : Math.max(3, Math.min(floors0, fmax)), dz = Math.min(floors * CITY_STOREY, bh - 40);
  return { floors, dz, storey: dz / floors }; }
const CITY_DISTRICT_ART = genThemed('districtArt', { homes: { wall: 'home-wall' }, tech: { wall: 'tech-wall', roof: 'tech-roof', shop: 'tech-shop' }, garden: { wall: 'garden-wall', roof: 'garden-roof', shop: 'garden-shop' }, market: { wall: 'market-wall', roof: 'market-roof', shop: 'market-shop' } });
function cityIsRuin(l) { return l.use === 'roof' && CITY_HAS('ruin-wall') && (l.ruin !== undefined ? l.ruin : chronoHash('ruin:' + l.seed) % 8 === 0); } // Round 445: in blast zones (genWorld)
// rubble lying in a park (bx: the park's box in room px): 2 to 4 pieces, each its own circle clear of the trees and of each other
function cityParkRubble(seed, l, bx, trees) { if (!CITY_HAS('rubble')) return []; const rr = chronoRng(seed + ':rubble:' + l.seed), out = [], bw = bx[2] - bx[0], bh = bx[3] - bx[1];
  for (let i = 0, n = 2 + Math.floor(rr() * 3); i < 30 && out.length < n; i++) { const L = 22 + rr() * 12, x = bx[0] + 12 + L / 2 + rr() * Math.max(0, bw - 24 - L), y = bx[1] + 12 + L / 2 + rr() * Math.max(0, bh - 24 - L), artR = rr(), rot = rr() < 0.5;
    if (bw < L + 24 || bh < L + 24) break;
    if (trees.some(([tx, ty, tr]) => Math.hypot(x - tx, y - ty) < tr * 1.3 + L / 2 + 4) || out.some(o => Math.hypot(x - o.x, y - o.y) < (L + o.L) / 2 + 6)) continue;
    out.push({ x, y, L, artR, rot }); }
  return out; }
// street furniture in a room (room px): lamps along both kerbs of the main roads, traffic lights on the corners of real
// crossings (three or more main roads), a traffic sign where an alley meets a main road. Each is { slot, x, y, h, artR, flip }:
// (x, y) is the foot of its post, h its drawn height (the picture keeps its own proportions); its post blocks the way.
const CITY_CLUTTER_H = genThemed('clutterH', { dumpster: 40, bags: 24, vending: 58 /* Round 670: a vending machine stands about as tall as the hero (was 46, shorter than a person) */, recycler: 34, barricade: 34, barrier: 26, tyres: 24, 'bench-led': 28, 'pay-bollard': 30 }); // Round 447
const CITY_FURNITURE_H = { lamp: 80, 'traffic-light': 70, 'sign-traffic': 48, clutter: 30 }; // Round 425: beside the 60px hero
// Round 631 (owner: a vending machine drawn into a parked armoured car: "make sure this kind of object overlap doesnt occur"):
// the picture boxes of parked cars and street furniture, measured from the art, so no piece of furniture's picture comes within
// CITY_SPRITE_GAP of a car's. A car is drawn 61px wide, its foot 0.6 of its height down; the tallest car art reaches 35px above
// its foot and 24px below. Furniture is drawn h tall at its picture's own proportions (width over height), widest listed here.
const CITY_CAR_BOX = [-31, -35, 31, 24], CITY_SPRITE_GAP = 4;
const CITY_FURNITURE_ASPECT = { 'palm-planter': 0.65, 'solar-bench': 1.56, 'water-kiosk': 0.69, 'recycle-pod': 0.73 /* Round 795 */, 'solar-post': 0.46, 'locker-pod': 0.92, 'drink-fountain': 0.68, 'comm-mast': 0.22 /* Round 797 */, lamp: 0.57, 'traffic-light': 0.51, 'sign-traffic': 0.35 /* Round 663: the city's own pictures (were 0.75 and 0.78) */, bags: 1.38, barrel: 0.72, barricade: 0.79, barrier: 1.24, 'bench-led': 1.04, 'blue-lantern': 0.33, bollard: 0.63, buoys: 1.35, cactus: 0.43, 'crate-pile': 1.32, 'crystal-cluster': 0.9, 'curved-bench': 1.2, 'driftwood-bench': 1.15, 'driftwood-log': 1.33, 'dry-shrub': 1.24, dumpster: 0.94, fern: 1.18, 'flower-pots': 0.97, 'glow-bollard': 0.37, 'glow-lamp': 0.25, 'kelp-shells': 1.64, 'mini-dish': 0.59, 'mossy-log': 1.45, 'mossy-rocks': 1.41, 'mushroom-ring': 1.38, 'pay-bollard': 0.53, 'planter-cluster': 1.21, 'potted-blossom': 0.62, 'recycle-bin': 0.78, recycler: 0.91, rocks: 1.36, 'short-stump': 1.37, 'storm-lantern': 0.49, tyres: 1.22, vending: 0.67, 'wet-rocks': 1.36, 'wood-bench': 1.49 };
function cityCarBox(c) { return [c.px + CITY_CAR_BOX[0], c.py + CITY_CAR_BOX[1], c.px + CITY_CAR_BOX[2], c.py + CITY_CAR_BOX[3]]; }
// Round 663: a theme's own furniture (the Sky Isles' lamp is 0.22 wide, the city's 0.57) gives its proportions in GEN.furnitureAspect,
// over this table; tests/gen-theme-contract.test.cjs checks every picture against the box used here
function cityFurnitureAspect(k) { return (GEN.furnitureAspect && GEN.furnitureAspect[k]) || CITY_FURNITURE_ASPECT[k]; }
function cityFurnitureBox(f) { const a = cityFurnitureAspect(f.slot === 'clutter' ? f.n : f.slot) || (f.slot === 'clutter' ? 1.64 : 0.8), hw = a * f.h / 2; return [f.x - hw, f.y - f.h, f.x + hw, f.y]; }
function cityBoxesTouch(a, b, gap = CITY_SPRITE_GAP) { return a[0] < b[2] + gap && a[2] > b[0] - gap && a[1] < b[3] + gap && a[3] > b[1] - gap; }
// Round 489 (owner: "missing edges and cut off textures"): street furniture (lamps, lights, signs, clutter) belongs to the room
// it stands in, but a lamp's light reaches 80px and a post near a room's edge stands over it: the room beside cut them at the
// seam. This room's furniture and its eight neighbours' that reach into it, in this room's coordinates, nearest last.
function cityFurnitureNear(seed, plan) { const out = cityStreetFurniture(seed, plan).slice(), [wx, wy] = GEN.world(plan.key);
  if (GEN.span) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const np = GEN.span(wx + dx, wy + dy, seed); if (!np) continue;
    for (const f of cityStreetFurniture(seed, np)) { const x = f.x + dx * 800, y = f.y + dy * 500, reach = 90; if (x > -reach && x < 800 + reach && y > -reach && y < 500 + reach + (f.h || 0)) out.push(Object.assign({}, f, { x, y, foreign: true })); } }
  return out.sort((a, b) => a.y - b.y); }
function cityStreetFurniture(seed, plan) {
  if (!['lamp', 'traffic-light', 'sign-traffic', 'clutter'].some(CITY_HAS)) return [];
  const wl = genWorld(seed), [wx, wy] = GEN.world(plan.key), ox = wx * 800, oy = wy * 500, terrain = chronoTerrain(seed, plan.key), out = [], rr = chronoRng(seed + ':furniture:' + plan.key);
  const lots = wl.lotsPx.filter(l => l.use !== 'plaza').map(l => [l.r[0] - ox, l.r[1] - oy, l.r[2] - ox, l.r[3] - oy]).filter(r => r[2] > 0 && r[0] < 800 && r[3] > 0 && r[1] < 500);
  const road = (x, y) => x >= 0 && y >= 0 && x < 800 && y < 500 && !!plan.floor[Math.floor(y / FG_CELL) * FG_COLS + Math.floor(x / FG_CELL)];
  const bridgeBoxes = genBridgeBoxes(seed, plan.key), cars = cityParkedCars(seed, plan), mains = plan.shapes.filter(r => r.t === 'road' && !r.pave && r.w >= 90);
  // (a building's own box is its lot less a 4px footing; posts may stand on the footing, where the kerb runs)
  const onLot = (x, y) => lots.some(r => x > r[0] + 3 && x < r[2] - 3 && y > r[1] + 3 && y < r[3] - 3);
  const ground = (x, y, hubOk) => x > 30 && x < 770 && y > 40 && y < 470 && !road(x, y) && !onLot(x, y)
    && !onLot(x, y) && ![[0, 0], [-28, -28], [28, -28], [-28, 28], [28, 28]].some(([a, b]) => terrain.chasm(Math.floor((x + a) / CG_CELL), Math.floor((y + b) / CG_CELL))) /* Round 516: clear of the drawn water's soft edge too */
    && (hubOk || Math.hypot(x - plan.hub[0], y - plan.hub[1]) > 90) && !(plan.plazas || []).some(([qx, qy]) => Math.hypot(x - qx, y - qy) < 80)
    && !cars.some(c => Math.abs(x - c.px) < 40 && Math.abs(y - c.py) < 30) && !out.some(o => Math.hypot(x - o.x, y - o.y) < 60)
    && !bridgeBoxes.some(q => x > q[0] - CITY_BRIDGE_CLEAR - 20 && x < q[2] + CITY_BRIDGE_CLEAR + 20 && y > q[1] - CITY_BRIDGE_CLEAR - 30 && y < q[3] + CITY_BRIDGE_CLEAR + 10); // (Round 608: a post's picture stands above its foot)
  // buildings stand close to the road (a 4px footing, the kerb strip over it): from (x, y) step out along (nx, ny) to the
  // road's edge and stand the post on the kerb, 3px past it, or up to 10px in where the sidewalk is wider
  const kerb = (x, y, nx, ny) => { let t = 0; while (t < 70 && road(x + nx * t, y + ny * t)) t += 1; if (t >= 70) return null; let e = t; while (e < t + 30 && !road(x + nx * e, y + ny * e) && !onLot(x + nx * e, y + ny * e)) e += 1;
    if (e - t < 3) return null; const u = Math.min(e - 1, t + Math.min(10, Math.max(3, (e - t) / 2))); return [x + nx * u, y + ny * u]; };
  const carBoxes = cars.map(cityCarBox); // (and the neighbours' cars: a post near a seam reaches into the next room, Round 489)
  if (GEN.span) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const np = GEN.span(wx + dx, wy + dy, seed); if (np) for (const c of cityParkedCars(seed, np)) carBoxes.push(cityCarBox({ px: c.px + dx * 800, py: c.py + dy * 500 })); }
  // (Round 631: pictures, not feet; Round 663: and CITY_BRIDGE_CLEAR from every bridge's picture, by the piece's own picture: an 80px
  // lamp whose foot passed the old foot-point margin stood with its globe against a Sky Isles bridge)
  const onCar = f => { const b = cityFurnitureBox(f); return carBoxes.some(c => cityBoxesTouch(b, c)) || bridgeBoxes.some(q => cityBoxesTouch(b, q, CITY_BRIDGE_CLEAR)); };
  const add = (slot, x, y, hubOk) => { if (x == null || !CITY_HAS(slot) || !ground(x, y, hubOk)) return false; const f = { slot, x, y, h: CITY_FURNITURE_H[slot], artR: rr(), flip: rr() < 0.5 };
    if (slot !== 'clutter' && onCar(f)) return false; out.push(f); return true; }; // (clutter is checked once its piece, and so its size, is chosen)
  // traffic lights first: one on a corner of each crossing where three or more main roads meet (Round 443; was two)
  for (const sh of plan.shapes) { if (sh.t !== 'poly' || sh.pave) continue; const xs = sh.pts.map(p => p[0]), ys = sh.pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const meet = mains.filter(rd => rd.pts.some(([px, py]) => px >= x0 - 2 && px <= x1 + 2 && py >= y0 - 2 && py <= y1 + 2)).length; if (meet < 3) continue;
    const corners = [[x0, y0, -1, -1], [x1, y1, 1, 1], [x1, y0, 1, -1], [x0, y1, -1, 1]], first = rr() < 0.5 ? 0 : 2;
    let n = 0; for (const i of [first, first + 1, (first + 2) % 4, (first + 3) % 4]) { const [cx, cy, sx, sy] = corners[i], at = kerb(cx - sx * 4, cy - sy * 4, sx * 0.7071, sy * 0.7071) || [];
      if (n < 1 && add('traffic-light', at[0], at[1], true)) n++; } } // Round 443 (owner): one traffic light per intersection
  // traffic signs: where an alley leaves a main road or a crossing, on one side of its mouth
  for (const rd of plan.shapes) { if (rd.t !== 'road' || rd.pave || rd.w >= 90) continue;
    for (const [a, b] of [[rd.pts[0], rd.pts[1]], [rd.pts[rd.pts.length - 1], rd.pts[rd.pts.length - 2]]]) { if (!b) continue;
      const onMain = mains.some(m => { for (let i = 1; i < m.pts.length; i++) { const p = m.pts[i - 1], q = m.pts[i], L2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((a[0] - p[0]) * (q[0] - p[0]) + (a[1] - p[1]) * (q[1] - p[1])) / L2)); if (Math.hypot(a[0] - p[0] - t * (q[0] - p[0]), a[1] - p[1] - t * (q[1] - p[1])) < m.w / 2 + 2) return true; } return false; });
      if (!onMain) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, D = 64, side = rr() < 0.5 ? 1 : -1;
      for (const sd of [side, -side]) { const at = kerb(a[0] + dx * D, a[1] + dy * D, -dy * sd, dx * sd) || []; if (add('sign-traffic', at[0], at[1])) break; } } }
  // lamps: along both kerbs of every main road. Round 443 (owner: "other lights should be evenly spaced if possible"): each
  // side of a road gets lamps at one even spacing (the road's length shared out at about 150px), the far side half a step
  // along; a lamp that can't stand at its spot moves up to 20px either way rather than leaving a gap
  for (const rd of mains) for (let i = 1; i < rd.pts.length; i++) { const a = rd.pts[i - 1], b = rd.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 100) continue; const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
    const n = Math.max(1, Math.round((L - 60) / 150)), sp = (L - 60) / n;
    for (const sd of [1, -1]) for (let j = 0; j < n; j++) { const d0 = 30 + sp * (j + (sd > 0 ? 0.25 : 0.75));
      for (const off of [0, 8, -8, 16, -16, 20, -20]) { const d = d0 + off; if (d < 30 || d > L - 30) continue; const at = kerb(a[0] + dx * d, a[1] + dy * d, -dy * sd, dx * sd); if (at && add('lamp', at[0], at[1])) break; } } }
  // Round 447: street clutter (dumpsters, rubbish bags, bins, a vending machine, barriers, tyres, a bench) stands on the
  // sidewalks of the main roads, against the buildings (the lamps stand at the kerb), between the lamps: about every
  // 150px, a little under half the spots taken. Each blocks the way like a post.
  if (CITY_HAS('clutter')) { const names = CITY_TD_ART.clutter;
    const back = (x, y, nx, ny) => { let t = 0; while (t < 70 && road(x + nx * t, y + ny * t)) t += 1; if (t >= 70) return null; let e = t; while (e < t + 30 && !road(x + nx * e, y + ny * e) && !onLot(x + nx * e, y + ny * e)) e += 1; return e - t < 20 ? null : [x + nx * (e - 7), y + ny * (e - 7)]; };
    for (const rd of mains) for (let i = 1; i < rd.pts.length; i++) { const a = rd.pts[i - 1], b = rd.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 100) continue; const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
      const n = Math.max(1, Math.round((L - 60) / (GEN.clutterGap || 150))), sp = (L - 60) / n; // (Round 843: a theme's own spacing and share: Elaris's overgrown streets)
      for (const sd of [1, -1]) for (let j = 0; j < n; j++) { const take = rr() < (GEN.clutterTake || 0.45), d = 30 + sp * (j + (sd > 0 ? 0.75 : 0.25)); if (!take) continue;
        const at = back(a[0] + dx * d, a[1] + dy * d, -dy * sd, dx * sd); if (at && add('clutter', at[0], at[1])) { const f = out[out.length - 1], fresh = names.filter(m => !out.some(o => o !== f && o.n === m)); f.n = (fresh.length ? fresh : names)[Math.floor(f.artR * (fresh.length || names.length))]; /* Round 824 (owner): no clutter picture twice in a room */ f.h = CITY_CLUTTER_H[f.n] || 30;
          // Round 473 (owner: "need a rule to keep objects from being placed on buildings ... although the lights are fine"): a piece of clutter's whole picture (up to 0.7 of its height to each side, its full height up) keeps 4px clear of every building and landmark; posts (lamps, lights, signs) may rise in front of them
          const hits = h => { const hw = h * 0.7; return wl.lotsPx.some(l => { const I2 = l.use === 'roof' ? 8 : l.use === 'landmark' ? 4 : -1; return I2 >= 0 && f.x - hw < l.r[2] - ox - I2 + 2 && f.x + hw > l.r[0] - ox + I2 - 2 && f.y - h < l.r[3] - oy - I2 + 2 && f.y > l.r[1] - oy + I2 - 2; }); };
          if (hits(f.h)) { const alt = names.filter(n2 => !out.some(o => o !== f && o.n === n2) && !hits(CITY_CLUTTER_H[n2] || 30)).sort((a2, b2) => (CITY_CLUTTER_H[b2] || 30) - (CITY_CLUTTER_H[a2] || 30))[0]; if (alt) { f.n = alt; f.h = CITY_CLUTTER_H[alt] || 30; } else { out.pop(); continue; } }
          // Round 631: and clear of every parked car's picture: else the biggest piece that clears both, else none
          if (onCar(f)) { const fits = n2 => { const g = Object.assign({}, f, { n: n2, h: CITY_CLUTTER_H[n2] || 30 }); return !hits(g.h) && !onCar(g); };
            const alt = names.filter(n2 => fits(n2) && !out.some(o => o !== f && o.n === n2)).sort((a2, b2) => (CITY_CLUTTER_H[b2] || 30) - (CITY_CLUTTER_H[a2] || 30))[0]; if (alt) { f.n = alt; f.h = CITY_CLUTTER_H[alt] || 30; } else out.pop(); } } } } }
  { const seen = new Set(); for (let i = 0; i < out.length; i++) { const f = out[i]; if (f.slot !== 'clutter') continue; if (seen.has(f.n)) { out.splice(i, 1); i--; } else seen.add(f.n); } } // Round 824: one of each clutter picture a room
  return out.sort((p, q) => p.y - q.y);
}
// Round 415 (owner: "make it a rule that if the tile is just a texture tile, it can be walked on, unless it has another
// image on top like that of a building or car or other sprite"): what stands on the ground in a room of the top-down city,
// in room px: buildings (their lots, roof and front wall), parked cars, park trees, and the sea (not ground). Everything
// else, streets, sidewalks, squares, sand, park grass and kerbs, can be walked on.
// Round 457 (owner: "make sure we have a rule that interactable objects don't overlap buildings or other sprites like cars
// and signs"): the picture box of everything that stands in a room of the top-down city, in room px, as
// { x0, y0, x1, y1, kind }: buildings (their lots), landmarks, yard pieces, park trees and rubble, parked cars, lamps,
// lights, signs and street clutter. An object's own picture (cityItemBox) must not touch any of them:
// tests/city-layout.test.cjs holds the rule on six seeds, and cityParkedCars keeps cars off the squares.
// Round 608 (owner: "you also have objects too close to bridges or under them"): every bridge's whole picture in a room, in room
// px [x0, y0, x1, y1], from the painter's own rules (genBridgeFit, genBridgeEnds, the theme's piece sizes); interactable objects
// (citySpriteBoxes), parked cars and street furniture all keep clear of them
const genBridgeBoxMemo = new Map();
function genBridgeBoxes(seed, key) { const mk = GEN.id + ':' + seed + '#' + key; if (genBridgeBoxMemo.has(mk)) return genBridgeBoxMemo.get(mk);
  const wl = genWorld(seed), [wx, wy] = GEN.world(key), ox = wx * 800, oy = wy * 500, out = [];
  if (!(GEN.hole && CITY_HAS('bridge'))) return out;
  { const x0 = wx * FG_COLS, y0 = wy * FG_ROWS, road = (X, Y) => X >= 0 && Y >= 0 && X < wl.CW && Y < wl.CH && wl.cell[Y * wl.CW + X] === 2, river = (X, Y) => !!GEN.hole(seed, Math.floor(X / 2), Math.floor(Y / 2));
    for (const b of cityBridgeSpans(road, river, x0, y0)) { if (GEN.bridgeRails) { const r = cityBridgeRailBox(b), box = [r[0] - ox, r[1] - oy, r[2] - ox, r[3] - oy]; box.deck = [b.x0 * FG_CELL - ox, b.y0 * FG_CELL - oy, b.x1 * FG_CELL - ox, b.y1 * FG_CELL - oy]; out.push(box); continue; } // Round 809: the rails' box
      const C = FG_CELL, rw = (b.horiz ? b.y1 - b.y0 : b.x1 - b.x0) * C, wide = genBridgeWide(rw, b); // Round 587: the box the painter's own rules give (genBridgeFit, the theme's piece sizes), not the old city bridge's
      let k, ends, half, side, ahead; if (b.horiz) { const DK = GEN.bridgeDeck || CITY_BRIDGE_DECK_BASE, P = GEN.bridgePieces || CITY_BRIDGE_PIECES; k = wide / (DK[1] - DK[0]); ends = (P[0] + P[2]) * k; half = P[1] * k * 0.5; side = DK[0] * k + (wide - rw) / 2; ahead = 0; }
      else { const V = GEN.bridgeV || CITY_BRIDGE_V; k = wide / V.north.w; ends = (V.north.cut - V.north.start + V.south.end - V.south.top) * k; half = (V.mid.bottom - V.mid.top) * k * 0.5; side = V.north.deckL * k + (wide - rw) / 2; ahead = V.north.start * k; }
      const fit = genBridgeFit((b.horiz ? b.x1 - b.x0 : b.y1 - b.y0) * C - 2 * C, ends, half, b), f = b.horiz ? genBridgeEnds(fit, ends, k).f : genBridgeEnds(fit, ends, k, ((GEN.bridgeTrim && GEN.bridgeTrim.v) || { north: 0, south: 0 }).north + ((GEN.bridgeTrim && GEN.bridgeTrim.v) || { south: 0 }).south).f, A0 = (b.horiz ? b.x0 : b.y0) * C, A1 = (b.horiz ? b.x1 : b.y1) * C;
      let a0 = A0 + C - fit.eA, a1 = A1 - C + fit.eB; if (a1 - a0 < fit.len) { const c = (a0 + a1) / 2; a0 = c - fit.len / 2; a1 = c + fit.len / 2; }
      // (Round 663: each box also carries its deck, the road's own strip from landing to landing, without the pylons and parapets that
      // stand out past it: two bridges landing on one small island have boxes that meet at a corner while their decks don't)
      const box = b.horiz ? [a0 - ox, b.y0 * C - side * f - oy, a1 - ox, b.y1 * C + side * f - oy] : [b.x0 * C - side * f - ox, a0 - ahead * f - oy, b.x1 * C + side * f - ox, a1 - oy];
      box.deck = b.horiz ? [a0 - ox, b.y0 * C - oy, a1 - ox, b.y1 * C - oy] : [b.x0 * C - ox, a0 - oy, b.x1 * C - ox, a1 - oy]; out.push(box); } }
  genBridgeBoxMemo.set(mk, out); return out; }
function citySpriteBoxes(seed, key, plan) { const wl = genWorld(seed), [wx, wy] = GEN.world(key), ox = wx * 800, oy = wy * 500, out = [], add = (x0, y0, x1, y1, kind) => out.push({ x0, y0, x1, y1, kind });
  for (const l of wl.lotsPx) { const r = [l.r[0] - ox + 4, l.r[1] - oy + 4, l.r[2] - ox - 4, l.r[3] - oy - 4]; if (r[2] < 0 || r[0] > 800 || r[3] < 0 || r[1] > 500) continue;
    if (l.use === 'landmark') { const b = cityLandmarkBox(l, r); add(b.x, b.y, b.x + b.w, b.y + b.h, 'landmark'); }
    if (l.use === 'parkpic' && l.sprite) { const cx = (r[0] + r[2]) / 2; add(cx - l.sprite.w / 2, r[3] - l.sprite.h, cx + l.sprite.w / 2, r[3], 'park'); } // Round 502: objects keep clear of a park's picture
    else if (cityIsYard(l)) { for (const c of cityYardPieces(seed, l, r)) add(c.x, c.y, c.x + c.w, c.y + c.h, 'yard:' + c.slot); }
    else if (l.use === 'roof') add(r[0], r[1], r[2], r[3], 'building');
    else if (l.use === 'park') { const pool = cityOasisPool(r, r[2] - r[0], r[3] - r[1]); if (pool) add(pool[0], pool[1], pool[2], pool[3], 'pool'); const trees = cityParkTrees(chronoRng(seed + ':roof:' + l.seed), r, r[2] - r[0], r[3] - r[1]); for (const [tx, ty, tr] of trees) add(tx - tr, ty - tr, tx + tr, ty + tr, 'tree');
      for (const b of cityParkRubble(seed, l, r, trees)) add(b.x - b.L / 2, b.y - b.L / 2, b.x + b.L / 2, b.y + b.L / 2, 'rubble'); } }
  for (const f of cityFurnitureNear(seed, plan)) { const b = cityFurnitureBox(f); add(b[0], b[1], b[2], b[3], f.slot); } // Round 489: a neighbour's post over the edge counts too; Round 631: the pictures' measured widths
  for (const c of cityParkedCars(seed, plan)) { const b = cityCarBox(c); add(b[0], b[1], b[2], b[3], 'car'); } // (Round 631: the tallest car's picture, was ±20px)
  // Round 525 (owner: "keep a buffer between interactable objects and edges as well"): every drawn edge's strip counts too:
  // the street kerbs (centred on a street's seam, 4px either side), yard and park rims (the outer 14px of the lot) and the sea
  // wall (centred on the paving's seam with the sand, 10px either side), one box per 25px stretch
  { const C = FG_CELL, x0 = wx * FG_COLS, y0 = wy * FG_ROWS, at = (X, Y) => X >= 0 && Y >= 0 && X < wl.CW && Y < wl.CH ? wl.cell[Y * wl.CW + X] : 0, seam = (X, Y, dx, dy, h, kind) => {
      const sx = (dx === 1 ? X + 1 : X) * C - ox, sy = (dy === 1 ? Y + 1 : Y) * C - oy; if (dx) add(sx - h, Y * C - oy, sx + h, (Y + 1) * C - oy, kind); else add(X * C - ox, sy - h, (X + 1) * C - ox, sy + h, kind); };
    const sand = GEN.coastWall && GEN.worldLots ? genCoastSand(seed) : null;
    for (let Y = y0 - 1; Y <= y0 + FG_ROWS; Y++) for (let X = x0 - 1; X <= x0 + FG_COLS; X++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (at(X, Y) === 2 && at(X + dx, Y + dy) !== 2) seam(X, Y, dx, dy, 4, 'edge:kerb');
      if (sand && !sand(X, Y) && sand(X + dx, Y + dy)) seam(X, Y, dx, dy, 10, 'edge:sea-wall'); }
    for (const l of wl.lotsPx) { if (!(cityIsYard(l) || l.use === 'park')) continue; const r = [l.r[0] - ox, l.r[1] - oy, l.r[2] - ox, l.r[3] - oy], R = 14; if (r[2] < -20 || r[0] > 820 || r[3] < -20 || r[1] > 520) continue;
      add(r[0], r[1], r[2], r[1] + R, 'edge:rim'); add(r[0], r[3] - R, r[2], r[3], 'edge:rim'); add(r[0], r[1], r[0] + R, r[3], 'edge:rim'); add(r[2] - R, r[1], r[2], r[3], 'edge:rim'); } }
  // Round 520: a grand bridge's picture (Round 519): its deck and the gate towers that stand out past the road on both banks
  for (const bx of genBridgeBoxes(seed, key)) add(bx[0], bx[1], bx[2], bx[3], 'bridge');
  return out; }
// Round 520 (owner: "they should have at least a 5px buffer between anything else next to them"): the clear space round every
// interactable object's picture, against every sprite (citySpriteBoxes) and every other object in its room
const CITY_ITEM_GAP = 5;
const CITY_BRIDGE_CLEAR = 12; // (Round 608) px of clear space round a bridge's picture for parked cars and street furniture
// Round 473 (owner: "scale interactable objects to be scaled to the main character sprite"): each kind of object has its own
// size, in room px, set against the hero (about 60px tall: a person): things a person stands at (terminals, machines, boards,
// the merchant) about the hero's height, waist-high things (chests, caches, a campfire) about two thirds of it, the waypoint
// pad and the vault entrance larger. The painter's boxes (CSS, built from this table in city-gen.js), the overlap rule and
// the tests all read it.
const CITY_ITEM_PX = { portal: 80 /* Round 540: the world portal (59x79 art) */, nexus: 84, chest: 44, relic: 40, merchant: 96, cardsmith: 88, wantedBoard: 64, breaker: 60, vault: 92, lore: 58, shrine: 60, campfire: 46, cache: 46, sealed: 46,
  'event:terminal': 58, 'event:medic': 76, 'event:vending': 60, 'event:courier': 44, 'event:arcade': 60, 'event:racer': 56, 'event:billboard': 62, 'event:toll': 80, npc: 68 /* Round 631: a quest NPC (62px, its gold mark above its head) */,
  /* Round 667: each world's relay switches and vault (world-relays.js) at the city's breaker and vault sizes; they had no entry and were drawn at the 42px fallback */
  sunMirror: 60, windVane: 60, spiritLantern: 60, stormRod: 60, sunVault: 92, galeStrongbox: 92, heartHollow: 92, stormStrongroom: 92,
  /* Round 821 (owner: "make sure those are to scale, that satchel is too big"): the forest events and a boss door's seal piece,
     which had no entry and were all drawn at 48px: a spring basin wider than the hero, a sitting scout, a planter, a satchel and a shard */
  'event:spring': 66, 'event:ranger': 72, 'event:seedpod': 54, 'event:vines': 34, doorPiece: 32 };
// Round 823: a world's own picture for an object, sized by that picture (Solaris's vine-choked crate is waist-high; Elaris's satchel stays small)
const CITY_ITEM_PX_PIC = { 'solf-event-vines': 54 };
function cityItemPx(p, kind) { const k = kind || (p && p.type) || 'chest';
  if (k === 'event' && p && p.event && typeof poiArt === 'function') { const a = poiArt(p); if (a && CITY_ITEM_PX_PIC[a]) return CITY_ITEM_PX_PIC[a]; }
  return CITY_ITEM_PX[k === 'event' && p && p.event ? 'event:' + p.event : k] || 48; }
// an object's picture box at its spot (measured in the browser): standing on its spot, a little below it (the foot point);
// a chest or a relic is centred on its spot
// Round 670 (owner: "check the scale on all the objects, we don't want things out of whack in comparison to each other and the
// npcs"; "that should be part of your algorithm"): every picture a generated world draws belongs to a class of thing, and each
// class has a size range in hero heights (the hero is GEN_SCALE_HERO px tall; a quest NPC 62). The measure is the picture's
// longer side as drawn. tests/scale.test.cjs holds every live world (and every object kind) to it, so new art drawn too big or
// too small next to the hero fails; tools/scale-sheet.cjs lines a world's pictures up beside the hero to judge by eye.
const GEN_SCALE_HERO = 60;
const GEN_SCALE = {
  ground: [0.25, 0.6],     // lying on the ground: shells, a mushroom ring, a log, bones
  small: [0.33, 0.85],     // knee-high: barrels, pots, rocks, bollards, bins, benches, bags
  plant: [0.5, 1.0],       // a potted palm, a cactus, a fern
  lantern: [0.7, 1.1],     // a short lantern post
  waist: [0.6, 1.3],       // crates, a chest, a stump with its axe, hay bales, a dumpster, a campfire
  stand: [0.85, 1.6],      // what a person stands at: stalls, kiosks, vending machines, wells, racks, boards, terminals
  load: [1.0, 1.7],        // carts, tents, wood stacks, cargo pods, a loader, trestles
  container: [1.6, 2.8],   // shipping containers
  big: [1.2, 1.8],         // the waypoint pad, the portal, a vault's door
  person: [1.0, 1.2],      // the hero, a quest NPC (its mark above its head)
  vendor: [1.3, 1.7],      // the merchant and the Cardsmith with their stalls
  car: [0.9, 1.35], lamp: [1.15, 1.6], 'traffic-light': [1.0, 1.45], 'sign-traffic': [0.65, 1.1],
  tree: [0.8, 1.8],        // a canopy seen from above (2.6 x its radius, CITY_TREE_R): taller than the hero
  landmark: [1.1, 4.5] };
// a picture's class: its slot's, or for yard pieces, clutter and objects the first rule its name matches (an unmatched name is
// a test failure, so new art is always given a class)
const GEN_SCALE_RULES = [
  [/flag-pole/, 'lamp'], [/potted-tree/, 'plant'], // Round 841: the Sky Isles' flag pole and potted tree
  [/banner-pole/, 'lamp'], [/glow-mushrooms/, 'plant'], [/power-cells|log-sled/, 'load'], // Round 843: Elaris's banner pole, mushroom cluster and yard pieces
  [/^spring$|^ranger$/, 'stand'], [/^seedpod$/, 'waist'], [/^vines$|^doorpiece$/, 'small'], // Round 821: the forest events and a door's seal piece
  [/case-stack|battery-cabinet|tool-chest/, 'waist'], [/cloth-sled|steel-cistern|cargo-drone/, 'load'], [/pottery-shelf/, 'stand'], // Round 825: Solaris's new yard pieces
  [/container/, 'container'], [/hover-crates/, 'load'], [/flower-pots/, 'small'], [/spare-gears|barrel-taps/, 'waist'],
  [/shell|kelp|mushroom|bones|driftwood-log|mossy-log|short-stump|scrap|broken-clock|cog-pile|bent-pipe/, 'ground'],
  [/palm|cactus|fern|blossom|shrub|planter|crystal-cluster/, 'plant'],
  [/spiritlantern/, 'stand'], [/lantern|glow-lamp/, 'lantern'],
  [/kiosk|stall|vending|holo-stand|well|rack|terminal|board|breaker|lore|shrine|arcade|billboard|medic|toll|mirror|vane|rod$|watch|clock-stall|engine|pad$|pump|solar-post|locker|drink-fountain|comm-mast/, 'stand'],
  [/cart|tent|camel|log-stack|pods|cargo-pod|hover-bikes|water-tank|trestle|loader|crane|pallet|drum|straw/, 'load'],
  [/crate|stump|hay|sawhorse|dumpster|pots|barrels|anchor|chest|campfire|cache|sealed|courier|racer/, 'waist'],
  [/barrel|bollard|rock|bin|bench|bag|tyre|barrier|barricade|recycl|buoy|dish|flower|hourglass|relic|jar|pottery/, 'small'],
  [/portal|nexus|vault|strongbox|strongroom|hearthollow/, 'big'],
  [/^npc$/, 'person'], [/merchant|cardsmith/, 'vendor']];
function genScaleClass(slot, name) { if (GEN_SCALE[slot] && !['cargo', 'clutter', 'object'].includes(slot)) return slot;
  for (const [re, c] of GEN_SCALE_RULES) if (re.test(String(name).toLowerCase())) return c; return null; }
// every picture the world in use draws, with its longer side as drawn: { slot, name, px, w, h, cls }
function genScaleList() { const out = [], add = (slot, name, w, h) => out.push({ slot, name, w: Math.round(w), h: Math.round(h), px: Math.round(Math.max(w, h)), cls: genScaleClass(slot, name) });
  for (const n of (CITY_TD_ART.cargo || [])) { const c = CITY_CARGO_SIZE[n]; if (!c) continue; const [L, a] = c; add('cargo', n, a >= 1 ? L : L * a, a >= 1 ? L / a : L); }
  for (const n of (CITY_TD_ART.clutter || [])) { const h = CITY_CLUTTER_H[n] || CITY_FURNITURE_H.clutter, a = cityFurnitureAspect(n) || 1.64; add('clutter', n, h * a, h); }
  for (const sl of ['lamp', 'traffic-light', 'sign-traffic']) for (const n of (CITY_TD_ART[sl] || [])) { const h = CITY_FURNITURE_H[sl], a = cityFurnitureAspect(sl) || 0.8; add(sl, n, h * a, h); }
  for (const n of (CITY_TD_ART.car || [])) add('car', n, CITY_CAR_BOX[2] - CITY_CAR_BOX[0], CITY_CAR_BOX[3] - CITY_CAR_BOX[1]);
  for (const n of (CITY_TD_ART.tree || [])) { add('tree', n + ' (smallest)', 2.6 * CITY_TREE_R[0], 2.6 * CITY_TREE_R[0]); add('tree', n + ' (largest)', 2.6 * CITY_TREE_R[1], 2.6 * CITY_TREE_R[1]); }
  for (const [k, px] of Object.entries(CITY_ITEM_PX)) add('object', k.replace(/^event:/, ''), px, px);
  for (const [k, px] of Object.entries(CITY_ITEM_PX_PIC)) add('object', k === 'solf-event-vines' ? 'vine-crate' : k, px, px);
  return out; }
function cityItemBox(p, kind) { const k = kind || (p && p.type) || 'chest', mid = k === 'chest' || k === 'relic', w = cityItemPx(p, k); return mid ? { x0: p.x - w / 2, y0: p.y - w / 2, x1: p.x + w / 2, y1: p.y + w / 2 } : { x0: p.x - w / 2, y0: p.y - w * 0.8, x1: p.x + w / 2, y1: p.y + w * 0.22 }; }
function cityBlockers(seed, key, plan) {
  const wl = genWorld(seed), [wx, wy] = GEN.world(key), ox = wx * 800, oy = wy * 500, rects = [], circles = [];
  for (const l of wl.lotsPx) { const r = [l.r[0] - ox + 4, l.r[1] - oy + 4, l.r[2] - ox - 4, l.r[3] - oy - 4]; if (r[2] < 0 || r[0] > 800 || r[3] < 0 || r[1] > 500) continue;
    if (l.use === 'landmark') { const b = cityLandmarkBox(l, r); rects.push([b.x + b.w * 0.1, b.y + b.h * 0.35, b.x + b.w * 0.9, b.y + b.h * 0.95]); } // Round 447: the landmark blocks; its square is open
    else if (cityIsYard(l)) { for (const c of cityYardPieces(seed, l, r)) rects.push(c.block); } // Round 436: a yard's ground is open, its cargo is not
    else if (l.use === 'roof') rects.push([r[0] - 4, r[1] - 4, r[2] + 4, r[3] + 4]); // Round 445: the whole lot, footing and all: two buildings side by side used to leave an 8px slit between them that counted as open ground
    else if (l.use === 'park') { const pool = cityOasisPool(r, r[2] - r[0], r[3] - r[1]); if (pool) rects.push([...pool, 'water']); const trees = cityParkTrees(chronoRng(seed + ':roof:' + l.seed), r, r[2] - r[0], r[3] - r[1]); for (const [tx, ty, tr] of trees) circles.push([tx, ty, tr * 0.75]);
      for (const b of cityParkRubble(seed, l, r, trees)) circles.push([b.x, b.y, b.L * 0.4]); } } // Round 424: rubble blocks too
  for (const f of cityStreetFurniture(seed, plan)) circles.push([f.x, f.y, 8]); // Round 424: a lamp, light or sign post
  for (const c of cityParkedCars(seed, plan)) rects.push([c.px - 29, c.py - 15, c.px + 29, c.py + 14]); // Round 425: the larger cars; Round 442: 15% smaller
  const t = chronoTerrain(seed, key);
  // Round 511 (owner: "can't walk on the beach anymore? lots of pathing issues now"): with the sea wall (Round 510) the beach
  // and the walkway are drawn over some of the sea's cells, so the sea that blocks is the sea as drawn: a sea cell's 25px
  // quarters block only where they are neither paving nor within the beach's reach of it (genSeaDrawn, the painter's rule)
  if (GEN.coastWall && GEN.worldLots && GEN.topdown) { const [qx, qy] = GEN.world(key);
    for (let y = 0; y < CG_ROWS; y++) for (let x = 0; x < CG_COLS; x++) { if (!t.chasm(x, y)) continue;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X0 = x * CG_CELL + a * FG_CELL, Y0 = y * CG_CELL + b * FG_CELL;
        if (genSeaDrawn(seed, qx * 800 + X0 + FG_CELL / 2, qy * 500 + Y0 + FG_CELL / 2)) rects.push([X0, Y0, X0 + FG_CELL, Y0 + FG_CELL, 'water']); } } }
  else for (let y = 0; y < CG_ROWS; y++) for (let x = 0; x < CG_COLS; x++) if (t.chasm(x, y)) rects.push([x * CG_CELL, y * CG_CELL, (x + 1) * CG_CELL, (y + 1) * CG_CELL, 'water']);
  return { rects, circles };
}
function paintTopdownCity(ctx, plan, key, W, H, K, imgs, fill) {
  const A = slot => { const l = (CITY_TD_ART[slot] || []).map(n => imgs[cityArtPath(slot, n)]).filter(i => i && i.naturalWidth); return l.length ? l : null; };
  const pick = (slot, r) => { const l = A(slot); return l ? l[Math.floor(r() * l.length)] : null; };
  // a seamless picture laid over a rectangle, `th` px tall per repeat, starting at the rectangle's corner
  const tile = (img, x, y, w, h, th, ph = 0) => { const p = ctx.createPattern(img, 'repeat'), k = th * K / img.height; if (p.setTransform) p.setTransform(new DOMMatrix().translate((x - ph) * K, y * K).scale(k)); ctx.save(); ctx.fillStyle = p; ctx.fillRect(x * K, y * K, w * K, h * K); ctx.restore(); };
  // Round 415 (owner: "never cut a building floor sprite halfway through a window at the edge, the edge of a building must
  // always end on an edge"): one floor of a wall or shopfront strip laid so that both ends of the building fall on plain
  // wall between windows (CITY_TD_GAPS): a random start column, then the end column whose span needs the least stretch.
  const nameOf = new Map(Object.keys(imgs).filter(n => n.indexOf('/') >= 0).map(n => [imgs[n], n.split('/').pop()]));
  // Round 420 (owner: "never stretch graphics"): the strip keeps its proportions; to make both ends land on plain wall the
  // whole picture is scaled evenly (never more than the floor needs: the extra height is cropped evenly top and bottom).
  // Round 459 (owner: "window tiles should be offset from floor to floor if possible, but dont cut a window at the building
  // edge"): every start and end gap that fits the wall is listed; a floor takes the snuggest fit whose start differs from the
  // floor above (prev), where one is within 15% of the snuggest, so the windows step across from floor to floor. A wall
  // with a single gap per picture can only repeat.
  const fitRow = function (img, x, y, w, h, r, prev) { const gaps = CITY_TD_GAPS[nameOf.get(img)], s = h / img.height, Wi = img.width;
    let k = s, g0 = Math.floor(r() * Wi);
    if (gaps && gaps.length >= 1) { let all = [];
      for (const lim of [1.35, 1.6]) { if (all.length) break; for (const g of gaps) for (const g2 of gaps) for (let n = 0; n < 6; n++) { const sp = g2 + n * Wi - g; if (sp <= 0) continue; const kx = w / sp; if (kx < s || kx > s * lim) continue; all.push({ g, kx }); } }
      if (all.length) { all.sort((a2, b2) => a2.kx - b2.kx || a2.g - b2.g); const top = all[0].kx * 1.15, alt = all.filter(c => c.kx <= top && c.g !== prev), pool = alt.length ? alt : all.filter(c => c.kx <= top);
        const best = pool[Math.floor(r() * Math.min(3, pool.length))]; k = best.kx; g0 = best.g; }
      else if (!fitRow.force) return null; } // (no clean fit: nothing drawn; the caller takes another picture)
    const p = ctx.createPattern(img, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix().translate(x * K, (y + (h - img.height * k) / 2) * K).scale(k * K, k * K).translate(-g0, 0));
    ctx.save(); ctx.fillStyle = p; ctx.fillRect(x * K, y * K, w * K, h * K); ctx.restore(); return g0; };
  const seed = chronoSeed(), wl = genWorld(seed), [wx, wy] = GEN.world(key), ox = wx * 800, oy = wy * 500;
  const S = v => v * K, isRoad = (x, y) => x >= 0 && y >= 0 && x < 800 && y < 500 && plan.floor[Math.floor(y / FG_CELL) * FG_COLS + Math.floor(x / FG_CELL)] === 1;
  const lots = wl.lotsPx.filter(l => l.r[2] > ox && l.r[0] < ox + 800 && l.r[3] > oy && (l.r[1] < oy + 500 || (GEN.massing && l.use === 'roof' && l.r[1] < oy + 500 + GEN_MASS_OVER))).map(l => ({ ...l, r: [l.r[0] - ox, l.r[1] - oy, l.r[2] - ox, l.r[3] - oy] })).sort((a, b) => a.r[3] - b.r[3]);
  const SIN = Math.sin((GEN.tilt || 0) * Math.PI / 180), roomDistrict = chronoDistrict(seed, key);
  const ROOF = ['#2b303b', '#34302d', '#2a333b', '#3b3538', '#262b34', '#30363a', '#3a3a33'], NEON = ['#ff3b6b', '#36f1ff', '#ff9f1c', '#b85cff', '#4dff8a', '#ff4fd8'];
  // street lights: soft pools along the streets
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const lamps = cityFurnitureNear(seed, plan).filter(f => f.slot === 'lamp'); // Round 424: with lamp art, the pools lie under the lamps (Round 489: the neighbours' too)
  if (lamps.length) for (const f of lamps) { const c = chronoHash(seed + ':lamp:' + key + ':' + f.x + ',' + f.y), col = c % 3 ? '255,214,150' : '150,210,255', g = ctx.createRadialGradient(S(f.x), S(f.y), 0, S(f.x), S(f.y), S(80)); g.addColorStop(0, 'rgba(' + col + ',.2)'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.fillRect(S(f.x - 80), S(f.y - 80), S(160), S(160)); }
  // (Round 445: no pools without lamps. Rooms with no main road used to get the old stand-in pools in pink and cyan, which read as stains on the paving.)
  ctx.restore();
  // zebra crossings where a street meets a crossing
  ctx.save(); ctx.fillStyle = 'rgba(220,226,232,.55)';
  for (const sh of plan.shapes) { if (sh.t !== 'poly' || sh.pave) continue; const xs = sh.pts.map(p => p[0]), ys = sh.pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (const rd of plan.shapes) { if (rd.t !== 'road' || rd.pave || rd.w < 90) continue; const [a, b] = [rd.pts[0], rd.pts[1]]; if (!(a[0] >= x0 && a[0] <= x1 && a[1] >= y0 && a[1] <= y1)) continue;
      const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]), hw = rd.w / 2 - 8;
      for (let i = 0; i < 7; i++) { const t = -hw + 6 + i * (2 * hw - 8) / 6; if (dx) { const x = dx > 0 ? x1 + 8 : x0 - 30; ctx.fillRect(S(x), S(a[1] + t - 3), S(22), S(6)); } else { const y = dy > 0 ? y1 + 8 : y0 - 30; ctx.fillRect(S(a[0] + t - 3), S(y), S(6), S(22)); } } } }
  ctx.restore();
  // (Round 412: no frames round the squares; a square is a building's forecourt and reads by the building round it)
  // lots
  const shL = document.createElement('canvas'); shL.width = W; shL.height = H; const shG = shL.getContext('2d'); // Round 467: every building's shadow, cut and laid down after the lots
  const rimDone = new Set(), rimQueue = []; // (drawn after every lot's ground, so no later lot of the same area paints over them) // Round 480 (owner: "still having edge issues, find a permanent rule fix"): an area's rim is drawn by the first of its lots in this room, not by its lowest lot, which may lie in another room (the rim then went missing here)
  const groundPath = (l, bx, bw, bh, fallbackR) => { // Round 475: a yard's or park's ground fills its lot, under its rim; a corner is rounded only where the rim turns round it
    if (GEN.gridKerb && ctx.roundRect) { const RK = cityRimKeep(l), R0 = (l.use === 'park' ? 19 : 18); ctx.roundRect(S(l.r[0]), S(l.r[1]), S(l.r[2] - l.r[0]), S(l.r[3] - l.r[1]), RK.corners.map(c => c ? S(R0) : 0)); }
    else if (ctx.roundRect) ctx.roundRect(S(bx[0]), S(bx[1]), S(bw), S(bh), S(fallbackR)); else ctx.rect(S(bx[0]), S(bx[1]), S(bw), S(bh)); };
  for (const l of lots) { const ra = chronoRng(seed + ':art:' + l.seed), rr = chronoRng(seed + ':roof:' + l.seed), [x0, y0, x1, y1] = l.r, I = l.use === 'roof' ? 8 : 4 /* Round 466 (owner: "a few pixels of padding between buildings and edges"): a building stands 8px in from its lot (was 4), so 4px or more of paving shows between it and a kerb, a rim or the next building */, bx = [x0 + I, y0 + I, x1 - I, y1 - I], bw = bx[2] - bx[0], bh = bx[3] - bx[1];
    if (l.use === 'plaza' || l.bare) continue;
    if (l.use === 'parkpic') { const sp = l.sprite, art = sp && imgs[cityArtPath(sp.slot, sp.n)]; if (art && art.naturalWidth) ctx.drawImage(art, S((bx[0] + bx[2]) / 2 - sp.w / 2), S(bx[3] - sp.h), S(sp.w), S(sp.h)); continue; } // Round 502: a walkable park, its picture
    if (l.use === 'landmark') { // Round 447: an open square on the city's own paving, a pool of light, the landmark in the middle
      const b = cityLandmarkBox(l, bx), art = imgs[cityArtPath('landmark', l.landmark)], mx = b.x + b.w / 2, my = b.y + b.h * 0.6, R2 = Math.max(bw, bh) * 0.6;
      void R2; // Round 478 (owner: "the area around the statue is a different color ... it should be the same color"): no pool of light round a landmark (it was clipped to the lot, so it showed as a pale rectangle); its square is the city's paving like any other
      if (art && art.naturalWidth) ctx.drawImage(art, S(b.x), S(b.y), S(b.w), S(b.h));
      continue; }
    if (cityIsYard(l)) { // Round 436: a cargo yard: the lot ground edged by a kerb strip (never two textures without a border), its cargo on it
      ctx.save(); ctx.beginPath(); groundPath(l, bx, bw, bh, 0); ctx.clip(); fill(ctx, (GEN.tex && imgs[{ cargo: 'yard-cargo', rubble: 'yard-rubble', market: 'yard-market' }[cityYardKind(l)]]) || imgs.yard); /* Round 504: each yard's own ground (parking, cargo deck, rubble) */ ctx.fillStyle = 'rgba(6,8,14,.3)'; /* Round 452: the new lot ground is dark asphalt already (was .62 over the old white tiles) */ ctx.fillRect(S(l.r[0]), S(l.r[1]), S(l.r[2] - l.r[0]), S(l.r[3] - l.r[1])); /* Round 468 (owner: "remove all shadows"): no grime shadow round the yard */ /* Round 447: grime gathered along the yard's edge */ ctx.restore(); // (Round 445: darker, so a yard doesn't glare beside the paving)
      const edgeArt = pick(CITY_HAS('yard-edge') ? 'yard-edge' : 'park-edge', ra) /* Round 516: a theme's own yard wall (Solaris's mud brick) */; if (edgeArt) { const m = document.createElement('canvas'); m.width = Math.ceil((bw + 8) * K); m.height = Math.ceil((bh + 8) * K); const mg = m.getContext('2d'); mg.fillStyle = '#fff'; mg.fillRect(4 * K, 4 * K, bw * K, bh * K);
        const [ywx, ywy] = GEN.world(key), TT = GEN.yardRimT || 12; (GEN.gridKerb ? (() => { const [gwx, gwy] = GEN.world(key), r = l.r, gx = gwx * FG_COLS, gy = gwy * FG_ROWS, RK = cityRimKeep(l), inLot = RK.inArea; void r; if (!rimDone.has(RK.me)) { rimDone.add(RK.me); rimQueue.push(() => { for (const cx2 of [ctx, cityEdgeMask && cityEdgeMask.getContext('2d')]) if (cx2) cityGridKerb(cx2, inLot, gx, gy, FG_COLS, FG_ROWS, FG_CELL, 12 + TT / 2, K, edgeArt, TT, gwx * 800, gwy * 500, RK, TT / 2); }); } })() : cityEdgeAlong(ctx, m, bx[0] - 4, bx[1] - 4, K, edgeArt, 12, ywx, ywy)); } // Round 464: the bitmasked rim, centred on the lot's edge
      const yardPieces = cityYardPieces(seed, l, bx); if (yardPieces.bays) { ctx.save(); ctx.fillStyle = 'rgba(214,222,232,.3)'; for (const [x, y, w, h] of yardPieces.bays) { ctx.fillRect(S(x - 4.5), S(y + 4), S(1.5), S(h - 4)); ctx.fillRect(S(x + w + 3), S(y + 4), S(1.5), S(h - 4)); } ctx.restore(); } // Round 450: the mall's bays are marked
      for (const c of yardPieces.sort((a, b) => (a.y + a.h) - (b.y + b.h))) { const list = A(c.slot), art = c.n ? imgs[cityArtPath(c.slot, c.n)] : list && list[Math.floor(c.artR * list.length)]; if (!art || !art.naturalWidth) continue;
        const k = Math.min(c.w / art.width, c.h / art.height), dw = art.width * k, dh = art.height * k; // at its own proportions, standing on the bottom of its box
        ctx.save(); ctx.translate(S(c.x + c.w / 2), 0); if (c.flip) ctx.scale(-1, 1); ctx.drawImage(art, S(-dw / 2), S(c.y + c.h - dh), S(dw), S(dh)); ctx.restore(); }
      continue; }
    if (l.use === 'park') { const PR = GEN.gridKerb ? 8 : 16; /* Round 464: the grass's corner on the same centre as the rim's arc */ ctx.save(); ctx.beginPath(); groundPath(l, bx, bw, bh, PR); ctx.clip(); fill(ctx, imgs.pipes);
      // Round 424: the park's own grass over the whole park, and a second one in soft patches (each tiled 140px)
      const grass = A('park'); if (grass) { const pr = chronoRng(seed + ':grass:' + l.seed), g1 = grass[Math.floor(pr() * grass.length)], g2 = g1; // Round 430: one grass per park (no mixing without a border)
        if (GEN.gridKerb) tile(g1, l.r[0], l.r[1], l.r[2] - l.r[0], l.r[3] - l.r[1], 140, pr() * 140); else tile(g1, bx[0], bx[1], bw, bh, 140, pr() * 140);
        if (g2 !== g1) { const m = document.createElement('canvas'); m.width = Math.ceil(S(bw)); m.height = Math.ceil(S(bh)); const mg = m.getContext('2d');
          for (let i = 0, n = 2 + Math.floor(pr() * 3); i < n; i++) { const cx = pr() * bw, cy = pr() * bh, rad = 30 + pr() * Math.min(bw, bh) * 0.45, gr = mg.createRadialGradient(S(cx), S(cy), 0, S(cx), S(cy), S(rad));
            gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); mg.fillStyle = gr; mg.fillRect(0, 0, m.width, m.height); }
          mg.globalCompositeOperation = 'source-in'; const pat = mg.createPattern(g2, 'repeat'), k = 140 * K / g2.height; if (pat.setTransform) pat.setTransform(new DOMMatrix().scale(k)); mg.fillStyle = pat; mg.fillRect(0, 0, m.width, m.height);
          ctx.drawImage(m, S(bx[0]), S(bx[1])); } }
      ctx.fillStyle = GEN.parkDim || 'rgba(0,10,8,.35)'; ctx.fillRect(S(bx[0]), S(bx[1]), S(bw), S(bh));
      const trees = cityParkTrees(rr, bx, bw, bh), pool = cityOasisPool(bx, bw, bh);
      if (pool) { const pw = pool[2] - pool[0], ph = pool[3] - pool[1], rad = Math.min(16, pw / 3, ph / 3); ctx.save(); ctx.beginPath(); ctx.roundRect(S(pool[0]), S(pool[1]), S(pw), S(ph), S(rad)); ctx.save(); ctx.clip(); fill(ctx, imgs.chasm); ctx.restore();
        ctx.lineWidth = S(5); ctx.strokeStyle = GEN.kerb[1]; ctx.stroke(); ctx.lineWidth = S(1.2); ctx.strokeStyle = GEN.kerb[0]; ctx.beginPath(); ctx.roundRect(S(pool[0] - 2.5), S(pool[1] - 2.5), S(pw + 5), S(ph + 5), S(rad + 2.5)); ctx.stroke(); ctx.beginPath(); ctx.roundRect(S(pool[0] + 2.5), S(pool[1] + 2.5), S(pw - 5), S(ph - 5), S(Math.max(0, rad - 2.5))); ctx.stroke(); ctx.restore(); } // Round 483: the oasis pool, a drawn stone lip between water and grass
      for (const b of cityParkRubble(seed, l, bx, trees)) { const ru = A('rubble'), art = ru && ru[Math.floor(b.artR * ru.length)]; if (!art) continue; const k = b.L / Math.max(art.width, art.height), dw = art.width * k, dh = art.height * k;
        ctx.save(); ctx.translate(S(b.x), S(b.y)); if (b.rot) ctx.scale(-1, 1); ctx.drawImage(art, S(-dw / 2), S(-dh / 2), S(dw), S(dh)); ctx.restore(); }
      // Round 447: a worn, darker rim inside the kerb fading toward the middle, so the grass has depth (as the shallows give the sea)
      /* Round 468 (owner: "remove all shadows"): no shadow round the park */
      for (const [tx, ty, tr] of trees) { const treeArt = pick('tree', ra); if (treeArt) { const k = tr * 2.6 / Math.max(treeArt.width, treeArt.height), dw = treeArt.width * k, dh = treeArt.height * k; ctx.drawImage(treeArt, S(tx - dw / 2), S(ty - dh / 2), S(dw), S(dh)); } /* Round 438: at its own proportions, never stretched */ }
      ctx.restore();
      // Round 408: a park is edged like a planter: a stone kerb round the grass, so it never meets the paving bare
      const edgeArt = pick('park-edge', ra);
      if (edgeArt) { // Round 413: the kerb follows the park's rounded outline, round its corners too
        const m = document.createElement('canvas'); m.width = Math.ceil((bw + 8) * K); m.height = Math.ceil((bh + 8) * K); const mg = m.getContext('2d'); mg.fillStyle = '#fff'; mg.beginPath();
        if (mg.roundRect) mg.roundRect(4 * K, 4 * K, bw * K, bh * K, PR * K); else mg.rect(4 * K, 4 * K, bw * K, bh * K); mg.fill();
        const [pwx, pwy] = GEN.world(key), TT = 14; (GEN.gridKerb ? (() => { const [gwx, gwy] = GEN.world(key), r = l.r, gx = gwx * FG_COLS, gy = gwy * FG_ROWS, RK = cityRimKeep(l), inLot = RK.inArea; void r; if (!rimDone.has(RK.me)) { rimDone.add(RK.me); rimQueue.push(() => { for (const cx2 of [ctx, cityEdgeMask && cityEdgeMask.getContext('2d')]) if (cx2) cityGridKerb(cx2, inLot, gx, gy, FG_COLS, FG_ROWS, FG_CELL, 12 + TT / 2, K, edgeArt, TT, gwx * 800, gwy * 500, RK, TT / 2); }); } })() : cityEdgeAlong(ctx, m, bx[0] - 4, bx[1] - 4, K, edgeArt, 14, pwx, pwy)); } // Round 464: the bitmasked rim
      continue; }
    // the street side: the side with a road just beyond it
    // Round 414 (owner: "the roofs look like ground"): a cast shadow that grows with the building's height
    // Round 420: the lot under a building (surface 'lot'), its footing showing round the building
    if (I < 8) { ctx.save(); ctx.beginPath(); ctx.rect(S(x0), S(y0), S(x1 - x0), S(y1 - y0)); ctx.clip(); fill(ctx, imgs.yard); /* (Round 466: a building with its 8px padding has no dark footing round it: the paving shows to its wall) */ ctx.fillStyle = 'rgba(4,6,10,.78)' /* Round 426 (owner: "the borders around the buildings look strange"): the footing reads as the building's contact shadow, not a pale frame */; ctx.fillRect(S(x0), S(y0), S(x1 - x0), S(y1 - y0)); ctx.restore(); }
    { const hgt = 4 + Math.floor(rr() * 5); shG.save(); /* Round 431 (owner: "make sure buildings dont drop shadows on other buildings"): the shadow falls only on open ground, never on another lot */ shG.beginPath(); shG.rect(0, 0, S(800), S(500)); for (const o of lots) if (o !== l && o.use !== 'plaza') shG.rect(S(o.r[0]), S(o.r[1]), S(o.r[2] - o.r[0]), S(o.r[3] - o.r[1])); shG.clip('evenodd'); shG.shadowColor = 'rgba(0,0,0,.5)'; shG.shadowBlur = S(7); /* Round 447: a soft-edged shadow, and a faint dark halo where the building meets the ground */ shG.fillStyle = 'rgba(0,0,0,.6)'; shG.fillRect(S(bx[0] + 4 + hgt * 2.2), S(bx[1] + 4 + hgt * 1.2), S(bw), S(bh)); shG.shadowBlur = S(10); shG.fillStyle = 'rgba(0,0,0,.25)'; shG.fillRect(S(bx[0]), S(bx[1]), S(bw), S(bh)); shG.restore(); } // drop shadow
    // Round 400 (owner: "could the buildings be not quite directly over the top? ... maybe 10 degrees?"): seen tilted by
    // GEN.tilt degrees, a building shows its south wall, sin(tilt) of its height, drawn inside its own lot under the roof.
    // Round 401: the tall shopfronts face a street to the south; a building with its street behind it (north) is kept low.
    const ruin = cityIsRuin(l); // Round 424: a destroyed building (both ruin slots have art)
    // Round 439: each quarter's own walls, roofs and street floors (CITY_DISTRICT_ART), where it has art; a quarter with fewer
    // than three pictures for a part (roof, wall, street floor) uses the general ones on about half its buildings
    const district = l.district || roomDistrict, SL = cityLotSlots({ ...l, district }), dRoof = SL.roof, home = SL.home; // Round 436: the homes quarter: 3-4 floors, no shops or signs
    // Round 445: the street side and the quarter come from the city's plan (l.south, l.district), the same in every room a
    // building reaches into; its storeys from cityLotFloors (three at least, 42 to 50px each)
    // =====================================================================
    // Round 491 (owner: "our building generation algorithm is complete junk ... find a new technique"): massing, after
    // CityEngine-style shape grammars. A lot is split into volumes at different heights before anything is drawn: one block,
    // a podium with a tower set back on it, a setback (the upper floors stepped back from the street), two wings side by side
    // at different heights, or an L (a low front wing and a tall back wing). Seen tilted, a volume with ground footprint
    // f and height z shows its roof f shifted up by z and its south wall from f's south edge up by z; volumes are drawn from
    // the back, a tower after the podium it stands on, so nearer parts cover farther ones. Everything stays inside the lot,
    // so placement, overlap rules and walk masks are as before. A prototype (GEN.massing), with the art already in the game.
    // =====================================================================
    { const sp = cityLotSprite(l), art = sp && imgs[cityArtPath(sp.slot, sp.n)]; // Round 496: a whole building where one fits, never distorted
      if (art && art.naturalWidth) { ctx.drawImage(art, S((bx[0] + bx[2]) / 2 - sp.w / 2), S(bx[3] - sp.h), S(sp.w), S(sp.h)); continue; } }
    if (GEN.massing && !l.mall && !ruin && bw >= 70 && bh >= 120) {
      // how far a part may rise over the lot behind it: only over another building (never a street, yard or park), in 25px rows
      const overAt = (xa, xb) => { let k = 0; for (; k < GEN_MASS_OVER / 25; k++) { const y = l.r[1] + oy - 12 - k * 25; let ok = true;
          for (let x = xa + ox + 6; x <= xb + ox - 6; x += 20) if (!wl.lotsPx.some(o => o !== l && o.use === 'roof' && !o.mall && x >= o.r[0] && x < o.r[2] && y >= o.r[1] + 8 && y < o.r[3])) { ok = false; break; } if (!ok) break; } return k * 25; };
      const X0 = bx[0], Y0 = bx[1], X1 = bx[2], Y1 = bx[3], D = Y1 - Y0, ST = GEN.massStorey || 46, southSt2 = !!l.south;
      const maxZ = (minRoof, front) => Math.max(ST, D - minRoof - front); // a volume's height with at least minRoof of roof showing
      const fl = z => Math.max(1, Math.round(z / ST)), zOf = f => f * ST;
      const kinds = bw >= 110 && D >= 170 ? ['tower', 'tower', 'tower', 'setback', 'wings', 'L'] : bw >= 110 ? ['wings', 'wings', 'setback', 'block'] : D >= 170 ? ['setback', 'tower', 'block'] : ['block', 'setback'];
      const kind = kinds[Math.floor(rr() * kinds.length)], vols = [];
      const LF2 = cityLotFloors(l, home ? 3 + Math.floor(rr() * 2) : 4 + Math.floor(rr() * 3) + (district === 'tech' ? 1 : 0)), base = Math.max(GEN.floorRange ? 1 : 2, Math.min(LF2.floors, fl(maxZ(50, 0)))); // the building's own height (cityLotFloors), as before
      if (kind === 'block') { const f = base; vols.push({ x0: X0, x1: X1, y1: Y1, z0: 0, z1: zOf(f), ground: true }); }
      else if (kind === 'tower' || kind === 'setback') { // a podium the whole lot, and a taller part on it, set back from the street
        const zp = zOf(kind === 'tower' ? 1 + Math.floor(rr() * 2) : Math.max(1, base - 2)), d = 14 + Math.floor(rr() * 18);
        const tw = kind === 'setback' ? bw - 16 : Math.max(60, bw * (0.42 + rr() * 0.28)), tx0 = kind === 'setback' ? X0 + 8 : X0 + 8 + rr() * (bw - 16 - tw), over = kind === 'tower' ? overAt(tx0, tx0 + tw) : 0;
        const zt = Math.min(maxZ(64, d) + over, zOf(base + (kind === 'tower' ? 2 + Math.floor(rr() * 4) : 1 + Math.floor(rr() * 2))));
        vols.push({ x0: X0, x1: X1, y1: Y1, z0: 0, z1: zp, ground: true });
        if (zt < zp + ST) vols[vols.length - 1].z1 = zOf(base); // (no room for the upper part: an ordinary block)
        else vols.push({ x0: tx0, x1: tx0 + tw, y1: Y1 - d, z0: zp, z1: zt, upper: true, back: kind === 'tower' ? 10 + Math.floor(rr() * 14) : 0, over: Math.max(0, zt - maxZ(64, d)) }); }
      else if (kind === 'wings') { const m = X0 + bw * (0.35 + rr() * 0.3), za = zOf(Math.max(2, base - 1 - Math.floor(rr() * 2))), zb = Math.min(maxZ(46, 0), zOf(base + Math.floor(rr() * 2)));
        const tallLeft = rr() < 0.5; vols.push({ x0: X0, x1: m, y1: Y1, z0: 0, z1: tallLeft ? zb : za, ground: true }, { x0: m, x1: X1, y1: Y1, z0: 0, z1: tallLeft ? za : zb, ground: true }); }
      else if (kind === 'L') { const zf = zOf(Math.max(1, base - 2)), ym = Y1 - (50 + rr() * 30), w2 = bw * (0.45 + rr() * 0.25), left = rr() < 0.5, bx0 = left ? X0 : X1 - w2;
        const zb = Math.min(ym - Y0 - 46, zf + zOf(2 + Math.floor(rr() * 3)));
        if (zb > zf) vols.push({ x0: bx0, x1: bx0 + w2, y1: ym, z0: 0, z1: zb, ground: false, back: true }); vols.push({ x0: X0, x1: X1, y1: Y1, z0: 0, z1: zf, ground: true }); }
      // draw: back to front (south edge), a part standing on another after it
      vols.sort((a, b) => (a.y1 - b.y1) || (a.z0 - b.z0));
      let biggest = null;
      vols.forEach((v, vi) => { const w = v.x1 - v.x0, roofY0 = Y0 + (v.over ? 0 : (v.back || 0)) - (v.over || 0), roofY1 = v.y1 - v.z1, rh = roofY1 - roofY0; if (w < 20 || rh < 10) return;
        const col = ROOF[Math.floor(rr() * ROOF.length)], roofList = A(dRoof), roofArt = roofList ? roofList[((l.roofN || 0) + vi) % roofList.length] : null; ra();
        ctx.save(); ctx.beginPath(); ctx.rect(S(v.x0), S(roofY0), S(w), S(rh)); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(S(v.x0), S(roofY0), S(w), S(rh));
        if (roofArt) tile(roofArt, v.x0, roofY0, w, rh, 160); if (v.upper) { ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(S(v.x0), S(roofY0), S(w), S(rh)); } ctx.restore();
        { const P = 4; ctx.save(); for (let i = 0; i < 6; i++) { ctx.strokeStyle = 'rgba(0,0,0,' + (0.3 - i * 0.05) + ')'; ctx.lineWidth = S(2); ctx.strokeRect(S(v.x0 + P + 1 + i * 1.6), S(roofY0 + P + 1 + i * 1.6), S(w - 2 * (P + 1 + i * 1.6)), S(rh - 2 * (P + 1 + i * 1.6))); }
          ctx.strokeStyle = '#4b525c'; ctx.lineWidth = S(P); ctx.strokeRect(S(v.x0 + P / 2), S(roofY0 + P / 2), S(w - P), S(rh - P)); ctx.strokeStyle = 'rgba(205,214,226,.25)'; ctx.lineWidth = S(1); ctx.strokeRect(S(v.x0 + 1), S(roofY0 + 1), S(w - 2), S(rh - 2)); ctx.restore(); }
        if (roofArt && CITY_ROOF_KIT[nameOf.get(roofArt)] && (!biggest || w * rh > biggest.a)) biggest = { a: w * rh, q: [v.x0, roofY0, v.x1, roofY1], roofArt };
        // the south wall, floor by floor, from the top of the wall down
        const wy0 = v.y1 - v.z1, wy1 = v.y1 - v.z0, nf = Math.max(1, Math.round((wy1 - wy0) / ST)), rowH = (wy1 - wy0) / nf;
        const wallList = A(SL.wall), wallArt = wallList ? wallList[((l.wallN || 0) + (v.upper ? 1 : 0)) % wallList.length] : null, isDoor = a => !!a && CITY_DOOR_WALLS.includes(nameOf.get(a));
        const noDoor = [...(wallList || []), ...(A('wall') || [])].filter(a => !isDoor(a)), doorWall = home && (wallList || []).find(isDoor);
        ctx.save(); ctx.fillStyle = '#2a2e37'; ctx.fillRect(S(v.x0), S(wy0), S(w), S(wy1 - wy0));
        let prevG = null; const shop = v.ground && southSt2 && !home && v.y1 === Y1 && nf > 1;
        for (let f = 0; f < nf; f++) { const fy = wy0 + f * rowH, groundRow = v.ground && f === nf - 1;
          if (groundRow && shop) { const sa = pick(SL.shop, ra); if (sa && fitRow(sa, v.x0, fy, w, rowH, rr) === null) { fitRow.force = true; fitRow(sa, v.x0, fy, w, rowH, rr); fitRow.force = false; } continue; }
          const art = groundRow && doorWall ? doorWall : (isDoor(wallArt) ? noDoor[0] : wallArt); if (!art) continue;
          let g = fitRow(art, v.x0, fy, w, rowH, rr, prevG); if (g === null) { fitRow.force = true; g = fitRow(art, v.x0, fy, w, rowH, rr, null); fitRow.force = false; } prevG = g;
          ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(S(v.x0), S(fy + rowH - 1.5), S(w), S(1.5)); }
        ctx.fillStyle = 'rgba(190,198,210,.35)'; ctx.fillRect(S(v.x0 - 1), S(wy0), S(w + 2), S(2.5)); // the cornice at the wall's top
        if (v.upper) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(S(v.x0), S(wy0), S(w), S(wy1 - wy0)); } // (a part set back reads as further away)
        ctx.restore();
        ctx.save(); ctx.strokeStyle = '#000'; ctx.lineWidth = S(1); ctx.strokeRect(S(v.x0 + 0.5), S(roofY0 + 0.5), S(w - 1), S(wy1 - roofY0 - 1)); ctx.restore(); });
      if (biggest) { const [qx0, qy0, qx1, qy1] = biggest.q, w = qx1 - qx0, h = qy1 - qy0, n = 1 + Math.floor(rr() * 3), placed = [];
        for (let i = 0; i < n * 3 && placed.length < n; i++) { const kind2 = Math.floor(rr() * 7), slot = ['prop-ac', 'prop-vent', 'prop-tank', 'prop-stairs', 'prop-solar', 'prop-skylight', 'prop-heater'][kind2];
          const ok = (CITY_ROOF_KIT[nameOf.get(biggest.roofArt)] || []).includes(slot), art = ok ? pick(slot, ra) : (ra(), null), L = [36, 28, 50, 56, 64, 44, 40][kind2]; if (!art) continue;
          const k3 = L / Math.max(art.width, art.height), iw = art.width * k3, ih = art.height * k3, EM = 24; if (w < iw + 2 * EM || h < ih + 2 * EM) continue;
          const ix = qx0 + EM + rr() * (w - 2 * EM - iw), iy = qy0 + EM + rr() * (h - 2 * EM - ih); if (placed.some(p => ix < p[2] + 10 && ix + iw > p[0] - 10 && iy < p[3] + 10 && iy + ih > p[1] - 10)) continue;
          placed.push([ix, iy, ix + iw, iy + ih]); ctx.drawImage(art, S(ix), S(iy), S(iw), S(ih)); } }
      continue; }
    let blade = false; const southSt = !!l.south, floors0 = l.mall ? 3 : home ? 3 + Math.floor(rr() * 2) : (southSt ? 4 + Math.floor(rr() * 4) : 4 + Math.floor(rr() * 2)) + (district === 'tech' ? 1 : 0), LF = cityLotFloors(l, floors0), floors = LF.floors, dz = LF.dz, wallTop = bx[3] - dz;
    const rb = [bx[0], bx[1], bx[2], wallTop]; bx[3] = wallTop; const bh0 = bh;
    // a roof, sometimes in two parts of different heights
    const parts = l.mall ? [bx] /* Round 450: the mall is one roof */ : bw > 140 && rr() < 0.5 ? (() => { const m = bx[0] + bw * (0.35 + rr() * 0.3); return [[bx[0], bx[1], m, bx[3]], [m, bx[1], bx[2], bx[3]]]; })() : bh > 140 && rr() < 0.5 ? (() => { const m = bx[1] + bh * (0.35 + rr() * 0.3); return [[bx[0], bx[1], bx[2], m], [bx[0], m, bx[2], bx[3]]]; })() : [bx];
    parts.forEach((q, pi) => { const w = q[2] - q[0], h = q[3] - q[1], col = ROOF[Math.floor(rr() * ROOF.length)];
      ctx.save(); ctx.beginPath(); ctx.rect(S(q[0]), S(q[1]), S(w), S(h)); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(S(q[0]), S(q[1]), S(w), S(h));
      const roofList = A(dRoof), roofArt = roofList ? roofList[((l.roofN || 0) + pi) % roofList.length] : null; ra(); /* Round 445: the lot's own number (no neighbour has it); the second part takes the next */ if (roofArt) { tile(roofArt, q[0], q[1], w, h, 160); ctx.globalAlpha = 0.22; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = col; ctx.fillRect(S(q[0]), S(q[1]), S(w), S(h)); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      if (pi) { ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(S(q[0]), S(q[1]), S(w), S(h)); }
      ctx.restore();
      { ctx.save(); const P = 4; // Round 426: a thinner parapet (was 6). Round 414: a raised parapet: a lit top, a dark inner face, a shadow falling onto the roof
        for (let i = 0; i < 8; i++) { ctx.strokeStyle = 'rgba(0,0,0,' + (0.32 - i * 0.04) + ')'; ctx.lineWidth = S(2); ctx.strokeRect(S(q[0] + P + 1 + i * 1.6), S(q[1] + P + 1 + i * 1.6), S(w - 2 * (P + 1 + i * 1.6)), S(h - 2 * (P + 1 + i * 1.6))); }
        ctx.strokeStyle = '#4b525c'; ctx.lineWidth = S(P); ctx.strokeRect(S(q[0] + P / 2), S(q[1] + P / 2), S(w - P), S(h - P));
        ctx.strokeStyle = 'rgba(205,214,226,.22)'; ctx.lineWidth = S(1); ctx.strokeRect(S(q[0] + 1), S(q[1] + 1), S(w - 2), S(h - 2));
        ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = S(1.2); ctx.strokeRect(S(q[0] + P), S(q[1] + P), S(w - 2 * P), S(h - 2 * P)); ctx.restore(); }
      /* Round 426: the second dark line inside the parapet is gone */
      // Round 439 (owner: "the destroyed building roofs don't look good ... maybe a roof with a large hole or something but not
      // rubble"): a ruin keeps an ordinary roof and parapet, with a hole (props/roof-hole/) in its largest part; no rooftop kit
      if (ruin) { const ho = (pi === 0 || parts.length > 1 && rr() < 0.5) && pick('roof-hole', ra); if (ho && CITY_ROOF_KIT[nameOf.get(roofArt)]) { const k = Math.min((w - 48) / ho.width, (h - 48) / ho.height) * (0.85 + rr() * 0.12), dw = ho.width * k, dh = ho.height * k; // Round 475 (owner: "a rule not to place objects on roofs that dont fit"): a hole too only on a plain roof, 24px clear of every edge (as rooftop kit)
          const hx = q[0] + 24 + rr() * (w - 48 - dw), hy = q[1] + 24 + rr() * (h - 48 - dh); if (dw > 30 && dh > 30 && hx >= 0 && hy >= 0 && hx + dw <= 800 && hy + dh <= 500) ctx.drawImage(ho, S(hx), S(hy), S(dw), S(dh)); } return; } // Round 479 (owner: "roof of this building has a cut off graphic"): a hole only where the whole of it lies inside the room (one drawn across a room's edge could show cut)
      // rooftop clutter
      const items = l.mall ? Math.round(w * h / 12000) : 2 + Math.floor(rr() * 4), placed = [];
      // Round 416 (owner: "some rooftop objects being too small, others being too big"): each kind has one size, the
      // longer side of its picture (Round 425: 1.4x these: an air unit 36, a vent 28, a tank 50, a stair hut 56, solar 64, a skylight 44; before: an air unit 26, a vent 20, a tank 36, a stair hut 40,
      // solar panels 46, a skylight 32), and its box follows the picture's own shape; it used to be squeezed into a fixed box.
      for (let i = 0; i < items * 3 && placed.length < items; i++) { const kind = Math.floor(rr() * 7), slot = ['prop-ac', 'prop-vent', 'prop-tank', 'prop-stairs', 'prop-solar', 'prop-skylight', 'prop-heater'][kind], kitOk = !!roofArt && (CITY_ROOF_KIT[nameOf.get(roofArt)] || []).includes(slot), propArt = kitOk ? pick(slot, ra) : (ra(), null), L = [36, 28, 50, 56, 64, 44, 40][kind]; /* Round 438: water heaters */ /* Round 425: 1.4x, with the taller storeys */
        let iw = 0, ih = 0; if (propArt) { const k3 = L / Math.max(propArt.width, propArt.height); iw = propArt.width * k3; ih = propArt.height * k3; }
        if (!propArt) continue; const EM = 24; /* Round 462 (owner: "should also not touch the roof edges"): clear of the parapet, its shadow and a front sign by a few px more */ /* Round 442 (owner: "rooftop objects are never touching the edge of the roofs"): clear of the parapet (4px) and its inner shadow (to ~17px) */ const ix = q[0] + EM + rr() * (w - 2 * EM - iw), iy = q[1] + EM + rr() * (h - 2 * EM - ih);
        if (w < iw + 2 * EM || h < ih + 2 * EM || placed.some(p => ix < p[2] + 10 && ix + iw > p[0] - 10 && iy < p[3] + 10 && iy + ih > p[1] - 10)) continue; placed.push([ix, iy, ix + iw, iy + ih]);
        if (propArt) ctx.drawImage(propArt, S(ix), S(iy), S(iw), S(ih)); } }); // its box is its picture: never over a neighbour; no picture, nothing drawn
    if (dz > 3) { const wall = ctx.createLinearGradient(0, S(wallTop), 0, S(wallTop + dz)); wall.addColorStop(0, '#3a3f4a'); wall.addColorStop(1, '#1c1f27');
      ctx.save(); ctx.fillStyle = wall; ctx.fillRect(S(bx[0]), S(wallTop), S(bw), S(dz)); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(S(bx[0]), S(wallTop), S(bw), S(1.5));
      const rowH = dz / floors, shopF = southSt && floors > 1 && !ruin && !home ? floors - 1 : -1;
      const wallList = A(SL.wall), wallArt = wallList ? wallList[(l.wallN || 0) % wallList.length] : null, shopArt = pick(SL.shop, ra);
      // Round 414 (owner: "our buildings have too many identical floors"): the wall is laid floor by floor, each floor its
      // own sideways shift and its own light (some floors dark), a ledge under each floor, a cornice at the top, and on a
      // third of buildings the upper floors in a second material.
      if (wallArt) { const upper = rr() < 0.33 ? pick(SL.wall, ra) : wallArt, split = 1 + Math.floor(rr() * Math.max(1, floors - 2));
        // Round 459 (owner: "buildings should only use a sprite with a door on the 1st floor"): a wall picture with doors in
        // it (CITY_DOOR_WALLS) is laid only as a building's ground floor; an upper floor that would get one takes a doorless
        // wall of the same list (else the city's general walls); a home shows its door wall at street level where it has one
        const isDoor = a => !!a && CITY_DOOR_WALLS.includes(nameOf.get(a)), noDoor = [...(wallList || []), ...(A('wall') || [])].filter(a => !isDoor(a)),
          plain = a => isDoor(a) ? (noDoor.find(b => b === wallArt) || noDoor[(l.wallN || 0) % Math.max(1, noDoor.length)] || null) : a,
          doorWall = home && (wallList || []).find(isDoor);
        let prevG = null, prevArt = null;
        for (let f = 0; f < floors; f++) { if (f === shopF) continue; const fy = wallTop + f * rowH, ground = f === floors - 1;
          const art = ground ? (doorWall || (f < split ? upper : wallArt)) : plain(f < split ? upper : wallArt); if (!art) continue;
          // Round 459 (owner: "any windows that cant be properly cut to fit can be removed and replaced"): a picture that can't
          // start and end between windows on this wall gives way to the next one of the list that can (the last resort cuts)
          let g = fitRow(art, bx[0], fy, bw, rowH, rr, art === prevArt ? prevG : null), used = art;
          if (g === null) for (const alt of [...noDoor.filter(a => a !== art), null]) { if (!alt) { fitRow.force = true; g = fitRow(art, bx[0], fy, bw, rowH, rr, null); fitRow.force = false; break; } g = fitRow(alt, bx[0], fy, bw, rowH, rr, null); if (g !== null) { used = alt; break; } }
          prevG = g; prevArt = used;
          const shade = rr(); if (shade < 0.3) { ctx.fillStyle = 'rgba(4,6,12,' + (0.25 + shade) + ')'; ctx.fillRect(S(bx[0]), S(fy), S(bw), S(rowH)); }
          ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(S(bx[0]), S(fy + rowH - 1.5), S(bw), S(1.5)); ctx.fillStyle = 'rgba(170,178,190,.22)'; ctx.fillRect(S(bx[0]), S(fy + rowH), S(bw), S(1)); }
        ctx.fillStyle = 'rgba(190,198,210,.35)'; ctx.fillRect(S(bx[0] - 1), S(wallTop), S(bw + 2), S(2.5)); }
      if (shopF >= 0) { // Round 401 (owner: 30 degrees): a shopfront at street level: a lit window band, doors, an awning
        const y0 = wallTop + shopF * rowH, col = NEON[Math.floor(rr() * NEON.length)];
        if (shopArt && fitRow(shopArt, bx[0], y0, bw, rowH, rr) === null) { const alts = [...(A(SL.shop) || []), ...(A('shop') || [])].filter(a => a !== shopArt); let done = false; for (const a of alts) if (fitRow(a, bx[0], y0, bw, rowH, rr) !== null) { done = true; break; } if (!done) { fitRow.force = true; fitRow(shopArt, bx[0], y0, bw, rowH, rr); fitRow.force = false; } }
        if (floors >= 3 && !l.mall && rr() < 0.75) { blade = true; // a blade sign down the upper floors
          const bxp = rr() < 0.5 ? bx[0] + 10 : bx[2] - 22, bt = wallTop + rowH * 0.3, bl = y0 - bt - 4, nc = NEON[Math.floor(rr() * NEON.length)];
          // Round 420 (owner: "remove all placeholder graphics"; "never stretch graphics"): only the sign's own picture, at its own
          // proportions, as large as fits down the upper floors and 18px wide; no drawn stand-in
          const vArt = pick('sign-v', ra); if (vArt) { const k2 = Math.min(bl / vArt.height, 26 / vArt.width), dw = vArt.width * k2, dh = vArt.height * k2; ctx.drawImage(vArt, S(bxp + 6 - dw / 2), S(bt + (bl - dh) / 2), S(dw), S(dh)); } else blade = false; } }
      ctx.restore(); }
    void bh0;
    // a neon sign on the street side
    // Round 407 (owner: "billboards should only be placed on the front side of buildings never the back side ... and neon
    // signs"): a sign only on a building whose street is in front (south): a board along the front roof edge, unless the
    // front wall already carries a blade sign. Never on a back or side wall.
    if (l.mall) { const list = A('sign-h'); // Round 450: the mall's front carries a row of signs, evenly spaced, each a different one while they last
      if (list) for (let sx = bx[0] + 40, i = Math.floor(rr() * list.length); sx + 60 < bx[2]; sx += 150, i++) { const hArt = list[i % list.length], k2 = 23 / hArt.height, dw = Math.min(110, hArt.width * k2), dh = dw / hArt.width * hArt.height; if (sx + dw < bx[2] - 20) ctx.drawImage(hArt, S(sx), S(bx[3] - dh / 2 - 2), S(dw), S(dh)); } }
    else if (southSt && !blade && !ruin && !home && rr() < 0.7) { const hArt = pick('sign-h', ra); // the sign's own picture at its own proportions, up to 16px tall, centred on the front roof edge
      if (hArt) { const k2 = Math.min(23 / hArt.height, (bw - 24) / hArt.width), dw = hArt.width * k2, dh = hArt.height * k2, sx = bx[0] + 12 + rr() * Math.max(0, bw - 24 - dw);
        if (dw > 30) ctx.drawImage(hArt, S(sx), S(bx[3] - dh / 2 - 2), S(dw), S(dh)); } }
    // Round 470 (owner: "can we add a 1px black border to all buildings as well?"): round the whole building, roof and front wall
    ctx.save(); ctx.strokeStyle = '#000'; ctx.lineWidth = S(1); ctx.strokeRect(S(bx[0] + 0.5), S(bx[1] + 0.5), S(bw - 1), S(bh0 - 1)); ctx.restore(); }
  // Round 512 (owner: "any way to fix this edge issue that occurs when edges meet"): a yard or park beside a street painted its
  // ground over the inner half of the street's kerb, so the kerb looked cut off and a dark square showed where the yard's
  // railing began. The kerbs are stamped again over yard and park ground (only there), before the rims, so the kerb runs on
  // whole and the railing's open end meets its inner face (Round 471).
  if (cityKerbLayer) { ctx.save(); ctx.beginPath(); let any = false;
    for (const l of lots) if (l.use === 'park' || l.use === 'yard' || l.use === 'parkpic' || (l.use === 'roof' && cityIsYard(l))) { ctx.rect(S(l.r[0] - 1), S(l.r[1] - 1), S(l.r[2] - l.r[0] + 2), S(l.r[3] - l.r[1] + 2)); any = true; }
    if (any) { ctx.clip(); ctx.drawImage(cityKerbLayer, 0, 0); } ctx.restore(); }
  for (const f of rimQueue) f(); // Round 480: the yard and park rims, over all the ground
  { // Round 467: the shadows fall only on walkable ground: never on a building (its own included), another lot, or an edge
    shG.save(); shG.globalCompositeOperation = 'destination-out'; shG.fillStyle = '#000';
    for (const l of lots) { const I2 = l.use === 'roof' ? 8 : 0; if (l.use !== 'plaza') shG.fillRect(S(l.r[0] + I2), S(l.r[1] + I2), S(l.r[2] - l.r[0] - 2 * I2), S(l.r[3] - l.r[1] - 2 * I2)); }
    if (cityEdgeMask) shG.drawImage(cityEdgeMask, 0, 0); shG.restore(); if (!GEN.noShadows) ctx.drawImage(shL, 0, 0); } // Round 468: off (GEN.noShadows)
  // Round 410: cars last, so no lot, park or border is ever drawn over one
  // parked cars along the main streets (where they stand comes from cityParkedCars, which the walk mask reads too)
  for (const c of cityParkedCars(seed, plan)) { const { px, py, hz, col } = c, w = hz ? 46 : 22, h = hz ? 22 : 46, cars = A('car');
    if (cars) { const carArt = cars[Math.floor(c.artR * cars.length)], L2 = 61, T2 = L2 * carArt.height / carArt.width; /* Round 425: 56 -> 72; Round 442 (owner: "reduce car size 15%"): 61 */ // painted at the 3/4 angle, so stood upright; half face the other way
      ctx.save(); ctx.translate(S(px), S(py)); if (c.flip) ctx.scale(-1, 1); ctx.drawImage(carArt, S(-L2 / 2), S(-T2 * 0.6), S(L2), S(T2)); ctx.restore(); } } // no picture, no car drawn
  // Round 424: street lights, traffic lights and traffic signs, stood upright on their post's foot, nearest last
  for (const f of cityFurnitureNear(seed, plan)) { const l = A(f.slot), own = f.slot === 'clutter' && f.n && imgs[cityArtPath('clutter', f.n)], art = own && own.naturalWidth ? own : l && l[Math.floor(f.artR * l.length)]; if (!art) continue; /* (Round 843: clutter draws the picture it was placed and measured as, f.n: it drew one picked again by artR, so Round 824's one-of-each rule and the measured box didn't reach the screen) */ const dh = f.h, dw = art.width * dh / art.height; if (f.foreign && (f.x + dw / 2 < 0 || f.x - dw / 2 > 800 || f.y < 0 || f.y - dh > 500)) continue; // Round 489: and the neighbours' that stand over the edge
    ctx.save(); ctx.translate(S(f.x), S(f.y)); if (f.flip) ctx.scale(-1, 1); ctx.drawImage(art, S(-dw / 2), S(-dh), S(dw), S(dh)); ctx.restore(); }
}
function chronoDistrict(seed, key) {
  const [cx, cy] = GEN.world(key), a = chronoNoise(seed, 'district', cx, cy, 1.9), b = chronoNoise(seed, 'district2', cx, cy, 1.9), n = GEN.districtNames;
  return a > 0.5 ? (b > 0.5 ? n[0] : n[1]) : (b > 0.5 ? n[2] : n[3]);
}
function chronoSceneryNames() { const out = new Set(); for (const t of [...Object.values(GEN.districts), ...Object.values(GEN.landmarks), GEN.clutter]) for (const n of Object.keys(t)) out.add(n); for (const k of Object.keys(GEN.furniture)) out.add((GEN.rename && GEN.rename[k]) || k); return [...out]; }
function chronoRoomProps(seed, plan) {
  if (plan.props) return plan.props;
  const rnd = chronoRng(seed + ':props:' + plan.key), out = [], yards = [], terrain = chronoTerrain(seed, plan.key), district = chronoDistrict(seed, plan.key);
  const F = plan.floor, C = FG_CELL;
  // How far each 25px cell is from the nearest road or square, in cells (a breadth-first sweep).
  const dist = new Int16Array(FG_COLS * FG_ROWS).fill(-1), q = [];
  for (let i = 0; i < F.length; i++) if (F[i]) { dist[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % FG_COLS, y = (i - x) / FG_COLS;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= FG_COLS || ny >= FG_ROWS) continue; const n = ny * FG_COLS + nx; if (dist[n] < 0) { dist[n] = dist[i] + 1; q.push(n); } } }
  // Round 394 (owner: "buildings should probably be around 3 times bigger"): a theme with `span` lets a building's picture
  // run past the room's east and north edges into the next room (its foot stays in its own room). Those rooms see it,
  // keep clear of it and draw their part: a room takes in the buildings of its west, south and south-west neighbours.
  const [RX, RY] = GEN.world(plan.key), nb = (dx, dy) => GEN.span ? GEN.span(RX + dx, RY + dy, seed) : null;
  if (GEN.span && !GEN.worldLots) for (const [dx, dy] of [[-1, 0], [0, 1], [-1, 1]]) { const np = nb(dx, dy); if (!np) continue;
    for (const p of chronoRoomProps(seed, np)) { if (p.foreign || (p.kind !== 'building' && p.kind !== 'landmark')) continue;
      const box = [p.box[0] + dx * 800, p.box[1] + dy * 500, p.box[2] + dx * 800, p.box[3] + dy * 500];
      if (box[2] > 0 && box[0] < 800 && box[3] > 0 && box[1] < 500) out.push({ ...p, x: p.x + dx * 800, y: p.y + dy * 500, box, foreign: true }); } }
  // and no building one of the eight rooms around it uses: rooms are made in order (south rows first, west to east), so
  // each room checks the four neighbours made before it (west, south-west, south, south-east), which covers every pair.
  // Round 396: with big buildings that is too few names, so it is by distance instead: no building within REPEAT_GAP px of
  // the same one in those four rooms (measured across the seam), as well as never twice in a room.
  const nearUse = []; if (GEN.span && !GEN.worldLots) for (const [dx, dy] of [[-1, 0], [-1, 1], [0, 1], [1, 1]]) { const np = nb(dx, dy); if (np) for (const p of chronoRoomProps(seed, np)) if (!p.foreign && (p.kind === 'building' || p.kind === 'landmark')) nearUse.push([p.name, p.x + dx * 800, p.y + dy * 500]); }
  const REPEAT_GAP = 400, banned = { has: () => false }, tooNear = (name, x, y) => nearUse.some(([n, ux, uy]) => n === name && Math.hypot(ux - x, uy - y) < REPEAT_GAP);
  const cellOf = (which, cx, cy) => { const arr = q => which === 1 ? q.main || q.floor : which === 2 ? q.street || q.floor : q.floor;
    if (cx >= 0 && cy >= 0 && cx < FG_COLS && cy < FG_ROWS) return arr(plan)[cy * FG_COLS + cx];
    const dx = Math.floor(cx / FG_COLS), dy = Math.floor(cy / FG_ROWS), np = nb(dx, dy); return np ? arr(np)[(cy - dy * FG_ROWS) * FG_COLS + (cx - dx * FG_COLS)] : 1; };
  const floorAt = (cx, cy) => cellOf(0, cx, cy);
  const streetIn = (x0, y0, x1, y1) => { for (let cy = Math.floor(y0 / C); cy <= Math.floor(y1 / C); cy++) for (let cx = Math.floor(x0 / C); cx <= Math.floor(x1 / C); cx++) if (cellOf(2, cx, cy)) return true; return false; };
  // Round 396: main roads (with their pavement) keep big pieces BIG_CLEAR away; an alley only ALLEY_CLEAR.
  const mainIn = (x0, y0, x1, y1) => { for (let cy = Math.floor(y0 / C); cy <= Math.floor(y1 / C); cy++) for (let cx = Math.floor(x0 / C); cx <= Math.floor(x1 / C); cx++) if (cellOf(1, cx, cy)) return true; return false; };
  const floorIn = GEN.span ? (x0, y0, x1, y1) => { for (let cy = Math.floor(y0 / C); cy <= Math.floor(y1 / C); cy++) for (let cx = Math.floor(x0 / C); cx <= Math.floor(x1 / C); cx++) if (floorAt(cx, cy)) return true; return false; }
    : (x0, y0, x1, y1) => { for (let cy = Math.max(0, Math.floor(y0 / C)); cy <= Math.min(FG_ROWS - 1, Math.floor(y1 / C)); cy++) for (let cx = Math.max(0, Math.floor(x0 / C)); cx <= Math.min(FG_COLS - 1, Math.floor(x1 / C)); cx++) if (F[cy * FG_COLS + cx]) return true; return false; };
  const chasmIn = (x0, y0, x1, y1) => { for (let cy = Math.floor(y0 / CG_CELL); cy <= Math.floor(y1 / CG_CELL); cy++) for (let cx = Math.floor(x0 / CG_CELL); cx <= Math.floor(x1 / CG_CELL); cx++) if (terrain.chasm(cx, cy)) return true; return false; };
  const isFloor = (x, y) => x >= 0 && y >= 0 && x < 800 && y < 500 && F[Math.floor(y / C) * FG_COLS + Math.floor(x / C)] === 1;
  // A picture with its foot at (x, y): its whole box clear of roads (the hero walks there), its base clear of chasms, inside the room, and clear of the others.
  // Round 391 (owner: "set up clear rules that position buildings only on certain terrain, curb tiles should only hold
  // small objects like street lamps and benches"). Placement rules by kind:
  //   - roads and squares: nothing (the hero walks there);
  //   - pavement (a theme's strip along the roads, GEN.pavement px wide): street furniture only (lamps, benches, bollards);
  //   - open ground beyond the pavement: buildings, landmarks and clutter; never a chasm or water hole.
  // `clear` is how far a piece's whole picture keeps from roads and squares: past the pavement for big pieces.
  // Owner: "no buildings should overlap a curb": big pieces keep past the pavement and its 9px kerb border, with a margin.
  // Round 399: with no kerb or pavement drawn (`blend`), buildings stand close to the road, as on a real street.
  const PAVE = GEN.blend ? 0 : GEN.pavement || 0, BIG_CLEAR = GEN.blend ? 18 : PAVE ? PAVE + 18 : 9, ALLEY_CLEAR = GEN.blend ? 16 : (GEN.alleyPave || 0) + 14;
  const fits = (x, y, w, h, gap, clear = BIG_CLEAR) => {
    const box = [x - w / 2 + 4, y - h + 6, x + w / 2 - 4, y - 1];
    if (GEN.span ? (box[0] < 4 || box[3] > 496 || x >= 796 || box[2] > 1590 || box[1] < -490) : (box[0] < 4 || box[1] < 4 || box[2] > 796 || box[3] > 496)) return null;
    const ac = Math.min(clear, ALLEY_CLEAR);
    if ((plan.main && GEN.span ? floorIn(box[0] - 6, box[1] - 6, box[2] + 6, box[3] + 6) || streetIn(box[0] - ac, box[1] - ac, box[2] + ac, box[3] + ac) || mainIn(box[0] - clear, box[1] - clear, box[2] + clear, box[3] + clear) : floorIn(box[0] - clear, box[1] - clear, box[2] + clear, box[3] + clear)) || chasmIn(box[0], y - h * 0.4, box[2], y - 1)) return null;
    if (out.some(p => box[0] < p.box[2] + gap && box[2] > p.box[0] - gap && box[1] < p.box[3] + gap && box[3] > p.box[1] - gap)) return null;
    return box;
  };
  // Owner: "non building objects such as lamps benches barriers should never be grouped, keep them far apart, never 2 or 3
  // next to each other". Every small piece (furniture and clutter) stands SMALL_GAP px from every other small piece.
  const SMALL = { lamp: 1, bench: 1, bollard: 1, clutter: 1 }, SMALL_GAP = 165;
  // Round 393 (owner: "i'm seeing buildings of the same type side by side ... shouldn't allow the same building more than
  // once per room"): a room never repeats a building, and two rooms never put the same one face to face across their
  // shared edge. Each building is given a side of every seam from the seed; within EDGE px of a room's east or west edge
  // only buildings whose side differs from the room's column parity may stand (the room beyond needs the other side),
  // and the same along the north and south edges by row. So the two buildings either side of a seam always differ.
  const [WX, WY] = GEN.world(plan.key), EDGE = 130, side = (name, axis) => chronoHash(seed + ':side:' + axis + ':' + name) & 1;
  const seamOk = (name, box) => GEN.span ? !tooNear(name, (box[0] + box[2]) / 2, box[3]) :  ((box[0] > EDGE && box[2] < 800 - EDGE) || side(name, 'x') !== (WX & 1)) && ((box[1] > EDGE && box[3] < 500 - EDGE) || side(name, 'y') !== (WY & 1));
  const lonely = (x, y) => !out.some(p => SMALL[p.kind] && Math.hypot(p.x - x, p.y - y) < SMALL_GAP);
  const put = (name, kind, x, y, w, h, box) => { const p = { name, kind, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), box }; out.push(p); return p; };
  // Round 394 (owner: "adjust buildings to be similar in scale? All doors and windows should be similar in size"): a theme
  // may give each building a factor (GEN.storey) that brings one storey of it, doors and windows with it, to one height.
  const size = (table, name, kind) => { const [iw, ih] = table[name], big = kind === 'building' || kind === 'landmark'; let k = GEN.scale[kind] * (big && GEN.storey && GEN.storey[name] || 1);
    if (big && GEN.maxH && ih * k > GEN.maxH) k = GEN.maxH / ih; // the tallest still fit a room
    return [iw * k, ih * k]; };
  // The road nearest below a foot point (within `reach` px), else to its left or right: where a yard runs to.
  const roadBelow = (x, y, reach) => { for (let d = 2; d <= reach; d += 4) if (isFloor(x, y + d)) return d; return 0; };
  if (GEN.worldLots) { // Round 399: the buildings come from the city's plan; this room takes every one that reaches into it
    const wl = genWorld(seed), ox = RX * 800, oy = RY * 500; plan.parks = wl.parks.filter(r => r[2] > ox && r[0] < ox + 800 && r[3] > oy && r[1] < oy + 500).map(r => [r[0] - ox, r[1] - oy, r[2] - ox, r[3] - oy]);
    for (const b of wl.buildings) { const x = b.x - ox, y = b.y - oy, box = [x - b.w / 2 + 4, y - b.h + 6, x + b.w / 2 - 4, y - 1]; if (box[2] > 0 && box[0] < 800 && box[3] > 0 && box[1] < 500) out.push({ name: b.name, kind: 'building', x, y, w: b.w, h: b.h, box }); } }
  // 2. The landmark: where the open ground is widest.
  if (!GEN.worldLots)
  { const all = Object.keys(GEN.landmarks[district]), names = all.filter(n => !banned.has(n)).length ? all.filter(n => !banned.has(n)) : all;
    // Round 642 (owner: "refresh chronospire to have more buildings and objects"): a theme with `fill` tries each of the
    // quarter's landmarks in turn until one fits, instead of leaving the room without one when the first is too big.
    const order = GEN.fill ? names.map(n => [rnd(), n]).sort((a, b) => a[0] - b[0]).map(a => a[1]) : [names[Math.floor(rnd() * names.length)]];
    for (const name of order) { const [w, h] = size(GEN.landmarks[district], name, 'landmark'); let best = null;
    if (!banned.has(name))
    for (let y = h + 8; y < 496; y += 12) for (let x = w / 2 + 8; x < 792 - w / 2; x += 12) { const box = fits(x, y, w, h, 0); if (!box || !seamOk(name, box)) continue;
      const d = dist[Math.min(FG_ROWS - 1, Math.floor((y - h * 0.3) / C)) * FG_COLS + Math.floor(x / C)]; if (!best || d > best.d) best = { x, y, box, d }; }
    if (best) { put(name, 'landmark', best.x, best.y, w, h, best.box); if (!GEN.pavement) yards.push({ t: 'oct', x: best.x, y: best.y - h * 0.16, rx: w * 0.62, ry: h * 0.3 }); break; } } }
  // 3 and 4. Street-front lots and their yards. Pass 0: the far side of a street (a road just below the foot); pass 1: beside or above a road.
  const own = Object.keys(GEN.districts[district]), others = Object.keys(GEN.districts).filter(d => d !== district);
  const pick = (x, y) => { const ok = n => !out.some(p => p.name === n) && !(x != null && GEN.span && tooNear(n, x, y)), free = own.filter(ok); if (free.length && rnd() < 0.85) { const n = free[Math.floor(rnd() * free.length)]; return [n, GEN.districts[district]]; } const d = others[Math.floor(rnd() * others.length)], t = Object.keys(GEN.districts[d]), tf = t.filter(ok), tt = tf.length ? tf : t; return [tt[Math.floor(rnd() * tt.length)], GEN.districts[d]]; };
  let built = 0;
  // Round 399 (owner: "improve our algorithm for city generation, it's just not good enough"): street frontage. Buildings
  // stand in rows along both sides of every street, side by side, an even step back from the road (main roads first),
  // instead of being scattered over the open ground. What is left over is filled after (4c).
  if (GEN.span && !GEN.worldLots) {
    const segs = [];
    for (const sh of plan.shapes) { if (sh.pave) continue; const main = sh.main !== false;
      if (sh.t === 'road') for (let i = 1; i < sh.pts.length; i++) segs.push({ a: sh.pts[i - 1], b: sh.pts[i], w: sh.w, main });
      else if (sh.t === 'rect') segs.push(sh.w >= sh.h ? { a: [sh.x, sh.y + sh.h / 2], b: [sh.x + sh.w, sh.y + sh.h / 2], w: sh.h, main } : { a: [sh.x + sh.w / 2, sh.y], b: [sh.x + sh.w / 2, sh.y + sh.h], w: sh.w, main }); }
    const len = sg => Math.hypot(sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]); segs.sort((p, q) => (q.main - p.main) || len(q) - len(p));
    const STEP = 18, GAP = 6;
    const row = (place, from, to) => { for (let c = from; c < to && built < 24;) { let done = 0;
      for (let t = 0; t < 8 && !done; t++) { const [name, table] = pick(...place.at(c)); if (out.some(p => p.name === name)) continue; const [w, h] = size(table, name, 'building'), [fx, fy] = place.foot(c, w, h), box = fits(fx, fy, w, h, GAP, STEP - 2);
        if (box && seamOk(name, box)) { put(name, 'building', fx, fy, w, h, box); built++; done = place.next(c, w, h); } }
      c = done || c + 12; } };
    for (const sg of segs) { const hz = Math.abs(sg.a[1] - sg.b[1]) < 1, half = sg.w / 2;
      if (hz) { const y = sg.a[1], x0 = Math.min(sg.a[0], sg.b[0]) - half, x1 = Math.max(sg.a[0], sg.b[0]) + half;
        row({ at: c => [c, y - half - STEP], foot: (c, w) => [c + w / 2, y - half - STEP], next: (c, w) => c + w + GAP }, x0, x1); // north side: fronts on the street
        row({ at: c => [c, y + half + STEP], foot: (c, w, h) => [c + w / 2, y + half + STEP + h - 6], next: (c, w) => c + w + GAP }, x0, x1); } // south side
      else { const x = sg.a[0], y0 = Math.min(sg.a[1], sg.b[1]) - half, y1 = Math.max(sg.a[1], sg.b[1]) + half;
        row({ at: c => [x - half - STEP, c], foot: (c, w, h) => [x - half - STEP - w / 2 + 4, c + h - 6], next: (c, w, h) => c + h + GAP }, y0, y1); // west side
        row({ at: c => [x + half + STEP, c], foot: (c, w, h) => [x + half + STEP + w / 2 - 4, c + h - 6], next: (c, w, h) => c + h + GAP }, y0, y1); } } // east side
  }
  if (!GEN.span) for (const pass of [0, 1]) for (let y = 40; y < 498 && built < 16; y += 6) {
    for (let x = 16; x < 790 && built < 16;) {
      const below = roadBelow(x, y, 26 + PAVE), near = dist[Math.min(FG_ROWS - 1, Math.floor((y - 12) / C)) * FG_COLS + Math.floor(x / C)];
      const n0 = Math.ceil((BIG_CLEAR + 4) / C); if (pass === 0 ? !(below >= BIG_CLEAR - 1) : !(near >= n0 && near <= n0 + 2)) { x += 6; continue; }
      let placed = null;
      for (let t = 0; t < 9 && !placed; t++) { const [name, table] = pick(x, y), [w, h] = size(table, name, 'building'), cx = x + w / 2;
        if (out.some(p => p.name === name) || banned.has(name)) continue; // Round 388 (owner): never the same building twice in a room; leave the lot empty instead
        if (pass === 0 && !(roadBelow(cx - w * 0.3, y, 30 + PAVE) && roadBelow(cx + w * 0.3, y, 30 + PAVE))) continue; // the whole front on the street
        const box = fits(cx, y, w, h, 5); if (box && seamOk(name, box)) placed = put(name, 'building', cx, y, w, h, box); }
      if (!placed) { x += 10; continue; }
      built++; const run = roadBelow(placed.x, y, 30 + PAVE);
      if (!GEN.pavement) yards.push({ t: 'rect', x0: placed.box[0] - 7, y0: y - placed.h * 0.42, x1: placed.box[2] + 7, y1: y + (run ? run + 6 : 9) });
      x = placed.box[2] + 6 + Math.floor(rnd() * 8);
    }
  }
  // 4d. Round 642 (owner: "more buildings and objects"): a theme with `fill` builds a second row behind the street fronts
  // and fills the open ground left between the roads, nearest the streets first, still never the same building twice in a
  // room, never over a road, a chasm or another building.
  if (GEN.fill && !GEN.span) { const spots = [];
    // (Round 385's rule holds: a building faces a street, a road within 60px of its foot, sides or back)
    const besideRoad = (x, y, w, h) => { for (let d = 0; d <= 60; d += 4) for (const [dx, dy] of [[0, d], [-w / 2 - d, -h * 0.2], [w / 2 + d, -h * 0.2], [0, -h - d]]) if (isFloor(x + dx, y + dy)) return true; return false; };
    for (let y = 40; y < 496; y += 8) for (let x = 20; x < 782; x += 8) { const d = dist[Math.min(FG_ROWS - 1, Math.floor((y - 12) / C)) * FG_COLS + Math.floor(x / C)]; if (d >= 1 && d <= GEN.fill.reach) spots.push([d + rnd() * 1.5, x, y]); }
    spots.sort((a, b) => a[0] - b[0]);
    for (const [, x, y] of spots) { if (built >= GEN.fill.buildings) break;
      // every building not yet in the room, the quarter's own first (in a seeded order), so a narrow gap gets a narrow one
      const cand = (list, table) => list.filter(n => !out.some(p => p.name === n) && !banned.has(n)).map(n => [rnd(), n, table]).sort((a, b) => a[0] - b[0]);
      const tries = [...cand(own, GEN.districts[district]), ...(rnd() < 0.3 ? others.flatMap(d => cand(Object.keys(GEN.districts[d]), GEN.districts[d])).slice(0, 4) : [])];
      for (const [, name, table] of tries) { const [w, h] = size(table, name, 'building');
        const box = besideRoad(x, y, w, h) && fits(x, y, w, h, GEN.fill.gap); if (box && seamOk(name, box)) { const placed = put(name, 'building', x, y, w, h, box); built++; const run = roadBelow(x, y, 30 + PAVE);
          if (!GEN.pavement) yards.push({ t: 'rect', x0: placed.box[0] - 7, y0: y - h * 0.42, x1: placed.box[2] + 7, y1: y + (run ? run + 6 : 9) }); break; } } } }
  // 4b. Round 393 (owner: "use a building as a transition point between tiles so that seams are always hidden? could
  // that be a rule?"): where the ground changes kind (rubble to overgrowth) and nothing stands yet, a building may stand
  // over the seam, its base across it. It obeys every other rule (off the curb, out of the water, never repeated), so a
  // seam it can't take is left to the soft edge the painter gives it.
  if (GEN.feather && !GEN.worldLots) {
    const seams = [], k = (x, y) => terrain.chasm(x, y) ? 'w' : terrain.pipes(x, y) ? 'p' : 'g';
    for (let y = 0; y < CG_ROWS; y++) for (let x = 0; x < CG_COLS; x++) { const a = k(x, y); if (a === 'w') continue;
      if (x + 1 < CG_COLS && k(x + 1, y) !== a && k(x + 1, y) !== 'w') seams.push([(x + 1) * CG_CELL, (y + 0.5) * CG_CELL]);
      if (y + 1 < CG_ROWS && k(x, y + 1) !== a && k(x, y + 1) !== 'w') seams.push([(x + 0.5) * CG_CELL, (y + 1) * CG_CELL]); }
    const covered = (sx, sy) => out.some(p => sx > p.box[0] && sx < p.box[2] && sy > p.box[1] && sy < p.box[3]);
    for (let i = seams.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [seams[i], seams[j]] = [seams[j], seams[i]]; }
    for (const [sx, sy] of seams) { if (built >= 20) break; if (covered(sx, sy)) continue;
      for (let t = 0; t < 6; t++) { const [name, table] = pick(sx, sy); if (out.some(p => p.name === name) || banned.has(name)) continue; const [w, h] = size(table, name, 'building');
        const box = fits(sx, sy + h * 0.25, w, h, 5); if (box && seamOk(name, box)) { put(name, 'building', sx, sy + h * 0.25, w, h, box); built++; break; } } }
  }
  // 4c. Round 394: with bigger buildings, open ground away from the streets is filled too (still never a repeat).
  if (GEN.span && !GEN.worldLots) for (let y = 60; y < 496 && built < 16; y += 14) for (let x = 30; x < 780 && built < 16; x += 18) {
    const [name, table] = pick(x, y); if (out.some(p => p.name === name) || banned.has(name)) continue; const [w, h] = size(table, name, 'building');
    const box = fits(x, y, w, h, 6); if (box && seamOk(name, box)) { put(name, 'building', x, y, w, h, box); built++; x += w * 0.6; } }
  // 5. Street furniture: lamps on the far kerb every 150px or so; a bench or two bollards beside each square.
  const lamps = [];
  for (let y = 20; y < 496; y += 5) for (let x = 20; x < 782; x += 5) { const b = roadBelow(x, y, 14); if (!(b >= 6) || !lonely(x, y) || lamps.some(l => Math.hypot(l[0] - x, l[1] - y) < (GEN.lampGap || 150))) continue;
    const [w, h] = size(GEN.furniture, 'lamp', 'lamp'), box = fits(x, y, w, h, 3, 3); if (box) { put('lamp', 'lamp', x, y, w, h, box); lamps.push([x, y]); } }
  for (const [px, py] of plan.plazas) { const kind = rnd() < 0.5 ? 'bench' : 'bollard', [w, h] = size(GEN.furniture, kind, kind);
    for (const [dx, dy] of [[0, -78], [-92, 0], [92, 0], [-70, -60], [70, -60]]) { const x = px + dx, y = py + 22 + dy; if (!lonely(x, y)) continue; const box = fits(x, y, w, h, 3, 3); if (box && !isFloor(x, y)) { put((GEN.rename && GEN.rename[kind]) || kind, kind, x, y, w, h, box); break; } } } // one piece per square
  // 6. Back lots: clutter behind the rows, likelier near the road and beside a building.
  const clutter = Object.keys(GEN.clutter);
  const CLUTTER_MAX = GEN.fill ? GEN.fill.clutter : 9, CLUTTER_TRIES = GEN.fill ? 600 : 160, BESIDE = GEN.fill ? 0.35 : 0.7; // (Round 642: `fill` themes scatter more)
  for (let t = 0, made = 0; t < CLUTTER_TRIES && made < CLUTTER_MAX; t++) { const name = clutter[Math.floor(rnd() * clutter.length)], [w, h] = size(GEN.clutter, name, 'clutter'), x = 20 + rnd() * 760, y = 30 + rnd() * 465;
    const d = dist[Math.min(FG_ROWS - 1, Math.floor(y / C)) * FG_COLS + Math.floor(x / C)]; if (d * C < BIG_CLEAR || (!GEN.fill && rnd() > Math.exp(-(d - 1) / 3.5))) continue;
    if (!out.some(p => (p.kind === 'building' || p.kind === 'landmark') && Math.abs(p.x - x) < p.w / 2 + 46 && y > p.y - p.h * 0.5 && y < p.y + 40) && rnd() < BESIDE) continue;
    if (!lonely(x, y)) continue;
    const box = fits(x, y, w, h, 2); if (box) { put(name, 'clutter', x, y, w, h, box); made++; } }
  out.sort((a, b) => a.y - b.y);
  plan.yards = yards; plan.district = district;
  return plan.props = out;
}
// --- The world for the current seed ---
let chronoSeedNow = null;
function chronoFlushCaches(id = 'chronospire') {
  const mine = k => typeof k === 'string' && k.indexOf(id) >= 0;
  const drop = o => { if (o && typeof o === 'object') for (const k of Object.keys(o)) if (mine(k)) delete o[k]; };
  // Every cache keyed by world and room that does not also carry the journey's seed, and the seeded ones for good measure.
  if (typeof organicDoorCache !== 'undefined') { drop(organicDoorCache); drop(organicDoorsCache); }
  if (typeof organicPoints !== 'undefined') { drop(organicPoints); drop(organicMains); drop(organicReach); drop(organicItemCache); }
  if (typeof plazaFitCache !== 'undefined') drop(plazaFitCache);
  if (typeof cardsmithCache !== 'undefined') drop(cardsmithCache);
  if (typeof relaySpotCache !== 'undefined') drop(relaySpotCache);
  if (typeof itemSpotCache !== 'undefined') drop(itemSpotCache);
  if (typeof spotCache !== 'undefined') { drop(spotCache); drop(poiCache); }
  if (typeof itemPadCache !== 'undefined') drop(itemPadCache);
  if (typeof spawnCatalog !== 'undefined') { drop(spawnCatalog); drop(patrolCatalog); }
  if (typeof mapTileCache !== 'undefined') { drop(mapTileCache); drop(mapPatchCache); drop(mapSeamCache); drop(mapRoadCache); drop(mapRoadRawCache); drop(mapRoadAlignCache); }
  if (typeof minimapTerrainKey !== 'undefined') minimapTerrainKey = '';
  if (typeof touchGridCache !== 'undefined') for (const k of [...touchGridCache.keys()]) if (mine(k)) touchGridCache.delete(k);
}
function chronoBuild(seed) {
  const d = TILE_WORLD_DATA.chronospire, w = d.world;
  w.maskW = CHRONO_W * 100; w.maskH = Math.ceil(CHRONO_H * 500 / w.cell); // Round 383: the grid is 8x11 rooms
  chronoApplyGraph(chronoGraph(seed));
  chronoSeedNow = seed + '|' + (typeof FIRST_WAYPOINT_ROOMS !== 'undefined');
  chronoFlushCaches();
  // The live room table is a copy made by configureRegion: make it again when the map changed under it.
  if (activeRegion === 'chronospire' && !chronoApplying) { chronoApplying = true; try { configureRegion('chronospire'); } finally { chronoApplying = false; } }
}
// Built on first use and again whenever the seed changes (or once waypoints.js has loaded, which moves the first waypoint).
function chronoEnsure() { const s = chronoSeed(); if (s + '|' + (typeof FIRST_WAYPOINT_ROOMS !== 'undefined') !== chronoSeedNow) chronoBuild(s); }

// Everything that reads the Chronospire's ground goes through one of these; each checks the seed first.
{
  if (typeof organicDef === 'function') { const defBefore = organicDef; organicDef = function () { if (activeRegion === 'chronospire') chronoEnsure(); return defBefore.apply(this, arguments); }; }
  const configureBefore = configureRegion;
  configureRegion = function () { const was = chronoApplying; chronoApplying = true; try { chronoEnsure(); } finally { chronoApplying = was; } return configureBefore.apply(this, arguments); };
  const newGameBeforeChrono = newGame;
  newGame = function () { const out = newGameBeforeChrono.apply(this, arguments); chronoEnsure(); return out; };
  // A save is checked against its own seed's room map (its rooms can lie past the old 6x9 grid), built before the check.
  const validateBeforeChrono = validateImport;
  validateImport = function (s) {
    if (s && typeof s === 'object') {
      const sd = s.seed != null ? String(s.seed) : 'aethercede';
      if (sd + '|' + (typeof FIRST_WAYPOINT_ROOMS !== 'undefined') !== chronoSeedNow) chronoBuild(sd);
      // An older generator's room map: restoreGame sends the save to the gate, so check that room.
      if (s.region === 'chronospire' && s.chronoGen !== CHRONO_GEN_VERSION) { s.room = chronoGraph(sd).roles.start; s.pos = { x: 400, y: 300 }; }
    }
    // A save that fails the check leaves the current journey's map in place.
    try { return validateBeforeChrono.apply(this, arguments); } catch (e) { if (typeof state !== 'undefined' && state) chronoEnsure(); throw e; }
  };
  // A save made on an older layout (the stand-in tiles, or an earlier generator) resumes at its room's hub.
  const restoreBeforeChrono = restoreGame;
  restoreGame = function (s) {
    // The save's own map first, so every migration below sees its rooms.
    if (s) { const sd = s.seed != null ? String(s.seed) : 'aethercede'; if (sd + '|' + (typeof FIRST_WAYPOINT_ROOMS !== 'undefined') !== chronoSeedNow) chronoBuild(sd); }
    if (s && s.chronoGen !== CHRONO_GEN_VERSION) { // Round 379: a new room map: exploration of the Chronospire restarts at its gate (character, deck, gear and boss kills stay)
      const start = chronoGraph(s.seed != null ? String(s.seed) : 'aethercede').roles.start, mine = k => typeof k === 'string' && k.startsWith('chronospire:');
      if (s.regionVisits && Array.isArray(s.regionVisits.chronospire)) s.regionVisits.chronospire = [start];
      if (s.region === 'chronospire') { s.room = start; s.pos = { x: 400, y: 300 }; s.visited = [start]; if (s.regionVisits) s.regionVisits.chronospire = s.visited; s.battle = null; }
      if (s.cooldowns) for (const k of Object.keys(s.cooldowns)) if (mine(k)) delete s.cooldowns[k];
      if (Array.isArray(s.chests)) s.chests = s.chests.filter(c => !mine(c));
      if (s.poi && Array.isArray(s.poi.nexus)) s.poi.nexus = s.poi.nexus.filter(n => !mine(n));
      if (s.poi && Array.isArray(s.poi.used)) s.poi.used = s.poi.used.filter(u => !mine(u));
      if (s.worldRelays && s.worldRelays.chronospire) delete s.worldRelays.chronospire;
    }
    if (s) s.chronoGen = CHRONO_GEN_VERSION;
    const out = restoreBeforeChrono.apply(this, arguments); chronoEnsure(); return out;
  };
  const saveBeforeChrono = save;
  save = function () { if (state) state.chronoGen = CHRONO_GEN_VERSION; return saveBeforeChrono.apply(this, arguments); };
}

// --- Painting ---
const chronoImages = {};
function chronoArtImage(name, low) { // low (Round 850): a fetch ahead of time, after what is on screen
  const src = GEN.art + ((GEN.tex && GEN.tex[name]) || (GEN.legacy && name.indexOf('/') < 0 ? GEN.legacy + name : name)) + '.webp?v=' + GEN.version();
  let img = chronoImages[src]; if (!img) { img = new Image(); chronoImages[src] = img; if (low) img.fetchPriority = 'low';
    // Round 536: a picture that fails to load is marked, so a room's paint doesn't wait for it for ever (it is drawn
    // without it), and forgotten after a while, so a later room asks for it again
    if (img.addEventListener) img.addEventListener('error', () => { img.chronoFailed = true; setTimeout(() => { if (chronoImages[src] === img) delete chronoImages[src]; }, 20000); }, { once: true });
    img.src = src; }
  return img;
}
// The shape of a grid as a white picture, K canvas pixels per room pixel, each corner rounded the dual-grid way: an
// outer corner (both side neighbours empty) is cut to a quarter circle, an inner one (both filled) is filled in.
function chronoShape(grid, K, radius) { // grid: a 16x10 array (edges run on straight), or a lookup (x, y) that also knows the cells one beyond the room
  const c = document.createElement('canvas'); c.width = 800 * K; c.height = 500 * K;
  const g = c.getContext('2d'), T = CG_CELL * K, R = radius * K;
  const at = typeof grid === 'function' ? grid : (x, y) => grid[Math.max(0, Math.min(CG_ROWS - 1, y)) * CG_COLS + Math.max(0, Math.min(CG_COLS - 1, x))] === 1;
  g.fillStyle = '#fff';
  for (let y = 0; y < CG_ROWS; y++) for (let x = 0; x < CG_COLS; x++) if (at(x, y)) g.fillRect(x * T, y * T, T, T);
  const corner = (x, y, sx, sy, cut) => {
    const px = (x + (sx > 0 ? 1 : 0)) * T, py = (y + (sy > 0 ? 1 : 0)) * T, qx = sx > 0 ? px - R : px, qy = sy > 0 ? py - R : py;
    g.globalCompositeOperation = cut ? 'destination-out' : 'source-over'; g.fillRect(qx, qy, R, R);
    g.globalCompositeOperation = cut ? 'source-over' : 'destination-out'; g.beginPath(); g.arc(px - sx * R, py - sy * R, R, 0, Math.PI * 2); g.fill();
  };
  for (let y = 0; y < CG_ROWS; y++) for (let x = 0; x < CG_COLS; x++) for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const inX = x + sx >= 0 && x + sx < CG_COLS, inY = y + sy >= 0 && y + sy < CG_ROWS;
    if (at(x, y)) { if (!at(x + sx, y) && !at(x, y + sy)) corner(x, y, sx, sy, true); }
    else if ((typeof grid === 'function' || inX && inY) && at(x + sx, y) && at(x, y + sy)) corner(x, y, sx, sy, false);
  }
  g.globalCompositeOperation = 'source-over';
  return c;
}
function chronoTint(shape, fill) {
  const c = document.createElement('canvas'); c.width = shape.width; c.height = shape.height;
  const g = c.getContext('2d'); g.drawImage(shape, 0, 0); g.globalCompositeOperation = 'source-in';
  g.fillStyle = fill; g.fillRect(0, 0, c.width, c.height);
  return c;
}
// The last few rooms painted are kept, so drawing the world again (it is redrawn on many events) is one copy.
const chronoPainted = new Map();
const chronoScaled = {};
// Round 507-509: the city's beach in 25px cells, worked out once for the whole world (Round 509: per room it disagreed at the
// seams): the sand is the beach's cells that reach the water without crossing a street (a sliver trapped behind a street is
// paving, or the sea wall loops round it); then the minimum wall run and beach width below. The wall and the drawn sand
// both read this.
// Round 511: how far the beach reaches out from the paving at world px (X, Y), and whether the sea is drawn there: the
// painter (the coast block in paintChronoRoom) and the walk mask (cityBlockers) both use these, so what looks like sea is
// exactly what blocks
function genCoastReach(seed, X, Y) { const BW = GEN.beachWide || GEN.beachMin * FG_CELL, WB = GEN.beachWobble || 0;
  return Math.max(GEN.beachMin * FG_CELL, BW + WB * 2 * (chronoNoise(seed, 'coast', X, Y, 90) - 0.5) + WB * 0.6 * (chronoNoise(seed, 'coast2', X, Y, 26) - 0.5)); }
function genPavingDist(seed, X, Y, R) { const f = genCoastSand(seed), cx = Math.floor(X / FG_CELL), cy = Math.floor(Y / FG_CELL); let d = 1e9;
  for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { if (f(cx + a, cy + b)) continue; const X0 = (cx + a) * FG_CELL, Y0 = (cy + b) * FG_CELL, dx = Math.max(X0 - X, 0, X - X0 - FG_CELL), dy = Math.max(Y0 - Y, 0, Y - Y0 - FG_CELL), dd = dx * dx + dy * dy; if (dd < d) d = dd; }
  return Math.sqrt(d); }
// Round 583: an edge picture cut to the rows that are drawn (alpha), so a strip laid against an edge meets it with its rail, not
// with an empty margin (the Sky Isles' glass rail leaves its bottom 30% clear, which showed as a band of deck between rail and sky).
const genEdgeTrimCache = new Map();
function genEdgeTrim(img) { const ck = img.src; if (genEdgeTrimCache.has(ck)) return genEdgeTrimCache.get(ck);
  const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h).data, rowOn = y => { let n = 0; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) n++; return n > w * 0.5; };
  let y0 = 0, y1 = h - 1, best = -1; // (the largest run of drawn rows: a stray line at the picture's edge isn't the rail)
  for (let y = 0, st = -1; y <= h; y++) { const on = y < h && rowOn(y); if (on && st < 0) st = y; if (!on && st >= 0) { if (y - st > best) { best = y - st; y0 = st; y1 = y - 1; } st = -1; } }
  if (y0 === 0 && y1 === h - 1) { genEdgeTrimCache.set(ck, img); return img; }
  const o = document.createElement('canvas'); o.width = w; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, 0, y0, w, o.height, 0, 0, w, o.height); o.naturalWidth = w; o.naturalHeight = o.height;
  genEdgeTrimCache.set(ck, o); return o; }
// Round 583: a sky-edge world's land, cell by cell: a street, or a 50px block that isn't open sky. The sky is every other cell.
function genSkyEdgeLand(seed, X, Y) { const wl = genWorld(seed); return (X >= 0 && Y >= 0 && X < wl.CW && Y < wl.CH && wl.cell[Y * wl.CW + X] === 2) || !GEN.hole(seed, Math.floor(X / 2), Math.floor(Y / 2)); }
function genSkyEdgeMask(key, W, H, K) { const seed = chronoSeed(), [gq, gr] = GEN.world(key), gx = gq * FG_COLS, gy = gr * FG_ROWS, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#fff';
  const L = (x, y) => genSkyEdgeLand(seed, gx + x, gy + y), C = FG_CELL, R = GEN.skyEdgeR || 0; // (owner: straight cuts, square corners; skyEdgeR would round them)
  for (let y = -1; y <= FG_ROWS; y++) for (let x = -1; x <= FG_COLS; x++) if (!L(x, y)) g.fillRect(Math.floor(x * C * K), Math.floor(y * C * K), Math.ceil(C * K) + 1, Math.ceil(C * K) + 1);
  // (with GEN.skyEdgeR, a rail that turns its outer corners in an arc: the sky follows it round (a land cell with sky on two sides and the corner
  // between: the square outside a quarter circle of radius R is sky)
  if (GEN.skyEdgeR) for (let y = -1; y <= FG_ROWS; y++) for (let x = -1; x <= FG_COLS; x++) { if (!L(x, y)) continue;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (L(x + dx, y) || L(x, y + dy) || L(x + dx, y + dy)) continue;
      const qx = (dx < 0 ? x : x + 1) * C, qy = (dy < 0 ? y : y + 1) * C, ox = qx - dx * R, oy = qy - dy * R;
      g.beginPath(); g.moveTo(qx * K, qy * K); g.lineTo(qx * K, oy * K); g.arc(ox * K, oy * K, R * K, dx < 0 ? Math.PI : 0, dy < 0 ? -0.5 * Math.PI : 0.5 * Math.PI, dx * dy < 0); /* (the short way round, from the corner's side to its top) */ g.lineTo(ox * K, qy * K); g.closePath(); g.fill(); } }
  return c; }
function genSeaDrawn(seed, X, Y) { if (GEN.skyEdge) return !genSkyEdgeLand(seed, Math.floor(X / FG_CELL), Math.floor(Y / FG_CELL)); const f = genCoastSand(seed); if (!f(Math.floor(X / FG_CELL), Math.floor(Y / FG_CELL))) return false;
  const gx = Math.floor(X / CG_CELL), gy = Math.floor(Y / CG_CELL); if (!(GEN.hole ? GEN.hole(seed, gx, gy) : chronoNoise(seed, 'chasm', gx, gy, 6) > 0.66)) return false; // (only the sea's own cells)
  const reach = genCoastReach(seed, X, Y), R = Math.ceil(reach / FG_CELL) + 1; return genPavingDist(seed, X, Y, R) > reach; }
const genCoastSandCache = {};
function genCoastSand(seed) { const ck = GEN.id + ':' + seed; if (genCoastSandCache[ck]) return genCoastSandCache[ck];
  for (const k of Object.keys(genCoastSandCache)) if (k.startsWith(GEN.id + ':')) delete genCoastSandCache[k];
  return genCoastSandCache[ck] = (() => { const wl = genWorld(seed), M = 8, gx = 0, gy = 0, NX = wl.CW + 2 * M, NY = wl.CH + 2 * M, wm = {};
      const W50 = (x, y) => { const k = x + ',' + y; if (k in wm) return wm[k]; return wm[k] = GEN.hole ? !!GEN.hole(seed, x, y) : chronoNoise(seed, 'chasm', x, y, 6) > 0.66; };
      const wat = (X, Y) => W50(Math.floor(X / 2), Math.floor(Y / 2)), sandy = (X, Y) => { if (X >= 0 && Y >= 0 && X < wl.CW && Y < wl.CH && wl.cell[Y * wl.CW + X] === 3) return true; /* (the plan's own beach band: Round 510) */ const x = Math.floor(X / 2), y = Math.floor(Y / 2); if (W50(x, y)) return true; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (W50(x + a, y + b)) return true; return false; };
      const street = (X, Y) => X >= 0 && Y >= 0 && X < wl.CW && Y < wl.CH && wl.cell[Y * wl.CW + X] === 2;
      const ok = new Uint8Array(NX * NY), q2 = []; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (wat(gx - M + x, gy - M + y) && !street(gx - M + x, gy - M + y)) { ok[y * NX + x] = 1; q2.push(y * NX + x); }
      while (q2.length) { const i = q2.pop(), x = i % NX, y = (i - x) / NX; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= NX || v >= NY || ok[v * NX + u]) continue;
        const X = gx - M + u, Y = gy - M + v; if (sandy(X, Y) && !street(X, Y)) { ok[v * NX + u] = 1; q2.push(v * NX + u); } } }
      // Round 509 (owner: "we need a minimum curb size, then a minimum beach size as part of the algorithm"): the shortest wall
      // run and (below, against the water as drawn) the narrowest beach; Round 510 settled how.
      const KQ = GEN.wallMinRun || 4, SW = GEN.coastWalk || 2, LG = GEN.coastLotGap || 1, N = NX * NY;
      // Round 510 (owner: "the strip of walkway before the beach curb here is too small ... needs a min size", "too many edges
      // coming together in one place", "we should never have overlapping edges", "need rule for no buildings overlapping sand
      // and beach", "need min curb size to increase", "i like it straight"). What must be paving: every street and the walkway
      // SW cells round it (so the wall stands clear of a street's kerb and corners), every lot and LG cells round it (no
      // building, yard or rim meets the sand), and all ground that isn't beach. The coast is then decided in blocks of KQ x KQ
      // cells on the world's grid: a block holding anything that must be paving is paving, any other block is sand. So every
      // side of the wall lies on the block grid: straight runs of whole blocks, never shorter than KQ cells (100px), and the
      // walkway is SW to SW + KQ - 1 cells wide. Sand left cut off from the water is paving.
      const must = new Uint8Array(N); for (let i = 0; i < N; i++) if (!ok[i]) must[i] = 1;
      const mark = (X0, Y0, X1, Y1) => { for (let Y = Y0; Y < Y1; Y++) for (let X = X0; X < X1; X++) { const u = X - gx + M, v = Y - gy + M; if (u >= 0 && v >= 0 && u < NX && v < NY) must[v * NX + u] = 1; } };
      for (let Y = 0; Y < wl.CH; Y++) for (let X = 0; X < wl.CW; X++) if (wl.cell[Y * wl.CW + X] === 2) mark(X - SW, Y - SW, X + SW + 1, Y + SW + 1);
      for (const l of wl.lotsPx || []) mark(Math.floor(l.r[0] / FG_CELL) - LG, Math.floor(l.r[1] / FG_CELL) - LG, Math.ceil(l.r[2] / FG_CELL) + LG, Math.ceil(l.r[3] / FG_CELL) + LG);
      const blk = new Map(), bkey = (X, Y) => Math.floor(X / KQ) + ',' + Math.floor(Y / KQ);
      for (let v = 0; v < NY; v++) for (let u = 0; u < NX; u++) if (must[v * NX + u]) blk.set(bkey(gx - M + u, gy - M + v), 1);
      for (let v = 0; v < NY; v++) for (let u = 0; u < NX; u++) ok[v * NX + u] = blk.has(bkey(gx - M + u, gy - M + v)) ? 0 : 1;
      { const seen = new Uint8Array(N), st = []; for (let v = 0; v < NY; v++) for (let u = 0; u < NX; u++) { const i = v * NX + u; if (ok[i] && wat(gx - M + u, gy - M + v)) { seen[i] = 1; st.push(i); } }
        while (st.length) { const i = st.pop(), x = i % NX, y = (i - x) / NX; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= NX || v >= NY) continue; const q = v * NX + u; if (ok[q] && !seen[q]) { seen[q] = 1; st.push(q); } } }
        for (let i = 0; i < N; i++) if (ok[i] && !seen[i]) ok[i] = 0; }
      return (X, Y) => { const u = X - gx + M, v = Y - gy + M; return u >= 0 && v >= 0 && u < NX && v < NY ? !!ok[v * NX + u] : sandy(X, Y) && !street(X, Y); }; })();
}

// Round 844 (owner: "the overgrowth needs to be more random and not just rectangular areas, maybe we can combine texture tiles and
// pre generated graphics"; "lets just try all 4"; "if this looks good we may want to implement this in other worlds with other
// textures"; "more variety in the overgrowth and open spaces with object in the growth"): GEN.overgrowth, any theme's.
//  1. a dual grid: a lattice every `step` px; each lattice point is overgrown or not (genGrowthCorner), and each square between
//     four points draws the tile drawn for its corners (16 tiles, `tiles` slot, m01..m16 in the order of the prompt; every tile
//     also stands in, a quarter-turn round, for the others of its group);
//  2. the points come from world noise (a broad field and a fine one, so patches have clearings and islands), thicker near ruins
//     and garden pictures, thinner on the main roads, never on the water;
//  3. the tiles give only the outline and its drawn fringe: inside it, `fill` (a seamless texture, in line across the world),
//     so the tiles' own corner motifs never show as a grid; the colour drifts across the city (`tints`, from noise);
//  4. flat pieces lie inside the growth (`pieces`, [slot, name, width]), on wholly overgrown squares, off every lot.
// Drawn on the ground after the roads and before the kerbs, rims, lots and sprites; walkable (it is ground).
const GEN_GROWTH_TILE = [1, 2, 4, 8, 3, 6, 12, 9, 11, 7, 14, 13, 5, 10, 15, 15]; // each drawn tile's corners: TL 1, TR 2, BR 4, BL 8
const genGrowthMemo = new Map();
function genGrowthCorner(seed, i, j) { const O = GEN.overgrowth, mk = GEN.id + ':' + seed + ':' + i + ',' + j; if (genGrowthMemo.has(mk)) return genGrowthMemo.get(mk);
  if (genGrowthMemo.size > 200000) genGrowthMemo.clear();
  const P = O.step, C = FG_CELL, X = Math.round(i * P / C), Y = Math.round(j * P / C), wl = genWorld(seed);
  let on = false;
  const wet = (x, y) => GEN.hole && GEN.hole(seed, Math.floor(x / 2), Math.floor(y / 2)) && !(x >= 0 && y >= 0 && x < wl.CW && y < wl.CH && wl.cell[y * wl.CW + x] === 2);
  if (X >= 0 && Y >= 0 && X <= wl.CW && Y <= wl.CH && ![[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([a, b]) => wet(X + a, Y + b))) {
    let n = (O.broad || 0.65) * chronoNoise(seed, 'growth', i, j, O.period || 6) + (1 - (O.broad || 0.65)) * chronoNoise(seed, 'growth2', i, j, O.fine || 1.7);
    const lotAt = (x, y) => { if (x < 0 || y < 0 || x >= wl.CW || y >= wl.CH || !wl.lotIndex) return null; const k = wl.lotIndex[y * wl.CW + x]; return k >= 0 ? wl.lotsPx[k] : null; };
    const R = Math.round((O.near || 100) / C); let near = false;
    for (const [a, b] of [[R, 0], [-R, 0], [0, R], [0, -R], [R, R], [-R, -R], [R, -R], [-R, R], [0, 0]]) { const l = lotAt(X + a, Y + b); if (l && (l.ruinPic || l.ruin || l.use === 'parkpic')) { near = true; break; } }
    if (!near && GEN.hole) for (const [a, b] of [[R, 0], [-R, 0], [0, R], [0, -R]]) if (wet(X + a, Y + b)) { near = true; break; }
    if (near) n += O.nearBonus || 0.12;
    if (X < wl.CW && Y < wl.CH && wl.cell[Y * wl.CW + X] === 2) n -= O.roadCut || 0.1;
    on = n > (O.cut || 0.55);
    // Round 845 (owner: "more gaps or like openings in the overgrowth"): clearings from a third, finer noise
    if (on && O.holes && chronoNoise(seed, 'growthHole', i, j, O.holePeriod || 2.2) > O.holes) on = false;
    // Round 845: where a yard was (GEN.yardsGrow), a swatch of overgrowth
    if (GEN.yardsGrow) for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const l = lotAt(X + a, Y + b); if (l && l.grown) { on = true; break; } } }
  genGrowthMemo.set(mk, on); return on; }
// Round 847: is trail cell (a, b) of GEN.overgrowth.trails moss? (the same answer from every room)
const genTrailMemo = new Map();
function genTrailOn(seed, a, b) { const O = GEN.overgrowth, T = O && O.trails; if (!T) return false; const mk = GEN.id + ':' + seed + ':' + a + ',' + b; if (genTrailMemo.has(mk)) return genTrailMemo.get(mk);
  if (genTrailMemo.size > 200000) genTrailMemo.clear();
  const S = T.step, C = FG_CELL, wl = genWorld(seed), n = chronoNoise(seed, 'trail', a, b, T.period || 4.5);
  if (!wl.lotIndex) { wl.lotIndex = new Int32Array(wl.CW * wl.CH).fill(-1); wl.lotsPx.forEach((q, i) => { for (let y = q.r[1] / C; y < q.r[3] / C; y++) for (let x = q.r[0] / C; x < q.r[2] / C; x++) wl.lotIndex[y * wl.CW + x] = i; }); } /* (as cityRimKeep builds it: the same answer whenever it is asked) */
  let on = Math.abs(n - 0.5) < (T.band || 0.06);
  if (on) { const x0 = Math.floor(a * S / C), y0 = Math.floor(b * S / C), x1 = Math.floor(((a + 1) * S - 1) / C), y1 = Math.floor(((b + 1) * S - 1) / C);
    if (x0 < 0 || y0 < 0 || x1 >= wl.CW || y1 >= wl.CH) on = false;
    for (let y = y0; y <= y1 && on; y++) for (let x = x0; x <= x1; x++) { const k = wl.lotIndex ? wl.lotIndex[y * wl.CW + x] : -1;
      if ((GEN.hole && GEN.hole(seed, Math.floor(x / 2), Math.floor(y / 2))) || wl.cell[y * wl.CW + x] === 2 || (k >= 0 && (wl.lotsPx[k] || {}).use === 'landmark')) { on = false; break; } } }
  if (on) { const P = O.step, cx = (a + 0.5) * S, cy = (b + 0.5) * S, i = Math.floor(cx / P), j = Math.floor(cy / P);
    if (genGrowthCorner(seed, i, j) && genGrowthCorner(seed, i + 1, j) && genGrowthCorner(seed, i, j + 1) && genGrowthCorner(seed, i + 1, j + 1)) on = false; }
  genTrailMemo.set(mk, on); return on; }
function genPaintGrowth(ctx, key, K, imgs, fill) { const O = GEN.overgrowth; if (!O) return;
  const tiles = []; for (let t = 1; t <= 16; t++) { const im = imgs[cityArtPath(O.tiles, 'm' + String(t).padStart(2, '0'))]; if (!im || !im.naturalWidth) return; tiles.push(im); }
  const fillImg = imgs[cityArtPath(O.fill[0], O.fill[1])]; if (!fillImg || !fillImg.naturalWidth) return;
  // (painted with a margin round the room, so the fringe's blur sees the growth across the seam and the rooms match)
  const seed = chronoSeed(), [wx, wy] = GEN.world(key), PAD = 60, ox = wx * 800 - PAD, oy = wy * 500 - PAD, P = O.step, W = (800 + 2 * PAD) * K, H = (500 + 2 * PAD) * K, wl = genWorld(seed), C = FG_CELL;
  const rot = c => ((c << 1) | (c >> 3)) & 15, cand = {}; GEN_GROWTH_TILE.forEach((c0, t) => { let c = c0; for (let r = 0; r < 4; r++) { (cand[c] = cand[c] || []).push([t, r]); c = rot(c); } });
  const i0 = Math.floor(ox / P) - 1, i1 = Math.ceil((ox + 800 + 2 * PAD) / P) + 1, j0 = Math.floor(oy / P) - 1, j1 = Math.ceil((oy + 500 + 2 * PAD) / P) + 1, at = (i, j) => genGrowthCorner(seed, i, j);
  const M = document.createElement('canvas'); M.width = W; M.height = H; const mg = M.getContext('2d'); mg.imageSmoothingQuality = 'high'; let any = false;
  const full = [];
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const c = (at(i, j) ? 1 : 0) | (at(i + 1, j) ? 2 : 0) | (at(i + 1, j + 1) ? 4 : 0) | (at(i, j + 1) ? 8 : 0); if (!c) continue;
    const l = cand[c], [t, r] = l[chronoHash(seed + ':gt:' + i + ',' + j) % l.length], x = (i * P - ox) * K, y = (j * P - oy) * K, s = P * K;
    mg.save(); mg.translate(x + s / 2, y + s / 2); mg.rotate(r * Math.PI / 2); mg.drawImage(tiles[t], -s / 2 - 0.5, -s / 2 - 0.5, s + 1, s + 1); mg.restore(); any = true;
    if (c === 15) full.push([i, j]); }
  if (!any) return;
  // never on the water (a tile's fringe reaching past its corners)
  if (GEN.hole) { mg.globalCompositeOperation = 'destination-out'; mg.fillStyle = '#000';
    for (let Y = Math.floor(oy / C) - 1; Y <= Math.ceil((oy + 500 + 2 * PAD) / C); Y++) for (let X = Math.floor(ox / C) - 1; X <= Math.ceil((ox + 800 + 2 * PAD) / C); X++) if (GEN.hole(seed, Math.floor(X / 2), Math.floor(Y / 2)) && !(X >= 0 && Y >= 0 && X < wl.CW && Y < wl.CH && wl.cell[Y * wl.CW + X] === 2)) mg.fillRect((X * C - ox) * K, (Y * C - oy) * K, C * K, C * K);
    mg.globalCompositeOperation = 'source-over'; }
  // the inside: the seamless fill, fading in from the outline over `fringe` px
  const F = document.createElement('canvas'); F.width = W; F.height = H; const fg = F.getContext('2d');
  fg.filter = 'blur(' + (O.fringe || 7) * K + 'px)'; fg.drawImage(M, 0, 0); fg.filter = 'none';
  { const d = fg.getImageData(0, 0, W, H), a = d.data; for (let p = 3; p < a.length; p += 4) { const v = (a[p] / 255 - 0.6) / 0.3; a[p] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255; } fg.putImageData(d, 0, 0); }
  fg.globalCompositeOperation = 'source-in'; fg.save(); fg.translate(PAD * K, PAD * K); fill(fg, fillImg); fg.restore(); // (the room's own part, in line with the world; the margin is only for the blur)
  mg.globalCompositeOperation = 'source-atop'; mg.drawImage(F, 0, 0);
  // colour drift: a coarse noise field of tints, smoothed up to the room
  if (O.tints && O.tints.length) { const gw = Math.ceil((800 + 2 * PAD) / P) + 3, gh = Math.ceil((500 + 2 * PAD) / P) + 3, T = document.createElement('canvas'); T.width = gw; T.height = gh; const tg = T.getContext('2d');
    const bx = Math.floor(ox / P) - 1, by = Math.floor(oy / P) - 1;
    for (let b = 0; b < gh; b++) for (let a = 0; a < gw; a++) { const v = chronoNoise(seed, 'growthTint', bx + a, by + b, O.tintPeriod || 4), t = O.tints[Math.min(O.tints.length - 1, Math.floor(v * O.tints.length))]; tg.fillStyle = t; tg.fillRect(a, b, 1, 1); }
    mg.imageSmoothingEnabled = true; mg.drawImage(T, 0.5, 0.5, gw - 1, gh - 1, (bx * P + P / 2 - ox) * K, (by * P + P / 2 - oy) * K, (gw - 1) * P * K, (gh - 1) * P * K); }
  mg.globalCompositeOperation = 'source-over';
  ctx.drawImage(M, PAD * K, PAD * K, 800 * K, 500 * K, 0, 0, 800 * K, 500 * K);
  // Round 847 (owner's moss-trail sheet): winding strands of moss on their own grid (O.trails), along the contour lines of a
  // smooth noise, joined to their neighbours through the middle of each side (tile t<mask>, N 1 E 2 S 4 W 8); never on water,
  // roads or a landmark's lot, and not inside a patch (buildings, ruins and gardens are drawn over them, so moss runs up to their walls), so a strand runs out of a patch and ends in another.
  const T = O.trails; if (T) { const S = T.step, tOn = (a, b) => genTrailOn(seed, a, b), tl = {};
    for (let m = 0; m < 16; m++) tl[m] = imgs[cityArtPath(T.tiles, 't' + String(m).padStart(2, '0'))];
    if (Object.values(tl).every(im => im && im.naturalWidth)) {
      const rx0 = wx * 800, ry0 = wy * 500;
      for (let b = Math.floor(ry0 / S) - 1; b <= Math.ceil((ry0 + 500) / S); b++) for (let a = Math.floor(rx0 / S) - 1; a <= Math.ceil((rx0 + 800) / S); a++) { if (!tOn(a, b)) continue;
        const m = (tOn(a, b - 1) ? 1 : 0) | (tOn(a + 1, b) ? 2 : 0) | (tOn(a, b + 1) ? 4 : 0) | (tOn(a - 1, b) ? 8 : 0);
        if (!m && !T.lone) continue;
        ctx.drawImage(tl[m], (a * S - rx0) * K - 0.5, (b * S - ry0) * K - 0.5, S * K + 1, S * K + 1); } } }
  // flat pieces in the growth: on wholly overgrown squares, the whole piece off every lot (but a yard grown over) and the water.
  // Round 846: each room picks its own, no piece twice in a room (owner: nothing repeats in a room), and only wholly inside the
  // room (so no neighbour has to agree); a square takes one piece in its middle or two smaller ones on a diagonal.
  const pieces = (O.pieces || []).map(([sl, n, w]) => [imgs[cityArtPath(sl, n)], w]).filter(([im]) => im && im.naturalWidth);
  if (!pieces.length) return;
  const used = new Set(), small = O.pieceSmall || 46, rx = wx * 800, ry = wy * 500;
  const clear = (cxw, cyw, w, hh) => { if (cxw - w / 2 < rx + 4 || cxw + w / 2 > rx + 796 || cyw - hh / 2 < ry + 4 || cyw + hh / 2 > ry + 496) return false;
    for (let Y = Math.floor((cyw - hh / 2) / C); Y <= Math.floor((cyw + hh / 2) / C); Y++) for (let X = Math.floor((cxw - w / 2) / C); X <= Math.floor((cxw + w / 2) / C); X++) {
      if (X < 0 || Y < 0 || X >= wl.CW || Y >= wl.CH || (GEN.hole && GEN.hole(seed, Math.floor(X / 2), Math.floor(Y / 2)))) return false;
      const k = wl.lotIndex ? wl.lotIndex[Y * wl.CW + X] : -1; if (k >= 0 && !(wl.lotsPx[k] || {}).grown) return false; }
    return true; };
  const put = (h, cxw, cyw, maxW) => { const start = (h >>> 10) % pieces.length;
    for (let t = 0; t < pieces.length; t++) { const q = (start + t * 7) % pieces.length, [im, w] = pieces[q]; if (used.has(q) || w > maxW) continue;
      const hh = w * im.naturalHeight / im.naturalWidth; if (!clear(cxw, cyw, w, hh)) continue; used.add(q);
      ctx.save(); ctx.translate((cxw - ox - PAD) * K, (cyw - oy - PAD) * K); if (h & 1) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2 * K, -hh / 2 * K, w * K, hh * K); ctx.restore(); return; } };
  for (const [i, j] of full) { const h = chronoHash(seed + ':gp:' + i + ',' + j); if ((h % 1000) / 1000 >= (O.pieceChance || 0.35)) continue;
    const cx = i * P + P / 2, cy = j * P + P / 2;
    if ((h >>> 20) % 3 === 0) { const s = (h >>> 23) & 1 ? 1 : -1; put(h, cx - 24, cy - 24 * s, small); put(chronoHash(h + ':2'), cx + 24, cy + 24 * s, small); }
    else put(h, cx + ((h >>> 4) % 21 - 10), cy + ((h >>> 7) % 21 - 10), 999); }
}
// Round 850: the pictures a room's paint waits for (the theme in use; plan and props add the old generator's own scenery).
// room-preload.js fetches a world's set ahead of time with it (plan null).
function chronoPaintNames(plan, props) {
  return ['ground', 'floor', 'pipes', 'chasm', 'yard', ...(GEN.tex && GEN.tex['yard-cargo'] ? ['yard-cargo', 'yard-rubble'] : []), ...(GEN.tex && GEN.tex['yard-market'] ? ['yard-market'] : []), ...(GEN.plazaTex ? [GEN.plazaTex] : []), ...(GEN.beach ? ['sand'] : []), ...(GEN.topdown ? ['pavement-old', ...cityTdArtNames()] : []), ...(GEN.mix || []).map(m => m.tex), ...new Set((GEN.topdown ? [] : (props || []).map(p => p.name)).concat(plan ? plan.inlays.map(i => i.name) : []))];
}
function paintChronoRoom(canvas, key) {
  const theme = GEN.id, seed = chronoSeed(), plan = genPlan(theme, key, seed); if (!plan || typeof document === 'undefined') return false;
  const paintKey = theme + ':' + seed + '#' + key;
  const done = chronoPainted.get(paintKey);
  if (done) {
    chronoPainted.delete(paintKey); chronoPainted.set(paintKey, done); // (Round 850: kept longest when used last)
    canvas.width = done.width; canvas.height = done.height; if (canvas.style) { canvas.style.imageRendering = 'auto'; canvas.style.filter = 'none'; }
    const c2 = canvas.getContext('2d'); if (c2) c2.drawImage(done, 0, 0);
    if (canvas.dataset) delete canvas.dataset.pending; canvas.pendingImage = null; canvas.chronoShown = paintKey; return true;
  }
  const props = chronoRoomProps(seed, plan);
  const names = chronoPaintNames(plan, props), imgs = {};
  for (const n of names) imgs[n] = chronoArtImage(n);
  const waiting = names.map(n => imgs[n]).find(i => !(i.complete && i.naturalWidth) && !i.chronoFailed);
  if (waiting) {
    if (canvas.dataset) canvas.dataset.pending = '1'; canvas.pendingImage = waiting;
    // Round 674 (owner: "other worlds show older versions when loading ... you can see it when you teleport"): the room's ground
    // canvas comes with the old painted world drawn on it; until this room's own textures are in, it shows the world's plain
    // loading colour instead (room-preload.js), unless it already shows this room
    if (canvas.chronoShown !== paintKey && typeof blankWhileLoading === 'function') blankWhileLoading(canvas);
    // Round 536: on error too (it used to listen for load only, so one missing picture held the room unpainted)
    const again = () => { if (canvas.isConnected && canvas.pendingImage === waiting) genWith(theme, () => paintChronoRoom(canvas, key)); };
    if (waiting.addEventListener) { waiting.addEventListener('load', again, { once: true }); waiting.addEventListener('error', again, { once: true }); }
    return false;
  }
  // a picture that failed stands in as an empty one (drawing a broken image would throw); the room isn't kept as finished,
  // so it is painted again, with the picture, once it loads
  let missing = false;
  for (const n of names) if (imgs[n].chronoFailed) { missing = true; const e = document.createElement('canvas'); e.width = e.height = 64; e.naturalWidth = e.naturalHeight = 64; /* (64: textures drawn at a fraction of their size still keep a pixel) */ e.complete = true; imgs[n] = e; }
  const K = 2, W = 800 * K, H = 500 * K; canvas.width = W; canvas.height = H;
  if (canvas.style) { canvas.style.imageRendering = 'auto'; canvas.style.filter = 'none'; }
  const ctx = canvas.getContext('2d'); if (!ctx) return false;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  // The textures run on from room to room: the pattern starts at the world's corner, not the room's.
  const [cx, cy] = GEN.world(key), offY = (((cy * H) % 800) + 800) % 800, offX = (((cx * W) % 800) + 800) % 800;
  // Round 388 (owner: "the road tile is too big ... those puddles are huge"): a theme may draw a texture smaller (texScale).
  const sized = img => { const k = GEN.texScale && GEN.texScale[Object.keys(imgs).find(n => imgs[n] === img)]; if (!k || k === 1) return img;
    const ck = img.src + '@' + k; if (!chronoScaled[ck]) { const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); const cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high'; cg.drawImage(img, 0, 0, c.width, c.height); chronoScaled[ck] = c; } return chronoScaled[ck]; };
  // Round 581: a texture lines up across rooms by its own repeat. offX/offY assumed every texture repeats every 800px; the Sky Isles'
  // clouds (1880x1800 at 0.4: 752x720) didn't, so the sky broke along every room's edge
  const fill = (g, img) => { const t = sized(img), tw = t.width || t.naturalWidth || 800, th = t.height || t.naturalHeight || 800, ox = (((cx * W) % tw) + tw) % tw, oy = (((cy * H) % th) + th) % th;
    g.save(); g.translate(-ox, -oy); g.fillStyle = g.createPattern(t, 'repeat'); g.fillRect(ox, oy, W, H); g.restore(); };
  let pavingImg = GEN.topdown ? imgs['pavement-old'] : imgs.ground; // (the ground everything else stands on: Round 583)
  if (GEN.topdown) { fill(ctx, imgs['pavement-old']); ctx.fillStyle = GEN.groundDim || 'rgba(8,12,24,.5)'; /* Round 483: a theme's own light (Solaris is day) */ ctx.fillRect(0, 0, W, H); } else fill(ctx, imgs.ground);
  // Round 389 (owner: "use all the assets for neon aftermath, the rubble the puddles, the grass, everything should be
  // mixed"): a theme may lay a second texture over a first in soft patches from world-wide noise (GEN.mix: which
  // texture, over what, how much). Applied to the ground here and to the road and pavement below.
  const patches = (tag, period, cut) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff';
    const [wx, wy] = GEN.world(key), sd = chronoSeed();
    for (let y = 0; y < FG_ROWS; y++) for (let x = 0; x < FG_COLS; x++) { const v = chronoNoise(sd, tag, wx * FG_COLS + x, wy * FG_ROWS + y, period); if (v > cut) { g.globalAlpha = Math.min(1, (v - cut) * 9); g.beginPath(); g.arc((x + 0.5) * FG_CELL * K, (y + 0.5) * FG_CELL * K, FG_CELL * K * 1.05, 0, Math.PI * 2); g.fill(); } }
    const b = document.createElement('canvas'); b.width = W; b.height = H; const bg = b.getContext('2d'); bg.filter = 'blur(' + (10 * K) + 'px)'; bg.drawImage(c, 0, 0); return b; };
  const mixInto = (target, under, mix) => { const img = imgs[mix.tex]; if (!img) return; const m = patches(mix.tag, mix.period, mix.cut), layerC = document.createElement('canvas'); layerC.width = W; layerC.height = H;
    const lg = layerC.getContext('2d'); lg.drawImage(m, 0, 0); lg.globalCompositeOperation = 'source-in'; fill(lg, img); if (under) { lg.globalCompositeOperation = 'destination-in'; lg.drawImage(under, 0, 0); }
    target.drawImage(layerC, 0, 0); };
  if (!GEN.topdown) { for (const mix of (GEN.mix || []).filter(m => m.on === 'ground')) mixInto(ctx, null, mix);
  ctx.fillStyle = GEN.groundShade; ctx.fillRect(0, 0, W, H); }
  else { const sw = (typeof CITY_TD_ART !== 'undefined' ? CITY_TD_ART.sidewalk : []).map(n => cityArtPath('sidewalk', n)).filter(n => imgs[n] && imgs[n].naturalWidth);
    // Round 407 (owner: "sidewalk tile size is far too big"): drawn at 0.35, a paving tile about 90px across
    // Round 583 (owner: "3 seperate textures here not cleanly overlapping ... permanent procedural generation fixes"): a theme's
    // own scale for its paving picture wins over the surface list's default (the Sky Isles' deck was forced to 0.22 inside each
    // island beside 0.4 along its edges); genTexScale is the one answer, shared with the world contract test
    for (const n of sw) (GEN.texScale = GEN.texScale || {})[n] = genTexScale(n); // Round 423 (owner: "walk slabs and walk plates are too big"): per-picture scales // Round 420 (owner: "the road and curb tile scale should be smaller")
    // Round 408 (owner: blends between very different tiles "look horrible ... set rules so it cant happen again"; "find what
    // technique is used by modern 2d games"): as with autotiled terrain, a material change is a hard edge on the grid,
    // never a fade. Each block of the city (the ground the streets enclose) takes one paving, half of them the main one;
    // a block's edges run along its streets, so a paving only changes across a street.
    // Round 445 (owner: "textures clashing"): one paving for the whole city, picked by the journey's seed. A paving per
    // block (Round 408) put a pale paving beside a dark one across every alley.
    if (sw.length) { pavingImg = imgs[sw[chronoHash(chronoSeed() + ':paving') % sw.length]]; fill(ctx, pavingImg);
      ctx.fillStyle = GEN.pavingDim || 'rgba(8,12,24,.38)'; ctx.fillRect(0, 0, W, H); } } // the machinery sits back, so the roads read at a glance
  const layer = (grid, img, radius) => {
    const shape = chronoShape(grid, K, radius), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(shape, 0, 0); g.globalCompositeOperation = 'source-in'; fill(g, img);
    return { shape, art: c };
  };
  // Round 393 (owner: "curb corners need to be a bit more rounded"): blur a shape and cut it back at half strength, which
  // rounds its corners, the inside ones (where two roads meet) as well as the outside ones.
  // The shape's edge pixels are stretched outward first, so a road running off the room keeps its full width to the edge.
  const blurred = (src, r) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const P = Math.ceil(r * 3), e = document.createElement('canvas'); e.width = W + 2 * P; e.height = H + 2 * P; const eg = e.getContext('2d');
    eg.drawImage(src, P, P); eg.drawImage(src, 0, 0, 1, H, 0, P, P, H); eg.drawImage(src, W - 1, 0, 1, H, W + P, P, P, H); eg.drawImage(src, 0, 0, W, 1, P, 0, W, P); eg.drawImage(src, 0, H - 1, W, 1, P, H + P, W, P);
    g.filter = 'blur(' + r + 'px)'; g.drawImage(e, -P, -P); g.filter = 'none'; return c; };
  const smoothed = (src, r) => { const c = blurred(src, r), g = c.getContext('2d'); if (!g || !g.getImageData) return src; const d = g.getImageData(0, 0, W, H), a = d.data;
    for (let i = 3; i < a.length; i += 4) { a[i - 3] = a[i - 2] = a[i - 1] = 255; a[i] = Math.max(0, Math.min(255, (a[i] - 128) * 5 + 128)); }
    g.putImageData(d, 0, 0); return c; };
  // Round 393 (owner: "grass edges should also not be straight grass is more random"; "the water edge ... should look more
  // like a beachfront edge"): a shape's edge broken up by noise laid over the whole world in 20px cells (so it runs on
  // across rooms), then cut back sharply (`sharp`) or softly. `grow` pushes the edge outward in px (for a beach round water).
  const raggedNoise = {}, noiseAt = tag => { if (raggedNoise[tag]) return raggedNoise[tag]; const [wx, wy] = GEN.world(key), sd = chronoSeed(), c = document.createElement('canvas'); c.width = 41; c.height = 26;
      const g = c.getContext('2d'), d = g.createImageData(41, 26);
      for (let y = 0; y < 26; y++) for (let x = 0; x < 41; x++) { const gx = wx * 40 + x, gy = wy * 25 + y, v = chronoNoise(sd, tag, gx, gy, 5) * 0.62 + chronoNoise(sd, tag + '2', gx, gy, 1.7) * 0.38, i = (y * 41 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.round(v * 255); d.data[i + 3] = 255; }
      g.putImageData(d, 0, 0); const big = document.createElement('canvas'); big.width = W; big.height = H; const bg = big.getContext('2d'); bg.imageSmoothingEnabled = true; bg.drawImage(c, 0, 0, 41 * 20 * K, 26 * 20 * K);
      return raggedNoise[tag] = bg.getImageData ? bg.getImageData(0, 0, W, H).data : null; };
  const ragged = (src, tag, { blur = 22, amp = 0.7, sharp = 6, grow = 0, stretch = true } = {}) => {
    let base = src;
    if (typeof src === 'function') { // a terrain grid: drawn with the neighbours' cells round it, so an edge on a seam is ragged on both sides
      const P = Math.ceil(blur * K * 3 + grow * K), T = CG_CELL * K, n = Math.ceil(P / T), e = document.createElement('canvas'); e.width = W + 2 * P; e.height = H + 2 * P; const eg = e.getContext('2d'); eg.fillStyle = '#fff';
      for (let y = -n; y < CG_ROWS + n; y++) for (let x = -n; x < CG_COLS + n; x++) if (src(x, y)) eg.fillRect(P + x * T - grow * K, P + y * T - grow * K, T + 2 * grow * K, T + 2 * grow * K);
      const c = document.createElement('canvas'); c.width = W; c.height = H; const cg = c.getContext('2d'); cg.filter = 'blur(' + (blur * K) + 'px)'; cg.drawImage(e, -P, -P); cg.filter = 'none'; return cut(c, tag, amp, sharp, base);
    }
    if (grow) { base = document.createElement('canvas'); base.width = W; base.height = H; const bg = base.getContext('2d'); for (let a = 0; a < 16; a++) bg.drawImage(src, Math.round(Math.cos(a * Math.PI / 8) * grow * K), Math.round(Math.sin(a * Math.PI / 8) * grow * K)); }
    const bl = stretch ? blurred(base, blur * K) : (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.filter = 'blur(' + (blur * K) + 'px)'; g.drawImage(base, 0, 0); g.filter = 'none'; return c; })();
    return cut(bl, tag, amp, sharp, base); };
  const cut = (c, tag, amp, sharp, base) => { const g = c.getContext('2d'), nz = noiseAt(tag); if (!g || !g.getImageData || !nz) return typeof base === 'function' ? c : base;
    // the noise may move the edge, but never lift bare ground far from the shape above nothing
    const d = g.getImageData(0, 0, W, H), a = d.data, A = Math.min(amp, 1 - 1.3 / sharp);
    for (let i = 3; i < a.length; i += 4) { a[i - 3] = a[i - 2] = a[i - 1] = 255; a[i] = Math.max(0, Math.min(255, ((a[i] / 255 - 0.5) + (nz[i - 3] / 255 - 0.5) * A) * sharp * 255 + 128)); }
    g.putImageData(d, 0, 0); return c; };
  // Round 394: a shape "closed" by r room px: its inside corners turn on an arc of radius r (grown by r, then shrunk by r),
  // worked out exactly from distance fields at the room's own scale, with the room's edges run on past it.
  const closed = (src, r) => { const g0 = src.getContext('2d'); if (!g0 || !g0.getImageData) return src;
    const P = Math.ceil(2 * r + 4), w = 800 + 2 * P, h = 500 + 2 * P, small = document.createElement('canvas'); small.width = 800; small.height = 500;
    const sg = small.getContext('2d'); sg.drawImage(src, 0, 0, 800, 500); const a = sg.getImageData(0, 0, 800, 500).data, INF = 1e12;
    const f = new Float64Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const sx = Math.min(799, Math.max(0, x - P)), sy = Math.min(499, Math.max(0, y - P)); f[y * w + x] = a[(sy * 800 + sx) * 4 + 3] > 127 ? 0 : INF; }
    const edt = g => { const n = Math.max(w, h), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), line = (get, set, len) => {
        let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
        for (let q = 1; q < len; q++) { let sv; do { const p = v[k]; sv = ((get(q) + q * q) - (get(p) + p * p)) / (2 * q - 2 * p); if (sv <= z[k]) k--; else break; } while (k >= 0); k++; v[k] = q; z[k] = sv; z[k + 1] = INF; }
        k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + get(v[k]); } for (let q = 0; q < len; q++) set(q, d[q]); };
      for (let x = 0; x < w; x++) line(q => g[q * w + x], (q, val) => { g[q * w + x] = val; }, h);
      for (let y = 0; y < h; y++) line(q => g[y * w + q], (q, val) => { g[y * w + q] = val; }, w); return g; };
    const d1 = edt(f), f2 = new Float64Array(w * h); for (let i = 0; i < f2.length; i++) f2[i] = d1[i] <= r * r ? INF : 0; // the grown shape's outside
    const d2 = edt(f2), out = sg.createImageData(800, 500);
    for (let y = 0; y < 500; y++) for (let x = 0; x < 800; x++) { const i = (y * 800 + x) * 4, v = Math.sqrt(d2[(y + P) * w + x + P]) - r + 0.5; out.data[i] = out.data[i + 1] = out.data[i + 2] = 255; out.data[i + 3] = Math.max(0, Math.min(255, Math.round(v * 255))); }
    sg.putImageData(out, 0, 0); const c = document.createElement('canvas'); c.width = W; c.height = H; const cg = c.getContext('2d'); cg.imageSmoothingEnabled = true; cg.drawImage(small, 0, 0, W, H);
    cg.globalCompositeOperation = 'source-over'; cg.drawImage(src, 0, 0); return c; };
  const ring = (pic, r) => { for (let a = 0; a < 8; a++) ctx.drawImage(pic, Math.round(Math.cos(a * Math.PI / 4) * r), Math.round(Math.sin(a * Math.PI / 4) * r)); };
  const terrain = chronoTerrain(chronoSeed(), key), any = f => { for (let y = -1; y <= CG_ROWS; y++) for (let x = -1; x <= CG_COLS; x++) if (f(x, y)) return true; return false; };
  if (!GEN.topdown && any(terrain.pipes)) { // a bed of pipes, sunk a little into the machinery
    const s = layer(terrain.pipes, imgs.pipes, 24);
    // Round 393 (owner: "transitions between tiles are not great"): a theme with `feather` blends the bed into the ground
    // over a soft edge instead of a hard rim.
    if (GEN.feather) { const m = ragged(terrain.pipes, 'grass', { blur: 30, amp: 0.8, sharp: 9 }), g = m.getContext('2d'); g.globalCompositeOperation = 'source-in'; fill(g, imgs.pipes); ctx.drawImage(m, 0, 0); }
    else { ring(chronoTint(s.shape, GEN.bedRim[0]), 5); ring(chronoTint(s.shape, GEN.bedRim[1]), 2); ctx.drawImage(s.art, 0, 0); }
  }
  cityEdgeMask = GEN.topdown ? (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; })() : null; cityKerbLayer = null;
  // (Round 489: defined before the coast, which cuts the sand under the road exactly as the road will be drawn)
  const drawFloor = (grow0) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'square'; g.lineJoin = 'miter'; g.miterLimit = 4; let grow = grow0, G = grow * K;
    // A theme with `round` (the city: "make the roads look more like roads, they are too sharp") turns every corner on an
    // arc: road bends, and the corners of hubs and squares.
    const R = (GEN.round || 0) * K, turn = (pts, close) => { g.beginPath(); const n = pts.length, P = i => pts[((i % n) + n) % n];
      if (!R) { pts.forEach(([x, y], i) => i ? g.lineTo(x * K, y * K) : g.moveTo(x * K, y * K)); if (close) g.closePath(); return; }
      if (close) { const a = P(-1), b = P(0); g.moveTo((a[0] + b[0]) / 2 * K, (a[1] + b[1]) / 2 * K); for (let i = 0; i < n; i++) { const c = P(i), d = P(i + 1); g.arcTo(c[0] * K, c[1] * K, (c[0] + d[0]) / 2 * K, (c[1] + d[1]) / 2 * K, Math.min(R, Math.hypot(d[0] - c[0], d[1] - c[1]) * K / 2)); } g.closePath(); }
      else { g.moveTo(pts[0][0] * K, pts[0][1] * K); for (let i = 1; i < n - 1; i++) { const a = pts[i - 1], c = pts[i], d = pts[i + 1]; g.arcTo(c[0] * K, c[1] * K, d[0] * K, d[1] * K, Math.min(R * 1.6, Math.hypot(c[0] - a[0], c[1] - a[1]) * K / 2, Math.hypot(d[0] - c[0], d[1] - c[1]) * K / 2)); } g.lineTo(pts[n - 1][0] * K, pts[n - 1][1] * K); } };
    if (R) { g.lineCap = 'round'; g.lineJoin = 'round'; }
    const box = (x0, y0, x1, y1, r) => { const rr = (r + grow) * K, a = x0 * K - G, b = y0 * K - G, c2 = x1 * K + G, d = y1 * K + G; g.beginPath(); g.moveTo(a + rr, b);
      g.arcTo(c2, b, c2, d, rr); g.arcTo(c2, d, a, d, rr); g.arcTo(a, d, a, b, rr); g.arcTo(a, b, c2, b, rr); g.closePath(); g.fill(); };
    for (const sh of plan.shapes) {
      if (sh.pave) continue;
      grow = grow0 && GEN.alley && sh.main === false ? Math.min(grow0, GEN.alleyPave || 0) : grow0; G = grow * K; // an alley has a narrow kerb, not a pavement
      if (sh.t === 'rect' && GEN.square) { // a door's stub: run on past the room's edge, so its rounded ends fall outside the room
        const e = 3 * grow + 60, x0 = sh.x <= 0 ? -e : sh.x, y0 = sh.y <= 0 ? -e : sh.y, x1 = sh.x + sh.w >= 800 ? 800 + e : sh.x + sh.w, y1 = sh.y + sh.h >= 500 ? 500 + e : sh.y + sh.h; box(x0, y0, x1, y1, 0); }
      else if (sh.t === 'rect') g.fillRect(sh.x * K - G, sh.y * K - G, sh.w * K + 2 * G, sh.h * K + 2 * G);
      else if (sh.t === 'poly' && GEN.square) { // Round 393 (owner: "just go to straight roads, 90 degree angle corners ... don't have any odd shapes"): a hub is its box
        // Round 394 (owner: "round the curb corners more"): its corners turn on an arc, and the pavement's on the same centre
        // an arc wider, so the curb keeps one width round the corner.
        const xs = sh.pts.map(p => p[0]), ys = sh.pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
        box(x0, y0, x1, y1, GEN.cornerR ? Math.min(GEN.cornerR, (x1 - x0) / 4, (y1 - y0) / 4) : Math.min(50, (x1 - x0) / 2, (y1 - y0) / 2)); } // Round 445: the city's crossings, squares and dead ends turn on the same modest radius as its street corners (a dead-end alley ended in a pill, a boss's square in a blob)
      else if (sh.t === 'poly') { turn(sh.pts, true); g.fill(); if (G) { g.lineWidth = 2 * G; g.stroke(); } }
      else if (GEN.square) { g.save(); g.lineCap = GEN.alley ? 'butt' : 'round'; g.lineJoin = 'round'; /* Round 417: flat road ends; the crossing and door stubs cover the joins */ g.lineWidth = sh.w * K + 2 * G; g.beginPath(); sh.pts.forEach(([x, y], i) => i ? g.lineTo(x * K, y * K) : g.moveTo(x * K, y * K)); g.stroke(); g.restore(); }
      else { g.lineWidth = sh.w * K + 2 * G; turn(sh.pts, false); g.stroke(); }
    }
    return c; };
  // Round 489: whether a street cell of the world is painted as road in this room. The road painter lays road only where the
  // plan's own drawing covers a cell's middle, so a stub one cell deep is never painted; the coast below used to treat it as
  // street all the same (no sand there), leaving a square of bare paving framed by the beach's lip. Every part that needs to
  // know where the road is (the coast's sand, the cut under the road) asks this, the one answer.
  let roadDrawnMemo = null;
  const [rdQx, rdQy] = GEN.world(key); /* (Round 850: once, not per pixel: the coast asks for every pixel) */ const roadDrawnCell = (X, Y) => { const qx = rdQx, qy = rdQy, cx = X - qx * FG_COLS, cy = Y - qy * FG_ROWS; if (cx < 0 || cy < 0 || cx >= FG_COLS || cy >= FG_ROWS) return true;
    if (!plan.floor[cy * FG_COLS + cx]) return false;
    if (!roadDrawnMemo) { const fs = drawFloor(0), vec = GEN.square ? closed(fs, GEN.cornerR || GEN.pavement + 30) : fs; roadDrawnMemo = vec.getContext('2d').getImageData(0, 0, W, H).data; }
    return roadDrawnMemo[(Math.round((cy + 0.5) * FG_CELL * K) * W + Math.round((cx + 0.5) * FG_CELL * K)) * 4 + 3] > 127; };
  let skyPainted = null; // (Round 608) the sky as painted (tests/sky-bridges.cjs)
  let skyMaskKept = null; // (Round 841) where the sky is (tests/sky-bridges.cjs)
  let coastBeachMask = null, coastLipDraw = null, coastWallDraw = null, coastSandCell = null; // (Round 461) for the streets drawn later: their kerbs stop at the sand, the lip runs on along them
  if (any(terrain.chasm) && GEN.beach && GEN.topdown) {
    // Round 412 (owner: "sand and grass tiles still do not transition well"): as in autotiled games, the coast keeps to the
    // grid: water cells, then a band of sand exactly one cell wide, with a shoreline strip (CITY_TD_ART.shore: concrete
    // crumbling into the sand) laid along every straight edge where the sand meets the paving, and a foam line along the water.
    const T = CG_CELL, W8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], isW = (x, y) => terrain.chasm(x, y), isS = (x, y) => !isW(x, y) && W8.some(([a, b]) => isW(x + a, y + b));
    const sandReach = GEN.coastWall && GEN.worldLots ? genCoastSand(chronoSeed()) : null; // Round 509: one answer for the whole city
    // Round 423 (owner: "our water texture needs improvement, it repeats too much"): the water is drawn larger, and a second
    // copy, turned a quarter and mirrored and shifted, is laid over it in soft patches from world-wide noise, so the
    // picture's repeat no longer lines up into a visible grid.
    const waterFill = g => { fill(g, imgs.chasm); const img = sized(imgs.chasm), m = patches('water2', 4, 0.42), c = document.createElement('canvas'); c.width = W; c.height = H; const cg = c.getContext('2d');
      cg.drawImage(m, 0, 0); cg.globalCompositeOperation = 'source-in'; const p = cg.createPattern(img, 'repeat'); const [vx, vy] = GEN.world(key);
      const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight, md = (a, b) => ((a % b) + b) % b; // (Round 581: turned a quarter, it repeats every ih across and iw down)
      if (p.setTransform) p.setTransform(new DOMMatrix().translate(-md(vx * W, ih) - 517, -md(vy * H, iw) - 311).rotate(90).scale(-1, 1)); cg.fillStyle = p; cg.fillRect(0, 0, W, H);
      g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.85; g.drawImage(c, 0, 0); g.restore(); };
    // Round 446 (owner: "design a better beach and water algorithm, our beach and water looks terrible"). The coast used to
    // be the sea's 50px cells with their corners rounded: a staircase of square notches, a sand band of one fixed width, flat
    // dark water and a hard line where they met. Now:
    //   1. Two smooth fields are worked out per room px from the whole world's cells (so they run on across room edges):
    //      `v`, the sea's cells blurred (three box passes, about 22px), and `sv`, the same for the sea and the ring of cells
    //      round it. A little world-wide noise wobbles both. Blurring turns the notches into bays and headlands.
    //   2. The shoreline is where v = 0.5; the sand runs to where sv = 0.5 (so it is wider in bays, narrower on points).
    //   3. The water has depth: full texture far out, darker with distance, a band of pale teal shallows at the shore.
    //   4. The sand has a darker wet band at the water, and a thin broken line of foam where the two meet, with a fainter
    //      second line a little way out. No border strip between water and sand (owner, Round 417).
    // The sea's cells still decide where you can walk; the drawn shore keeps within a few px of them.
    const coast = (() => { const P = 66, R = 22, w = 800 + 2 * P, h = 500 + 2 * P, V = new Float32Array(w * h), SV = new Float32Array(w * h), tmp = new Float32Array(w * h);
      const cw = Math.ceil(w / T) + 2, c0 = Math.floor(-P / T), cellW = new Uint8Array(cw * (Math.ceil(h / T) + 2)), cellS = new Uint8Array(cellW.length);
      for (let cy = 0; cy * cw < cellW.length; cy++) for (let cx = 0; cx < cw; cx++) { const wv = isW(cx + c0, cy + c0); cellW[cy * cw + cx] = wv ? 1 : 0; cellS[cy * cw + cx] = wv || isS(cx + c0, cy + c0) ? 1 : 0; }
      for (let y = 0; y < h; y++) { const cy = Math.floor((y - P) / T) - c0; for (let x = 0; x < w; x++) { const ci = cy * cw + Math.floor((x - P) / T) - c0; V[y * w + x] = cellW[ci]; SV[y * w + x] = cellS[ci]; } }
      const box = (a) => { for (let pass = 0; pass < 3; pass++) { // three box blurs: close to a Gaussian
          for (let y = 0; y < h; y++) { let sum = 0; const o = y * w; for (let x = -R; x <= R; x++) sum += a[o + Math.max(0, Math.min(w - 1, x))];
            for (let x = 0; x < w; x++) { tmp[o + x] = sum / (2 * R + 1); sum += a[o + Math.min(w - 1, x + R + 1)] - a[o + Math.max(0, x - R)]; } }
          for (let x = 0; x < w; x++) { let sum = 0; for (let y = -R; y <= R; y++) sum += tmp[Math.max(0, Math.min(h - 1, y)) * w + x];
            for (let y = 0; y < h; y++) { a[y * w + x] = sum / (2 * R + 1); sum += tmp[Math.min(h - 1, y + R + 1) * w + x] - tmp[Math.max(0, y - R) * w + x]; } } } };
      box(V); box(SV);
      // Round 461 (owner: "remove these pieces where road tile is underneath sticking out onto the beach"): the bare shore
      // ground (the city's no-build margin by the sea) left between the sand and a street or a lot. A pocket of it under
      // 6000 px² (a bump between the beach and the road) becomes sand, grown 6px under the sand's edge so the beach's
      // wobble leaves no sliver; larger stretches stay paving (promenades, squares). Found over the room and 66px round it.
      const pocket = new Uint8Array(w * h), dry = new Uint8Array(w * h); /* dry: Round 479, no beach or sea here whatever the noise adds later */ if (GEN.coastCrisp && GEN.worldLots) { const wl = genWorld(chronoSeed()), [qx, qy] = GEN.world(key), FC = FG_CELL;
        const kind = (x, y) => { const X = qx * 800 + x - P, Y = qy * 500 + y - P, cx = Math.floor(X / FC), cy = Math.floor(Y / FC); if (cx < 0 || cy < 0 || cx >= wl.CW || cy >= wl.CH) return 9; const v = wl.cell[cy * wl.CW + cx];
          if (v === 2 && !roadDrawnCell(cx, cy)) return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => wl.cell[(cy + b) * wl.CW + cx + a] === 3) ? 3 : 1; return v; }; // (Round 489: a street the road doesn't paint is shore by the sea, ground elsewhere)
        // Round 479: sand cut off from the water by a street (a street along the coast covers the sea's first cells, and the band
        // of sand round them then lay on its far side, inside the block) is paving: a stretch of sand not touching visible water
        // without crossing a street is dropped
        { // first the water: a patch of sea cut off from the open sea by a street (the smooth coast bulging past a street
          // laid over the sea's edge) is dry land; the open sea is what reaches the edge of the area worked out
          const wet0 = new Uint8Array(w * h), seenW = new Uint8Array(w * h), qw = new Int32Array(w * h);
          for (let i = 0; i < w * h; i++) { const x = i % w; wet0[i] = V[i] >= 0.5 && kind(x, (i - x) / w) !== 2 ? 1 : 0; }
          for (let s0 = 0; s0 < w * h; s0++) { if (!wet0[s0] || seenW[s0]) continue; let qh = 0, qt = 0, open = false; qw[qt++] = s0; seenW[s0] = 1;
            while (qh < qt) { const i = qw[qh++], x = i % w, y = (i - x) / w; if (x === 0 || y === 0 || x === w - 1 || y === h - 1) open = true;
              for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < w * h && Math.abs((j % w) - x) <= 1 && wet0[j] && !seenW[j]) { seenW[j] = 1; qw[qt++] = j; } }
            if (!open && !GEN.softBanks) for (let n = 0; n < qt; n++) { V[qw[n]] = 0.2; SV[qw[n]] = 0.2; dry[qw[n]] = 1; } } } // (Round 514: not a river: roads cross it on bridges, every stretch stays water)
        { const sand = new Uint8Array(w * h), seen2 = new Uint8Array(w * h), q2 = new Int32Array(w * h);
          for (let i = 0; i < w * h; i++) { const x = i % w, y = (i - x) / w; sand[i] = SV[i] >= 0.5 && V[i] < 0.5 && kind(x, y) !== 2 ? 1 : 0; }
          for (let s0 = 0; s0 < w * h; s0++) { if (!sand[s0] || seen2[s0]) continue; let qh = 0, qt = 0, wet = false; q2[qt++] = s0; seen2[s0] = 1;
            while (qh < qt) { const i = q2[qh++], x = i % w;
              for (const j of [i - 1, i + 1, i - w, i + w]) { if (j < 0 || j >= w * h || Math.abs((j % w) - x) > 1) continue; if (V[j] >= 0.5 && kind(j % w, (j - (j % w)) / w) !== 2) wet = true; if (sand[j] && !seen2[j]) { seen2[j] = 1; q2[qt++] = j; } } }
            if (!wet) for (let n = 0; n < qt; n++) { SV[q2[n]] = 0; dry[q2[n]] = 1; } } }
          for (let i = 0; i < w * h; i++) if (V[i] < 0.5 && SV[i] >= 0.5) { const x = i % w; if (kind(x, (i - x) / w) === 2) { SV[i] = 0.49; dry[i] = 1; } } // (no sand under a street: the street is drawn over it, and the hidden sand's edge drew a scrap of lip into the block)
        const nearSt = (x, y) => kind(x - 25, y) === 2 || kind(x + 25, y) === 2 || kind(x, y - 25) === 2 || kind(x, y + 25) === 2 || kind(x - 18, y - 18) === 2 || kind(x + 18, y - 18) === 2 || kind(x - 18, y + 18) === 2 || kind(x + 18, y + 18) === 2;
        const bare = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; bare[i] = SV[i] < 0.5 && kind(x, y) === 3 ? 1 : 0; } void nearSt;
        const seen = new Uint8Array(w * h), q = new Int32Array(w * h);
        for (let s0 = 0; s0 < w * h; s0++) { if (!bare[s0] || seen[s0]) continue; let qh = 0, qt = 0, edge = false; q[qt++] = s0; seen[s0] = 1;
          while (qh < qt) { const i = q[qh++], x = i % w, y = (i - x) / w; if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
            for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < w * h && !seen[j] && bare[j] && Math.abs((j % w) - x) <= 1) { seen[j] = 1; q[qt++] = j; } }
          let touches = false; for (let n = 0; n < qt && !touches; n++) { const i = q[n]; for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < w * h && !bare[j] && SV[j] >= 0.5 && kind(j % w, (j - (j % w)) / w) === 3) { touches = true; break; } }
          if (qt < 6000 && !edge && touches) for (let n = 0; n < qt; n++) pocket[q[n]] = 1; } // Round 479: only a pocket touching the beach becomes sand (one hemmed in by streets and lots far from the sand showed as a stray strip of sand)
        for (let pass = 0; pass < 6; pass++) { const add = []; for (let i = w; i < w * h - w; i++) if (!pocket[i] && SV[i] >= 0.5 && kind(i % w, (i - (i % w)) / w) === 3 && (pocket[i - 1] || pocket[i + 1] || pocket[i - w] || pocket[i + w])) add.push(i); for (const i of add) pocket[i] = 1; } }
      // noise on a 10px grid over the world, read between its points
      const [nwx, nwy] = GEN.world(key), sd = chronoSeed(), G = 10, gw = Math.ceil(800 / G) + 2, gh = Math.ceil(500 / G) + 2, n1 = new Float32Array(gw * gh), n2 = new Float32Array(gw * gh), n3 = new Float32Array(gw * gh);
      for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const X = nwx * 800 + gx * G, Y = nwy * 500 + gy * G; n1[gy * gw + gx] = chronoNoise(sd, 'coast', X, Y, 90) - 0.5; n2[gy * gw + gx] = chronoNoise(sd, 'coast2', X, Y, 26) - 0.5; n3[gy * gw + gx] = chronoNoise(sd, 'foam', X, Y, 14); }
      const lerp = (a, x, y) => { const fx = x / G, fy = y / G, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, i = y0 * gw + x0; return (a[i] * (1 - tx) + a[i + 1] * tx) * (1 - ty) + (a[i + gw] * (1 - tx) + a[i + gw + 1] * tx) * ty; };
      const crisp = !!GEN.coastCrisp, MW = crisp ? W : 800, MH = crisp ? H : 500, sK = crisp ? K : 1;
      const mk = () => { const c = document.createElement('canvas'); c.width = MW; c.height = MH; const g = c.getContext('2d'), d = g.createImageData(MW, MH); return { c, g, d }; };
      // (Round 461) the fields at room px, noise added; read between px for each canvas px when crisp
      const VF = new Float32Array(801 * 501), SF = new Float32Array(801 * 501), NF = new Float32Array(801 * 501), PF = new Float32Array(801 * 501);
      for (let y = 0; y <= 500; y++) for (let x = 0; x <= 800; x++) { const o = (Math.min(y, h - P - 1) + P) * w + Math.min(x, w - P - 1) + P, a = lerp(n1, Math.min(x, 799), Math.min(y, 499)), b = lerp(n2, Math.min(x, 799), Math.min(y, 499)); VF[y * 801 + x] = dry[o] ? Math.min(0.3, V[o]) : V[o] + a * 0.16 + b * 0.07; SF[y * 801 + x] = dry[o] ? Math.min(0.3, SV[o]) : SV[o] + a * 0.2 + b * 0.05; NF[y * 801 + x] = lerp(n3, Math.min(x, 799), Math.min(y, 499)); PF[y * 801 + x] = pocket[o]; }
      if (GEN.coastCrisp && GEN.worldLots) { // Round 479: the same rule once more on the final fields (the noise can lift sand just outside a cleared stretch back over the line, leaving a sliver): sand that can't reach water without crossing a street goes
        const wlF = genWorld(chronoSeed()), [fx, fy] = GEN.world(key), st = (x, y) => wlF.cell[Math.floor((fy * 500 + y) / FG_CELL) * wlF.CW + Math.floor((fx * 800 + x) / FG_CELL)] === 2, N = 801 * 501;
        const sd2 = new Uint8Array(N), sn = new Uint8Array(N), qq = new Int32Array(N);
        for (let i = 0; i < N; i++) { const x = i % 801, y = (i - x) / 801; sd2[i] = SF[i] >= 0.5 && VF[i] < 0.5 && !st(Math.min(x, 799), Math.min(y, 499)) ? 1 : 0; }
        for (let s0 = 0; s0 < N; s0++) { if (!sd2[s0] || sn[s0]) continue; let qh = 0, qt = 0, wet = false; qq[qt++] = s0; sn[s0] = 1;
          while (qh < qt) { const i = qq[qh++], x = i % 801, y = (i - x) / 801; if (x === 0 || y === 0 || x === 800 || y === 500) wet = true; /* Round 811 (owner: a square of paving cut into the beach at a room's corner): sand running off the room's edge may reach water in the next room; the windowed rule above (66px round the room) has already judged it, so it stays */
            for (const j of [i - 1, i + 1, i - 801, i + 801]) { if (j < 0 || j >= N || Math.abs((j % 801) - x) > 1) continue; const jx = j % 801, jy = (j - jx) / 801;
            if (VF[j] >= 0.5 && !st(Math.min(jx, 799), Math.min(jy, 499))) wet = true; if (sd2[j] && !sn[j]) { sn[j] = 1; qq[qt++] = j; } } }
          if (!wet) for (let n = 0; n < qt; n++) SF[qq[n]] = Math.min(SF[qq[n]], 0.3); } }
      // Round 509: the minimum beach holds against the water as drawn (the smooth shoreline can lie past the sea's cells): the
      // sea field is held under the shoreline within GEN.beachMin cells of any paving, so the sand in front of the sea wall is
      // never narrower than that; the water's edge stays smooth (distance to the paving cells, not to a staircase)
      // Round 510 (owner: "i do want the sand to be uneven", "the sand should be wider or further out"): the beach in front of
      // the wall is GEN.beachWide px deep on average, its water's edge wobbling by up to GEN.beachWobble px either way (world
      // noise, so it runs on across rooms), never under GEN.beachMin cells. The distance to the paving is worked out on a 5px
      // grid and read between.
      if (sandReach && GEN.beachMin) { const BW = GEN.beachWide || GEN.beachMin * FG_CELL, WB = GEN.beachWobble || 0, BMn = GEN.beachMin * FG_CELL, RC = Math.ceil((BW + WB) / FG_CELL) + 1;
        const [bq, br] = GEN.world(key), bx0 = bq * FG_COLS, by0 = br * FG_ROWS, PW = FG_COLS + 2 * RC, PH = FG_ROWS + 2 * RC, pav = new Uint8Array(PW * PH), pl = [];
        for (let v = 0; v < PH; v++) for (let u = 0; u < PW; u++) if (!sandReach(bx0 + u - RC, by0 + v - RC)) { pav[v * PW + u] = 1; }
        const DG = 5, dw = 800 / DG + 1, dh = 500 / DG + 1, D = new Float32Array(dw * dh);
        for (let gy = 0; gy < dh; gy++) for (let gx = 0; gx < dw; gx++) { const x = gx * DG, y = gy * DG, cx = Math.floor(Math.min(x, 799) / FG_CELL), cy = Math.floor(Math.min(y, 499) / FG_CELL); let d = 1e9;
          for (let b = -RC; b <= RC; b++) for (let a = -RC; a <= RC; a++) { const u = cx + a + RC, v = cy + b + RC; if (u < 0 || v < 0 || u >= PW || v >= PH || !pav[v * PW + u]) continue;
            const X0 = (cx + a) * FG_CELL, Y0 = (cy + b) * FG_CELL, dx = Math.max(X0 - x, 0, x - X0 - FG_CELL), dy = Math.max(Y0 - y, 0, y - Y0 - FG_CELL), dd = dx * dx + dy * dy; if (dd < d) d = dd; }
          D[gy * dw + gx] = d < 1e9 ? Math.sqrt(d) : 1e4; }
        const dAt = (x, y) => { const fx = x / DG, fy = y / DG, x0 = Math.min(dw - 2, Math.floor(fx)), y0 = Math.min(dh - 2, Math.floor(fy)), tx = fx - x0, ty = fy - y0, k = y0 * dw + x0; return (D[k] * (1 - tx) + D[k + 1] * tx) * (1 - ty) + (D[k + dw] * (1 - tx) + D[k + dw + 1] * tx) * ty; };
        for (let y = 0; y <= 500; y++) for (let x = 0; x <= 800; x++) { const d = dAt(x, y); if (d > BW + WB + 40) continue; const i = y * 801 + x;
          const reach = Math.max(BMn, BW + WB * 2 * lerp(n1, Math.min(x, 799), Math.min(y, 499)) + WB * 0.6 * lerp(n2, Math.min(x, 799), Math.min(y, 499)));
          VF[i] = Math.min(VF[i], 0.5 + (d - reach) / 30); } }
      const bil = (F, x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0, i = y0 * 801 + x0; return (F[i] * (1 - tx) + F[i + 1] * tx) * (1 - ty) + (F[i + 801] * (1 - tx) + F[i + 802] * tx) * ty; };
      const [caQ, caR] = GEN.world(key); /* (Round 850: once, not per pixel) */ const cellAt = (x, y) => { if (sandReach) { const q = caQ, r = caR; return sandReach(q * FG_COLS + Math.floor(x / FG_CELL), r * FG_ROWS + Math.floor(y / FG_CELL)) ? 1 : 0; } const cy = Math.floor(y / T), cx = Math.floor(x / T); return cellS[(cy - c0 + Math.floor(P / T) * 0 + 0) * cw + cx - c0] ; };
      const sea = mk(), beach = mk(), shallow = mk(), deep = mk(), wet = mk(), foam = mk(), cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
      const straight = !!(GEN.coastStraight || GEN.coastWall) /* Round 507: the sea wall stands on the cells' straight edges */, sharp = 50 * sK;
      for (let Y = 0; Y < MH; Y++) for (let X = 0; X < MW; X++) { const x = sK > 1 ? Math.min(799.999, Math.max(0, (X + 0.5) / sK - 0.5)) : X, y = sK > 1 ? Math.min(499.999, Math.max(0, (Y + 0.5) / sK - 0.5)) : Y /* (off: the same room px as before) */, v = bil(VF, Math.max(0, x), Math.max(0, y)), sv = bil(SF, Math.max(0, x), Math.max(0, y)), i = (Y * MW + X) * 4;
        // (Round 461, straight) the paving ends on the cells' own straight edges, as a sea wall: the beach is the sea's cells and the ring round them
        const inSea = cl((v - 0.5) * sharp + 0.5), inBeach = Math.max(inSea, straight ? (cellAt(x + 0.0001, y + 0.0001) ? 1 : 0) : Math.max(cl((sv - 0.5) * sharp + 0.5), cl((bil(PF, x, y) - 0.5) * 2 * sK + 0.5)));
        for (const m of [sea, beach, shallow, deep, wet, foam]) m.d.data[i] = m.d.data[i + 1] = m.d.data[i + 2] = 255;
        sea.d.data[i + 3] = inSea * 255; beach.d.data[i + 3] = inBeach * 255;
        shallow.d.data[i + 3] = inSea * Math.pow(cl(1 - (v - 0.5) / 0.5), 1.6) * 255;           // strongest at the shore, gone about 30px out
        deep.d.data[i + 3] = inSea * cl((v - 0.8) / 0.2) * 255;                  // the open sea, darker
        wet.d.data[i + 3] = (1 - inSea) * cl(1 - (0.5 - v) / 0.24) * 255;         // wet sand: about 14px up the beach
        const f = bil(NF, Math.max(0, x), Math.max(0, y)), line = cl(1 - Math.abs(v - 0.505) / 0.03) * cl((f - 0.3) * 4), swash = cl(1 - Math.abs(v - 0.66) / 0.016) * cl((f - 0.5) * 5) * 0.45;
        foam.d.data[i + 3] = Math.max(line, swash) * 255; }
      const up = m => { m.g.putImageData(m.d, 0, 0); if (MW === W) return m.c; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(m.c, 0, 0, W, H); return c; };
      return { sea: up(sea), beach: up(beach), shallow: up(shallow), deep: up(deep), wet: up(wet), foam: up(foam) }; })();
    const tintIn = (mask, paint) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(mask, 0, 0); g.globalCompositeOperation = 'source-in'; paint(g); return c; };
    const flat = (mask, col) => tintIn(mask, g => { g.fillStyle = col; g.fillRect(0, 0, W, H); });
    const beach = coast.beach;
    // Round 583: a beach of the very picture the paving is (the Sky Isles' deck beside the open sky) is no beach: drawn again,
    // darkened, it only showed as a blotchy seam. It is left as the paving.
    // Round 583 (owner: "theres no beach in sky isles ... create a new rule for sky edges"): GEN.skyEdge, a world whose land
    // floats: an island ends at its rail (GEN.isleEdge), straight onto the open sky, with no beach, wet sand or foam between.
    const sameAsPaving = genSamePicture(imgs.sand, pavingImg);
    if (!GEN.skyEdge && !sameAsPaving) ctx.drawImage(tintIn(beach, g => { fill(g, imgs.sand); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8,12,24,.06)'; g.fillRect(0, 0, W, H); }), 0, 0);
    if (GEN.plainSea) { // Round 553: the Sky Isles' sky is clouds as painted: no wet sand, water tint, depth, shallows or foam
      // Round 583 (owner: "edges still no good here next to sky"): with GEN.skyEdge the sky is exactly the cells that aren't land, the
      // line the island's rail runs along (not the coast's smooth fields, which left a soft band of deck outside the rail); the walk
      // mask reads the same cells (genSeaDrawn)
      const skyMask = GEN.skyEdge ? genSkyEdgeMask(key, W, H, K) : coast.sea;
      // (Round 608: painted on its own canvas and kept as skyPainted: tests/sky-bridges.cjs reads where the sky is)
      skyMaskKept = skyMask;
      skyPainted = document.createElement('canvas'); skyPainted.width = W; skyPainted.height = H;
      skyPainted.getContext('2d').drawImage(tintIn(skyMask, g => waterFill(g)), 0, 0);
      genSkyIslets(skyPainted.getContext('2d'), key, skyMask, K, W, H, imgs); // Round 841: distant islets, under the clouds
      genSkyClouds(skyPainted.getContext('2d'), key, skyMask, K, W, H, imgs);
      genSkyUndersides(skyPainted.getContext('2d'), key, skyMask, K, W, H, imgs); // Round 841: the rock under the islands
      genSkyTraffic(skyPainted.getContext('2d'), key, skyMask, K, W, H, imgs); // Round 842: hover traffic over the clouds
      ctx.drawImage(skyPainted, 0, 0);
      // Round 556 (owner: "we need edges where the ground meets open sky"): an edge strip on every seam between ground (a road
      // counts as ground, so a bridge's sides are left to its own parapet) and open sky, on the 25px grid by the 3x3 bitmask
      // (cityGridKerb: one piece per straight run, an arc per corner), drawn after the streets like the sea wall; street kerbs
      // stop short of it (never an edge on an edge)
      const ea = GEN.isleEdge && (() => { const [sl, n] = GEN.isleEdge; return imgs[cityArtPath(sl, n)]; })();
      if (ea && ea.naturalWidth) { const eaT = GEN.skyEdge ? genEdgeTrim(ea) : ea; const [gq, gr] = GEN.world(key), gx = gq * FG_COLS, gy = gr * FG_ROWS, wl4 = genWorld(chronoSeed()), sd4 = chronoSeed();
        const landC = (X, Y) => (X >= 0 && Y >= 0 && X < wl4.CW && Y < wl4.CH && wl4.cell[Y * wl4.CW + X] === 2) || !GEN.hole(sd4, Math.floor(X / 2), Math.floor(Y / 2));
        coastSandCell = (X, Y) => !landC(X, Y);
        const roadC = (X, Y) => X >= 0 && Y >= 0 && X < wl4.CW && Y < wl4.CH && wl4.cell[Y * wl4.CW + X] === 2, T4 = GEN.isleEdgeT || 16;
        // (no edge along a road: a road over the sky has its own rails, and one beside the sky its kerb; the strip lies wholly on
        // the island, moved in by half its width)
        coastWallDraw = () => { for (const cx2 of [ctx, cityEdgeMask && cityEdgeMask.getContext('2d')]) if (cx2) cityGridKerb(cx2, landC, gx, gy, FG_COLS, FG_ROWS, FG_CELL, GEN.skyEdge ? 0 : 14, K, eaT, T4, gq * 800, gr * 500, (X, Y) => !roadC(X, Y), T4 / 2); }; } }
    else { ctx.save(); ctx.globalAlpha = 0.55; ctx.drawImage(flat(coast.wet, '#0a1420'), 0, 0); ctx.restore();                       // wet sand
    ctx.drawImage(tintIn(coast.sea, g => { waterFill(g); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(30,70,110,.16)'; g.fillRect(0, 0, W, H); }), 0, 0);
    ctx.save(); ctx.globalAlpha = 0.28; ctx.drawImage(flat(coast.deep, '#02040e'), 0, 0); ctx.restore();                      // deep water
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.42; ctx.drawImage(flat(coast.shallow, '#2a7f8e'), 0, 0); ctx.restore(); // shallows
    ctx.save(); ctx.globalAlpha = 0.5; ctx.drawImage(flat(coast.foam, '#d7ecee'), 0, 0); ctx.restore(); }                   // foam
    const shoreArt = typeof CITY_TD_ART !== 'undefined' ? (CITY_TD_ART['waterfront-edge'] || []).map(n => imgs[cityArtPath('waterfront-edge', n)]).find(i => i && i.naturalWidth) : null;
    const [wx0, wy0] = GEN.world(key);
    if (GEN.coastLip) { // Round 461: no strip: the paving ends in a drawn concrete lip, crisp at canvas resolution, with a soft shadow on the sand
      const cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
      const grow = (src, r) => { const c = cv(), g = c.getContext('2d'); for (let a = 0; a < 16; a++) for (const rr of [r, r * 0.5]) g.drawImage(src, Math.cos(a * Math.PI / 8) * rr, Math.sin(a * Math.PI / 8) * rr); g.drawImage(src, 0, 0); return c; };
      // sand: the sand that shows; caster: what throws the shadow onto it (all of the rest, or only the streets later)
      const lipWith = (sand, caster) => { const out = cv(), og = out.getContext('2d'); og.fillStyle = '#fff'; og.fillRect(0, 0, W, H); og.globalCompositeOperation = 'destination-out'; og.drawImage(sand, 0, 0);
        const src = caster || out, sh = cv(), sg = sh.getContext('2d'); sg.filter = 'blur(' + (5 * K) + 'px)'; sg.drawImage(src, 0, 3 * K); sg.filter = 'none'; sg.globalCompositeOperation = 'source-in'; sg.fillStyle = 'rgba(0,0,0,.55)'; sg.fillRect(0, 0, W, H); sg.globalCompositeOperation = 'destination-in'; sg.drawImage(sand, 0, 0); if (!GEN.noShadows) ctx.drawImage(sh, 0, 0);
        for (const [r, col] of GEN.lipColors || [[7, '#3a3f48'], [5.5, '#5d636d'], [1.6, '#9aa2ad']]) { const c = grow(sand, r * K), g = c.getContext('2d'); g.globalCompositeOperation = 'destination-in'; g.drawImage(caster || out, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, W, H); ctx.drawImage(c, 0, 0); if (cityEdgeMask) cityEdgeMask.getContext('2d').drawImage(c, 0, 0); } };
      // Round 479: the lip runs only round what shows: beach (sand and sea) under a street is left out, or the sea a coastal
      // street covers got a lip drawn round it, out into the block
      const shown = (() => { const c = cv(), g = c.getContext('2d'); g.drawImage(beach, 0, 0); if (GEN.worldLots) { const wl2 = genWorld(chronoSeed()), [qx2, qy2] = GEN.world(key); g.globalCompositeOperation = 'destination-out';
        // Round 489: the road exactly as it will be drawn (the grid road leaves out a stub only one cell deep), so no street cell
        // the road doesn't paint is cut out of the sand and left showing bare paving framed by the lip
        if (GEN.gridKerb) { const x0g = qx2 * FG_COLS, y0g = qy2 * FG_ROWS, fn = (X, Y) => X >= 0 && Y >= 0 && X < wl2.CW && Y < wl2.CH && wl2.cell[Y * wl2.CW + X] === 2 && (X < x0g || Y < y0g || X >= x0g + FG_COLS || Y >= y0g + FG_ROWS || !!plan.floor[(Y - y0g) * FG_COLS + X - x0g]);
          const fn2 = (X, Y) => fn(X, Y) && roadDrawnCell(X, Y);
          g.drawImage(cityGridRoad(fn2, x0g, y0g, FG_COLS, FG_ROWS, FG_CELL, GEN.gridR || 12, K, W, H), 0, 0); }
        else for (let cy = 0; cy < FG_ROWS; cy++) for (let cx = 0; cx < FG_COLS; cx++) if (wl2.cell[(qy2 * FG_ROWS + cy) * wl2.CW + qx2 * FG_COLS + cx] === 2 && plan.floor[cy * FG_COLS + cx]) g.fillRect(cx * FG_CELL * K, cy * FG_CELL * K, FG_CELL * K, FG_CELL * K); } return c; })();
      const WT = 20; // Round 506: the owner's sea wall strip, 20px deep
      // Round 507 (owner: "that beach curb looks real bad, are you using the proper edge techniques?"): no. A strip bent round
      // the curving outline breaks into slices (why Round 461 dropped it). The wall now stands on the grid like every other
      // edge: the beach is the sea's 50px cells and the ring round them (straight), and the wall is laid by the 3x3 bitmask
      // (cityGridKerb: one piece per straight run, an arc per corner) along the seam between paving or street and sand,
      // centred on the seam like a kerb, drawn after the streets (coastWallDraw); the streets' kerbs leave that seam to it
      const [gq, gr] = GEN.world(key), gx = gq * FG_COLS, gy = gr * FG_ROWS, wl3 = genWorld(chronoSeed());
      const streetC = (X, Y) => X >= 0 && Y >= 0 && X < wl3.CW && Y < wl3.CH && wl3.cell[Y * wl3.CW + X] === 2 && roadDrawnCell(X, Y);
      const beachC = (X, Y) => { const cx = Math.floor((X - gx) / 2), cy = Math.floor((Y - gy) / 2); return isW(cx, cy) || isS(cx, cy); };
      const pavedC = (X, Y) => sandReach ? !sandReach(X, Y) : !beachC(X, Y) || streetC(X, Y);
      if (GEN.coastWall && shoreArt) { coastSandCell = (X, Y) => !pavedC(X, Y); coastWallDraw = () => { for (const cx2 of [ctx, cityEdgeMask && cityEdgeMask.getContext('2d')]) if (cx2) cityGridKerb(cx2, pavedC, gx, gy, FG_COLS, FG_ROWS, FG_CELL, 14, K, shoreArt, WT, gq * 800, gr * 500); }; }
      else lipWith(shown, null);
      // (the streets are drawn later, over the sand where they reach it: their edge against the sand gets the same lip, on the street's side)
      coastBeachMask = beach; coastLipDraw = road => { const sand = cv(), sg = sand.getContext('2d'); sg.drawImage(shown, 0, 0); /* (Round 479: only the beach that shows) */ sg.globalCompositeOperation = 'destination-out'; sg.drawImage(road, 0, 0); if (!(GEN.coastWall && shoreArt)) lipWith(sand, road); /* (Round 507: the grid wall already runs round the streets) */ return grow(sand, 10 * K); }; }
    else if (shoreArt && !GEN.skyEdge) cityEdgeAlong(ctx, beach, 0, 0, K, shoreArt, 18, wx0, wy0); /* (Round 584: a sky-edge world has no beach to edge: its islands' edge is the rail, on the grid) */ else if (!GEN.softBanks) { ring(chronoTint(beach, '#0b0e14'), 3); } // (Round 514: a desert river's sandy bank meets the sand with no edge)
  } else if (any(terrain.chasm) && GEN.beach) { // water with a beach: sand, a darker wet band, a foam line at the water's edge
    const s = layer(terrain.chasm, imgs.chasm, 24), shore = ragged(terrain.chasm, 'shore', { blur: 26, amp: 0.8, sharp: 7, grow: 8 }), sand = ragged(terrain.chasm, 'sand', { blur: 26, amp: 0.8, sharp: 9, grow: 38 });
    const tintIn = (mask, paint) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(mask, 0, 0); g.globalCompositeOperation = 'source-in'; paint(g); return c; };
    // Round 398 (owner: "water should always have that beach tile around it"): an even strip of sand round all water,
    // under the ragged beach, so the noise never thins the beach to nothing.
    const sandMin = ragged(terrain.chasm, 'sand2', { blur: 6, amp: 0.1, sharp: 9, grow: 18 });
    // Round 408: in the top-down city the beach is one crisp shape (sharp edge, no see-through fringe) with a dark border
    // where it meets the paving, like a kerb, so two very different grounds never fade into each other.
    const beachShape = GEN.topdown ? (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(sandMin, 0, 0); g.drawImage(sand, 0, 0); return smoothed(c, 2 * K); })() : null;
    if (beachShape) { ring(chronoTint(beachShape, '#0b0e14'), 4); ring(chronoTint(beachShape, '#3a414c'), 2); ctx.drawImage(tintIn(beachShape, g => fill(g, imgs.sand)), 0, 0); }
    else { ctx.drawImage(tintIn(sandMin, g => fill(g, imgs.sand)), 0, 0);
    ctx.drawImage(tintIn(sand, g => fill(g, imgs.sand)), 0, 0); } // Round 394: the owner's beach-sand tile
    ctx.drawImage(tintIn(blurred(sand, 3 * K), g => { const w = blurred(shore, 14 * K); g.globalCompositeOperation = 'source-in'; g.drawImage(w, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = GEN.beach[1]; g.fillRect(0, 0, W, H); }), 0, 0);
    const water = tintIn(shore, g => fill(g, imgs.chasm)); ctx.drawImage(water, 0, 0);
    for (const [r, a] of [[3, 0.55], [9, 0.18]]) { ctx.save(); ctx.globalAlpha = a; const foam = document.createElement('canvas'); foam.width = W; foam.height = H; const fg = foam.getContext('2d');
      fg.drawImage(blurred(shore, r * K), 0, 0); fg.globalCompositeOperation = 'destination-out'; fg.drawImage(shore, 0, 0); fg.globalCompositeOperation = 'source-in'; fg.fillStyle = GEN.beach[2]; fg.fillRect(0, 0, W, H); ctx.drawImage(foam, 0, 0); ctx.restore(); }
  } else if (any(terrain.chasm)) { // a chasm: a lit rim, the dark below, and a shadow falling in from its edge
    const s = layer(terrain.chasm, imgs.chasm, 24), g = s.art.getContext('2d');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(4,2,14,.45)'; g.fillRect(0, 0, W, H);
    const rim = document.createElement('canvas'); rim.width = W; rim.height = H; const rg = rim.getContext('2d');
    rg.fillStyle = '#000'; rg.fillRect(0, 0, W, H); rg.globalCompositeOperation = 'destination-out'; rg.drawImage(s.shape, 0, 0);
    g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 50; g.shadowOffsetY = 16; g.drawImage(rim, 0, 0); g.shadowColor = 'transparent';
    ring(chronoTint(s.shape, GEN.holeRim[0]), 5); ring(chronoTint(s.shape, GEN.holeRim[1]), 2); ctx.drawImage(s.art, 0, 0);
  }
  // Round 385: cobbled yards under the buildings, running to the road (drawn before it, so the kerb overlaps them).
  if (plan.yards && plan.yards.length) {
    const yc = document.createElement('canvas'); yc.width = W; yc.height = H; const g = yc.getContext('2d'); g.fillStyle = '#fff';
    for (const yd of plan.yards) {
      if (yd.t === 'rect') g.fillRect(yd.x0 * K, yd.y0 * K, (yd.x1 - yd.x0) * K, (yd.y1 - yd.y0) * K);
      else { const cut = Math.min(yd.rx, yd.ry) * 0.6, P = [[-yd.rx + cut, -yd.ry], [yd.rx - cut, -yd.ry], [yd.rx, -yd.ry + cut], [yd.rx, yd.ry - cut], [yd.rx - cut, yd.ry], [-yd.rx + cut, yd.ry], [-yd.rx, yd.ry - cut], [-yd.rx, -yd.ry + cut]];
        g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo((yd.x + x) * K, (yd.y + y) * K) : g.moveTo((yd.x + x) * K, (yd.y + y) * K)); g.closePath(); g.fill(); }
    }
    const art = document.createElement('canvas'); art.width = W; art.height = H; const ag = art.getContext('2d'); ag.drawImage(yc, 0, 0); ag.globalCompositeOperation = 'source-in'; fill(ag, imgs.yard);
    ag.globalCompositeOperation = 'source-atop'; ag.fillStyle = GEN.yardShade || 'rgba(10,8,26,.22)'; ag.fillRect(0, 0, W, H);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5; ctx.drawImage(chronoTint(yc, '#0a0714'), 0, 0); ctx.restore();
    ring(chronoTint(yc, GEN.yardRim[0]), 4); ring(chronoTint(yc, GEN.yardRim[1]), 2); ctx.drawImage(art, 0, 0);
  }
  // The floor is drawn from the room's shapes: straight-edged roads with mitred corners and 45-degree legs, eight-sided hubs and squares.
  // `grow` px wider on every side gives the pavement's outline from the same shapes, drawn as clean vectors (Round 393).
  const floorShape = drawFloor(0);
  if (!GEN.square) { // close hairline gaps where two shapes pass within a few pixels of each other
    const copy = document.createElement('canvas'); copy.width = W; copy.height = H; copy.getContext('2d').drawImage(floorShape, 0, 0);
    const g = floorShape.getContext('2d'); for (let a = 0; a < 8; a++) g.drawImage(copy, Math.round(Math.cos(a * Math.PI / 4) * 5), Math.round(Math.sin(a * Math.PI / 4) * 5)); }
  // Owner: "round the curb corners more": the road's inside corners turn on an arc too (and the pavement's on the same centre, an arc narrower).
  const bridgeArt = typeof CITY_TD_ART !== 'undefined' && GEN.topdown ? (CITY_TD_ART['bridge-edge'] || []).map(n => imgs[cityArtPath('bridge-edge', n)]).find(i => i && i.naturalWidth) || (GEN.bridgeRails && CITY_HAS('bridge') ? true : null) /* (Round 843: a rail bridge needs no deck edge picture: Elaris has none) */ : null; // Round 516
  const riverAt = (X, Y) => !!(GEN.hole && GEN.hole(chronoSeed(), Math.floor(X / 2), Math.floor(Y / 2))); // a 25px world cell on a river's (50px) cell
  const gridRoad = GEN.gridKerb && GEN.worldLots ? (() => { const wl = genWorld(chronoSeed()), [qx, qy] = GEN.world(key), x0g = qx * FG_COLS, y0g = qy * FG_ROWS, fn = (X, Y) => X >= 0 && Y >= 0 && X < wl.CW && Y < wl.CH && wl.cell[Y * wl.CW + X] === 2 && (X < x0g || Y < y0g || X >= x0g + FG_COLS || Y >= y0g + FG_ROWS || !!plan.floor[(Y - y0g) * FG_COLS + X - x0g]); /* (in the room, only where its plan lays road: a stub the plan trims stays trimmed) */ return { fn, x0: qx * FG_COLS, y0: qy * FG_ROWS, ox: qx * 800, oy: qy * 500 }; })() : null;
  const bridgeSpans = bridgeArt && gridRoad ? cityBridgeSpans(gridRoad.fn, riverAt, gridRoad.x0, gridRoad.y0) : []; // Round 517
  const vecShape = GEN.square ? closed(floorShape, GEN.cornerR || GEN.pavement + 30) : floorShape;
  if (gridRoad) { const d = vecShape.getContext('2d').getImageData(0, 0, W, H).data, base = gridRoad.fn; // (in the room, a cell is road only where the plan's own drawing has road at its middle)
    gridRoad.fn = (X, Y) => { const cx = X - gridRoad.x0, cy = Y - gridRoad.y0; if (cx < 0 || cy < 0 || cx >= FG_COLS || cy >= FG_ROWS) return base(X, Y); return base(X, Y) && d[(Math.round((cy + 0.5) * FG_CELL * K) * W + Math.round((cx + 0.5) * FG_CELL * K)) * 4 + 3] > 127; }; }
  const f = { shape: gridRoad ? cityGridRoad(gridRoad.fn, gridRoad.x0, gridRoad.y0, FG_COLS, FG_ROWS, FG_CELL, GEN.gridR || 12, K, W, H) : vecShape, /* Round 445: the city's street corners turn on one modest radius (GEN.cornerR); 64px made lopsided flares where roads of different widths met */ art: document.createElement('canvas') }; f.art.width = W; f.art.height = H;
  { const g = f.art.getContext('2d'); g.drawImage(f.shape, 0, 0); g.globalCompositeOperation = 'source-in'; fill(g, imgs.floor); g.globalCompositeOperation = 'source-over'; for (const mix of (GEN.mix || []).filter(m => m.on === 'road')) mixInto(g, f.shape, mix); }
  if (GEN.blend) { // Round 398 (owner: "remove curbs from roads altogether and remove the special tile we use for off path
    // travel, try to blend everything in but have a somewhat clear path"): no kerb, no pavement strip, no paving tile.
    // The road is its own surface with a soft, slightly broken edge into the ground; the squares and paths to objects are
    // worn ground in the same surface, fainter and with a looser edge, so the way to them reads without a border.
    const pv = document.createElement('canvas'); pv.width = W; pv.height = H;
    { const g = pv.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
      for (const sh of plan.shapes) if (sh.pave) { if (sh.t === 'poly') { g.beginPath(); sh.pts.forEach(([x, y], i) => i ? g.lineTo(x * K, y * K) : g.moveTo(x * K, y * K)); g.closePath(); g.fill(); } else if (sh.t === 'road') { g.lineWidth = sh.w * K; g.beginPath(); sh.pts.forEach(([x, y], i) => i ? g.lineTo(x * K, y * K) : g.moveTo(x * K, y * K)); g.stroke(); } } }
    plan._plazaShape = pv;
    if (!GEN.topdown) { const pm = ragged(pv, 'path', { blur: 16, amp: 0.7, sharp: 3, grow: 6, stretch: false }), pg = pm.getContext('2d');
    pg.globalCompositeOperation = 'source-in'; fill(pg, imgs.floor); pg.globalCompositeOperation = 'source-atop'; pg.fillStyle = 'rgba(8,12,22,.4)'; pg.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.55; ctx.drawImage(pm, 0, 0); ctx.restore(); }
    const rm = GEN.topdown ? (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(f.shape, 0, 0); return c; })() : ragged(f.shape, 'verge', { blur: 9, amp: 0.6, sharp: 4 }), rg = rm.getContext('2d');
    const curbArt = GEN.topdown && (CITY_TD_ART.curb || []).map(n => imgs[cityArtPath('curb', n)]).find(i => i && i.naturalWidth);
    if (GEN.topdown && !curbArt) { ring(chronoTint(f.shape, '#05070c'), 4); ring(chronoTint(f.shape, '#3c4450'), 2); }
    rg.globalCompositeOperation = 'source-in';
    // Round 430 (owner: "road texture should all just be one, the road-wet one is good for now, lets try not to mix any
    // textures unless we have a border in between"): the city's roads and alleys are one texture, with no patches
    if (GEN.topdown) fill(rg, imgs['road-wet']); else { fill(rg, imgs.floor); rg.globalCompositeOperation = 'source-over'; for (const mix of (GEN.mix || []).filter(m => m.on === 'road')) mixInto(rg, rm, mix); }
    if (false) { // Round 423 (owner: "roof-gravel can be changed to road texture"): alleys are gravel
      const am = document.createElement('canvas'); am.width = W; am.height = H; const ag = am.getContext('2d'); ag.fillStyle = ag.strokeStyle = '#fff'; ag.lineCap = 'butt';
      for (const sh of plan.shapes) { if (sh.pave || sh.main !== false) continue;
        if (sh.t === 'rect') ag.fillRect(sh.x * K, sh.y * K, sh.w * K, sh.h * K);
        else if (sh.t === 'poly') { ag.beginPath(); sh.pts.forEach(([x, y], i) => i ? ag.lineTo(x * K, y * K) : ag.moveTo(x * K, y * K)); ag.closePath(); ag.fill(); }
        else { ag.lineWidth = sh.w * K; ag.beginPath(); sh.pts.forEach(([x, y], i) => i ? ag.lineTo(x * K, y * K) : ag.moveTo(x * K, y * K)); ag.stroke(); } }
      // a main road's own shapes are drawn back on top, so where an alley meets one the asphalt runs through
      ag.globalCompositeOperation = 'destination-out';
      for (const sh of plan.shapes) { if (sh.pave || sh.main === false) continue;
        if (sh.t === 'rect') ag.fillRect(sh.x * K, sh.y * K, sh.w * K, sh.h * K);
        else if (sh.t === 'poly') { const xs = sh.pts.map(q => q[0]), ys = sh.pts.map(q => q[1]); ag.fillRect(Math.min(...xs) * K, Math.min(...ys) * K, (Math.max(...xs) - Math.min(...xs)) * K, (Math.max(...ys) - Math.min(...ys)) * K); }
        else { ag.lineWidth = sh.w * K; ag.beginPath(); sh.pts.forEach(([x, y], i) => i ? ag.lineTo(x * K, y * K) : ag.moveTo(x * K, y * K)); ag.stroke(); } }
      ag.globalCompositeOperation = 'destination-in'; ag.drawImage(rm, 0, 0); ag.globalCompositeOperation = 'source-in'; fill(ag, imgs.gravel);
      rg.globalCompositeOperation = 'source-atop'; rg.drawImage(am, 0, 0); }
    if (GEN.topdown) { rg.globalCompositeOperation = 'source-atop'; rg.fillStyle = GEN.roadDim || 'rgba(4,6,12,.56)'; rg.fillRect(0, 0, W, H); }
    ctx.drawImage(rm, 0, 0);
    if (GEN.topdown && GEN.overgrowth) genPaintGrowth(ctx, key, K, imgs, fill); // Round 844: overgrowth over the ground and roads, under the kerbs
    if (GEN.topdown) { // Round 447 (owner: "what you did with the water is great, can you similarly improve other textures and edges?"):
      // a road has depth like the water: a dark, damp gutter along both kerbs fading toward the crown of the road
      const inv0 = document.createElement('canvas'); inv0.width = W; inv0.height = H; const i0 = inv0.getContext('2d'); i0.fillStyle = '#fff'; i0.fillRect(0, 0, W, H); i0.globalCompositeOperation = 'destination-out'; i0.drawImage(f.shape, 0, 0);
      const band = blurred(inv0, 9 * K), bg2 = band.getContext('2d'); bg2.globalCompositeOperation = 'destination-in'; bg2.drawImage(f.shape, 0, 0); bg2.globalCompositeOperation = 'source-in'; bg2.fillStyle = '#01030a'; bg2.fillRect(0, 0, W, H);
      if (!GEN.noShadows) { ctx.save(); ctx.globalAlpha = 0.75; ctx.drawImage(band, 0, 0); ctx.restore(); } }
    if (curbArt) { // Round 420: the curb, a kerb-stone strip along every road edge, on the sidewalk side (the road mask turned inside out)
      const inv = document.createElement('canvas'); inv.width = W; inv.height = H; const ig = inv.getContext('2d'); ig.fillStyle = '#fff'; ig.fillRect(0, 0, W, H); ig.globalCompositeOperation = 'destination-out'; ig.drawImage(f.shape, 0, 0);
      const [cwx, cwy] = GEN.world(key);
      if (gridRoad && GEN.topdown) { cityKerbLayer = document.createElement('canvas'); cityKerbLayer.width = W; cityKerbLayer.height = H; }
      if (gridRoad) for (const cx2 of [ctx, cityEdgeMask && cityEdgeMask.getContext('2d'), cityKerbLayer && cityKerbLayer.getContext('2d')]) if (cx2) cityGridKerb(cx2, gridRoad.fn, gridRoad.x0, gridRoad.y0, FG_COLS, FG_ROWS, FG_CELL, GEN.gridR || 12, K, curbArt, 7, gridRoad.ox, gridRoad.oy, coastSandCell || (bridgeArt && bridgeSpans.length && !GEN.bridgeRails /* (Round 811: a rail bridge's road keeps the street's kerb, drawn once, so a corner's arc is whole) */) ? (X, Y, NX, NY) => !(coastSandCell && coastSandCell(NX, NY)) && !(bridgeArt && !GEN.bridgeRails && bridgeSpans.some(b => X >= b.x0 && X < b.x1 && Y >= b.y0 && Y < b.y1)) : undefined); /* Round 507: a seam onto the sand is the sea wall's */ // Round 463 trial: the bitmasked kerb, centred on the road's edge, on sand too
      else if (coastBeachMask) { // Round 461 (owner: "need to fix these edges too"): no kerb strip on the sand where a street meets the beach; the beach's concrete lip runs along the street there instead
        const cl = document.createElement('canvas'); cl.width = W; cl.height = H; const cg = cl.getContext('2d'); cityEdgeAlong(cg, inv, 0, 0, K, curbArt, 7, cwx, cwy);
        const near = coastLipDraw(f.shape); cg.globalCompositeOperation = 'destination-out'; cg.drawImage(near, 0, 0); ctx.drawImage(cl, 0, 0); } // Round 462 (owner: "you put an edge over an edge"): the kerb stops where the lip begins, never on it or across it
      else cityEdgeAlong(ctx, inv, 0, 0, K, curbArt, 7, cwx, cwy); }
    if (coastWallDraw) coastWallDraw(); // Round 507: the sea wall, after the streets and their kerbs
    // Round 517 (owner: "not loving the look of the bridges, can you find the best algorithm for this online"): bridges built the
    // way road generators place them (Galin et al., "Procedural Generation of Roads": a crossing is one straight span, no turns
    // on the bridge) and tile games draw them (a deck with an abutment on each bank): each stretch of road over a river is one
    // straight deck from bank to bank plus one cell onto land at each end, with the parapet down both of its sides the whole
    // way, and a pier block at each corner. Spans come from world cells, so a bridge across a room's edge is drawn the same in
    // both rooms; the kerb leaves the deck's sides to the parapet (one edge per seam).
    const drawLanes = () => {
    if (GEN.topdown) { // Round 420 (owner: "add lanes to the road paths"): a dashed centre line down each main road (two lanes), stopping at the crossings
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H);
      for (const sh of plan.shapes) if (sh.t === 'poly' && !sh.pave) { const xs = sh.pts.map(q => q[0]), ys = sh.pts.map(q => q[1]); ctx.rect(Math.max(...xs) * K + 10 * K, (Math.min(...ys) - 10) * K, -(Math.max(...xs) - Math.min(...xs) + 20) * K, (Math.max(...ys) - Math.min(...ys) + 20) * K); }
      ctx.clip('evenodd'); ctx.strokeStyle = GEN.noLanes ? 'rgba(0,0,0,0)' /* Round 485: sand tracks have no lane markings */ : (GEN.laneColor || 'rgba(232,226,196,.55)'); ctx.lineWidth = 2.5 * K; ctx.setLineDash([16 * K, 14 * K]); ctx.lineCap = 'butt';
      for (const sh of plan.shapes) { if (sh.t !== 'road' || sh.pave || sh.w < 90) continue; ctx.beginPath(); sh.pts.forEach(([x, y], i) => i ? ctx.lineTo(x * K, y * K) : ctx.moveTo(x * K, y * K)); ctx.stroke(); }
      // the door stubs carry the line to the room's edge
      for (const sh of plan.shapes) { if (sh.t !== 'rect' || sh.pave || sh.main === false || Math.max(sh.w, sh.h) < 90) continue; ctx.beginPath(); if (sh.x <= 0 || sh.x + sh.w >= 800) { /* an east or west door: the line runs across */ ctx.moveTo(sh.x * K, (sh.y + sh.h / 2) * K); ctx.lineTo((sh.x + sh.w) * K, (sh.y + sh.h / 2) * K); } else { ctx.moveTo((sh.x + sh.w / 2) * K, sh.y * K); ctx.lineTo((sh.x + sh.w / 2) * K, (sh.y + sh.h) * K); } ctx.stroke(); }
      ctx.restore(); }
    }; drawLanes();
    if (GEN.topdown) paintTopdownCity(ctx, plan, key, W, H, K, imgs, fill);
    // Round 526 (owner: "it needs to be the top texture"): the bridges are drawn last, over the buildings, yards, lamps and clutter
    const grand = ['west', 'mid', 'east'].map(n => CITY_HAS('bridge') && imgs[cityArtPath('bridge', n)]), grandV = ['north', 'vmid', 'south'].map(n => CITY_HAS('bridge') && imgs[cityArtPath('bridge', n)]); // Rounds 519, 528
    if (bridgeArt && bridgeSpans.length && !GEN.bridgeRails) for (const cx2 of [ctx, cityEdgeMask && cityEdgeMask.getContext('2d')]) if (cx2) for (const b of bridgeSpans) { if (!b.horiz && grandV.every(i => i && i.naturalWidth)) cityBridgeGrandV(cx2, b, gridRoad.ox, gridRoad.oy, K, grandV); else if (grand.every(i => i && i.naturalWidth)) cityBridgeGrand(cx2, b, gridRoad.ox, gridRoad.oy, K, grand); else cityBridgeDraw(cx2, b, gridRoad.ox, gridRoad.oy, K, bridgeArt); }
    // Round 807 (owner: "we need the bridge to have road overlay it if it's connected to a road"): with GEN.bridgeRoadOver the road
    // (and its lane line) is drawn again over each bridge's ends wherever they lie on dry road, so the street runs on through the
    // landing plates and across the deck: one street, the bridge's parapets and posts beside it
    if (GEN.bridgeRoadOver && bridgeArt && bridgeSpans.length) { const C = FG_CELL, R = GEN.bridgeRails ? 0 /* Round 809: the road over the river itself, from bank to bank */ : (GEN.bridgeReach != null ? GEN.bridgeReach : CITY_BRIDGE_REACH) / C + 2;
      ctx.save(); ctx.beginPath(); let any = false; const overCells = new Set();
      for (const b of bridgeSpans) { const ax0 = (b.horiz ? b.x0 : b.y0) - R, ax1 = (b.horiz ? b.x1 : b.y1) + R;
        for (let t = Math.floor(ax0); t < ax1; t++) for (let u = b.horiz ? b.y0 : b.x0; u < (b.horiz ? b.y1 : b.x1); u++) { const X = b.horiz ? t : u, Y = b.horiz ? u : t;
          if (!gridRoad.fn(X, Y) || (riverAt(X, Y) && !(X >= b.x0 && X < b.x1 && Y >= b.y0 && Y < b.y1))) continue; overCells.add(X + ',' + Y); ctx.rect((X * C - gridRoad.ox) * K, (Y * C - gridRoad.oy) * K, C * K + 0.5, C * K + 0.5); any = true; } }
      if (any) { ctx.clip(); ctx.drawImage(rm, 0, 0); drawLanes(); } ctx.restore();
      // Round 808 (owner: "add the edging used for the other roads"): the road's own kerb along both sides of it over the bridge
      // (the street's whole kerb, its corners' arcs whole, clipped to the bridge's cells and two cells round them: a kerb drawn only
      // on the bridge's own seams broke an inner corner's arc where they ended; the same kerb is already drawn outside the clip)
      if (any && curbArt) { const cs = [...overCells].map(k => k.split(',').map(Number)), gx0 = Math.min(...cs.map(c => c[0])) - 2, gy0 = Math.min(...cs.map(c => c[1])) - 2, gx1 = Math.max(...cs.map(c => c[0])) + 3, gy1 = Math.max(...cs.map(c => c[1])) + 3;
        ctx.save(); ctx.beginPath(); ctx.rect((gx0 * C - gridRoad.ox) * K, (gy0 * C - gridRoad.oy) * K, (gx1 - gx0) * C * K, (gy1 - gy0) * C * K); ctx.clip();
        cityGridKerb(ctx, gridRoad.fn, gridRoad.x0, gridRoad.y0, FG_COLS, FG_ROWS, FG_CELL, GEN.gridR || 12, K, curbArt, 7, gridRoad.ox, gridRoad.oy, coastSandCell ? (X, Y, NX, NY) => genKerbFacesSky(X, Y, NX, NY, coastSandCell) : undefined); ctx.restore(); } }
    // Round 809: the rails along both sides of the road over each river, on top of everything (as the deck pictures were, Round 526)
    if (GEN.bridgeRails && bridgeArt && bridgeSpans.length) { const P = {}; for (const n of CITY_TD_ART.bridge || []) P[n] = imgs[cityArtPath('bridge', n)];
      if (Object.values(P).every(i => i && i.naturalWidth)) for (const cx2 of [ctx, cityEdgeMask && cityEdgeMask.getContext('2d')]) if (cx2) for (const b of bridgeSpans) cityBridgeRails(cx2, b, gridRoad.ox, gridRoad.oy, K, P);
      // (Round 841: tests/sky-bridges.cjs: each rail bridge's road between its rails, and the painted road and sky, in world px)
      if (GEN_BRIDGE_LOG) { const C = FG_CELL; for (const b of bridgeSpans) GEN_BRIDGE_LOG.push({ horiz: b.horiz, x0: b.x0 * C, x1: b.x1 * C, y0: b.y0 * C, y1: b.y1 * C }); Object.assign(GEN_BRIDGE_LOG, { road: rm, sky: skyMaskKept, K, ox: gridRoad.ox, oy: gridRoad.oy }); } }
  } else {
  if (GEN.pavement) { // a strip of pavement down both sides of every road
    // Owner (Round 393): "clean half circle edges ... and a corner cut at 90 degrees": the pavement is the same shapes drawn
    // wider, so its outside corners are true arcs and its inside corners (where a road meets a hub) stay crisp.
    const wide = GEN.square ? closed(drawFloor(GEN.pavement), 30) : drawFloor(GEN.pavement);
    // Owner: "find a different tile to use for off path traversal to objects, do not use the curb tile for those areas":
    // the paved squares and their paths are drawn below in their own tile (GEN.plazaTex), not as pavement.
    const pv = document.createElement('canvas'); pv.width = W; pv.height = H;
    { const g = pv.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
      for (const sh of plan.shapes) if (sh.pave) { if (sh.t === 'poly') { g.beginPath(); sh.pts.forEach(([x, y], i) => i ? g.lineTo(x * K, y * K) : g.moveTo(x * K, y * K)); g.closePath(); g.fill(); } else if (sh.t === 'road') { g.lineWidth = sh.w * K; g.beginPath(); sh.pts.forEach(([x, y], i) => i ? g.lineTo(x * K, y * K) : g.moveTo(x * K, y * K)); g.stroke(); } } }
    plan._plazaShape = pv;
    const pa = document.createElement('canvas'); pa.width = W; pa.height = H; const pg = pa.getContext('2d'); pg.drawImage(wide, 0, 0); pg.globalCompositeOperation = 'source-in'; fill(pg, imgs.yard);
    pg.globalCompositeOperation = 'source-over'; for (const mix of (GEN.mix || []).filter(m => m.on === 'pavement')) mixInto(pg, wide, mix);
    pg.globalCompositeOperation = 'source-atop'; pg.fillStyle = GEN.yardShade || 'rgba(10,8,26,.22)'; pg.fillRect(0, 0, W, H);
    // Round 391 (owner: "make all curbs drawn at a similar width, use the same border on both sides of the curb"): the
    // pavement's outer edge gets the same kerb border as its road edge (three bands), and neither casts a shadow.
    // Round 393 (owner: "lets not have the curb overlap with the off path grass, have them touch at the edges"): the
    // squares are laid first, so the pavement and its kerb sit over them and the grass meets the kerb's outer edge.
    if (GEN.plazaTex && imgs[GEN.plazaTex]) { // the squares: their own tile, a thin dark edge, laid over the pavement they join
      const pl = document.createElement('canvas'); pl.width = W; pl.height = H; const lg = pl.getContext('2d'); lg.drawImage(pv, 0, 0); lg.globalCompositeOperation = 'source-in'; fill(lg, imgs[GEN.plazaTex]);
      lg.globalCompositeOperation = 'source-atop'; lg.fillStyle = GEN.plazaShade || 'rgba(10,14,24,.42)'; lg.fillRect(0, 0, W, H);
      if (GEN.feather) { const m = smoothed(pv, 10 * K), g = m.getContext('2d'); ring(chronoTint(m, GEN.kerb[0]), 3); g.globalCompositeOperation = 'source-in'; fill(g, imgs[GEN.plazaTex]); g.globalCompositeOperation = 'source-atop'; g.fillStyle = GEN.plazaShade; g.fillRect(0, 0, W, H); ctx.drawImage(m, 0, 0); }
      else { ring(chronoTint(pv, GEN.kerb[0]), 4); ctx.drawImage(pl, 0, 0); } }
    ring(chronoTint(wide, GEN.kerb[0]), 9); ring(chronoTint(wide, GEN.kerb[1]), 6); ring(chronoTint(wide, GEN.kerb[2]), 2); ctx.drawImage(pa, 0, 0);
  }
  if (!GEN.pavement) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12; ctx.drawImage(chronoTint(f.shape, '#0a0714'), 0, 0); ctx.restore(); }
  ring(chronoTint(f.shape, GEN.kerb[0]), 9); ring(chronoTint(f.shape, GEN.kerb[1]), 6); ring(chronoTint(f.shape, GEN.kerb[2]), 2);
  ctx.drawImage(f.art, 0, 0);
  }
  if (GEN.laneLine) { // a dashed centre line along each road
    ctx.save(); ctx.strokeStyle = GEN.laneLine; ctx.lineWidth = 3 * K; ctx.lineCap = 'butt'; ctx.setLineDash([14 * K, 14 * K]);
    const g = ctx; for (const sh of plan.shapes) if (sh.t === 'road' && sh.w >= 90 && sh.pts.length > 1) { const pts = sh.pts, n = pts.length, Rr = (GEN.round || 0) * K * 1.6; g.beginPath(); g.moveTo(pts[0][0] * K, pts[0][1] * K);
      for (let i = 1; i < n - 1; i++) { const a = pts[i - 1], c = pts[i], d = pts[i + 1]; g.arcTo(c[0] * K, c[1] * K, d[0] * K, d[1] * K, Math.min(Rr, Math.hypot(c[0] - a[0], c[1] - a[1]) * K / 2, Math.hypot(d[0] - c[0], d[1] - c[1]) * K / 2)); }
      g.lineTo(pts[n - 1][0] * K, pts[n - 1][1] * K); g.stroke(); }
    ctx.restore(); }
  for (const i of plan.inlays) { ctx.save(); ctx.globalAlpha = 0.94; ctx.drawImage(imgs[i.name], (i.x - i.size / 2) * K, (i.y - i.size / 2) * K, i.size * K, i.size * K); ctx.restore(); }
  for (const p of GEN.topdown ? [] : props) {
    const img = imgs[p.name];
    // Round 391 (owner: "remove shadows from images used in procedural room generation, they look wrong"): no drawn shadow under scenery.
    if (p.kind === 'lamp') { const lg = ctx.createRadialGradient(p.x * K, (p.y - p.h * 0.78) * K, 2, p.x * K, (p.y - p.h * 0.78) * K, 70 * K); lg.addColorStop(0, 'rgba(' + GEN.lamp + ',' + (GEN.lampGlow != null ? GEN.lampGlow : .38) + ')'); lg.addColorStop(1, 'rgba(' + GEN.lamp + ',0)'); ctx.fillStyle = lg; ctx.fillRect((p.x - 70) * K, (p.y - p.h * 0.78 - 70) * K, 140 * K, 140 * K); }
    ctx.drawImage(img, (p.x - p.w / 2) * K, (p.y - p.h) * K, p.w * K, p.h * K);
  }
  // The room's corners fall away into the dark.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(' + GEN.vignette + ',0)'); v.addColorStop(1, 'rgba(' + GEN.vignette + ',.42)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  const keep = document.createElement('canvas'); keep.width = W; keep.height = H; keep.getContext('2d').drawImage(canvas, 0, 0);
  if (!missing) chronoPainted.set(paintKey, keep); while (chronoPainted.size > 9) /* (Round 850: 9, room the current room's neighbours painted ahead) */ chronoPainted.delete(chronoPainted.keys().next().value);
  if (canvas.dataset) delete canvas.dataset.pending; canvas.pendingImage = null; canvas.chronoShown = paintKey;
  return true;
}

// Round 383 (owner: "since you are now creating the world procedurally, you should be able to make the map look similar
// to the world"). A room's tile for the Map screen and the minimap: its own roads, hub, squares, loops and spurs drawn
// from plan.shapes in the map's road style (pale kerb, dark asphalt), with the room's objects at the spots where they stand.
// Round 540: the Map screen's colours for the generated worlds drawn in the city's map style (the city itself keeps its
// textured tiles): ground, the faint blocks on it, road, and the kerb's dark and light lines
const MAP_LOOK = {
  wilds: { ground: '#0e140c', block: 'rgba(200,255,190,.035)', road: '#a08c66', kerb: ['#070a05', '#e4dcb8'] },
  vespera: { ground: '#0d0c18', block: 'rgba(200,180,255,.035)', road: '#b49a62', kerb: ['#07060c', '#e6d6a8'] },
  sky: { ground: '#0c1420', block: 'rgba(200,225,255,.035)', road: '#86a0b8', kerb: ['#060a10', '#dcecff'] } /* Round 583: blue steel */,
  solaris: { ground: '#17110b', block: 'rgba(255,214,150,.035)', road: '#9e8a66', kerb: ['#0c0804', '#ecd6a6'] },
  clockwork: { ground: '#120e0a', block: 'rgba(255,200,120,.035)', road: '#937a4a', kerb: ['#0a0705', '#e6c274'] } /* Round 673: the Chronospire on the city's generator */,
};
function chronoMapTile(key, onReady) {
  const plan = genPlan(GEN.id, key); if (!plan || typeof document === 'undefined' || !document.createElement) return null;
  const objs = typeof mapRoomObjects === 'function' ? mapRoomObjects(key) : [], sig = objs.map(o => (o.src || o.glyph) + (o.used ? '·u' : '')).join('|');
  const ck = 'gen:' + GEN.id + ':' + chronoSeed() + ':' + key + ':' + sig; if (typeof mapTileCache !== 'undefined' && mapTileCache[ck]) return mapTileCache[ck];
  const W = 800, H = 500, tile = document.createElement('canvas'); tile.width = W; tile.height = H;
  const ctx = tile.getContext('2d'); if (!ctx) return null;
  // Owner: "make the map for chronospire look similar to the rooms, use similar colors": the room's own textures at
  // map scale (the machinery ground set back, the brass-and-slate floor, a brass kerb and a shadow), flat colours until
  // the textures have loaded.
  const tex = n => { const im = chronoArtImage(n); if (im.complete && im.naturalWidth) return im; if (onReady && im.addEventListener) im.addEventListener('load', onReady, { once: true }); return null; };
  const groundImg = tex('ground'), floorImg = tex('floor'); let complete = !!(groundImg && floorImg);
  const [mx, my] = GEN.world(key), offX = (((mx * 800) % 400) + 400) % 400, offY = (((my * 500) % 400) + 400) % 400;
  const paint = (g, img, flat) => { g.save(); if (img) { g.translate(-offX, -offY); g.scale(0.5, 0.5); g.fillStyle = g.createPattern(img, 'repeat'); g.fillRect(0, 0, (W + offX) * 2, (H + offY) * 2); } else { g.fillStyle = flat; g.fillRect(0, 0, W, H); } g.restore(); };
  // Round 540 (owner: "solaris map looks weird with all that background, just draw roads and objects ... map drawing should be
  // standardized for all worlds ... neon city's map looks great ... you can use different color schemes but don't drastically
  // change the map from the neon city style"): a world with a MAP_LOOK is drawn the city's way in flat colours (dark ground,
  // pale roads with a kerb, its objects) instead of its own textures; the city keeps its look
  const look = MAP_LOOK[GEN.id];
  if (look) { complete = true; paint(ctx, null, look.ground); ctx.fillStyle = look.block; for (let y = 0; y < H; y += 40) for (let x = (y / 40) % 2 ? 20 : 0; x < W; x += 40) ctx.fillRect(x + 6, y + 6, 28, 28); }
  else { paint(ctx, groundImg, '#1a1a3c'); ctx.fillStyle = 'rgba(8,6,24,.38)'; ctx.fillRect(0, 0, W, H); }
  const shape = document.createElement('canvas'); shape.width = W; shape.height = H;
  { const g = shape.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'square'; g.lineJoin = 'miter'; g.miterLimit = 4;
    for (const sh of plan.shapes) {
      if (sh.t === 'rect') g.fillRect(sh.x, sh.y, sh.w, sh.h);
      else if (sh.t === 'poly') { g.beginPath(); sh.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
      else { g.lineWidth = sh.w; g.beginPath(); sh.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    } }
  const ring = (pic, r) => { for (let a = 0; a < 12; a++) ctx.drawImage(pic, Math.round(Math.cos(a * Math.PI / 6) * r), Math.round(Math.sin(a * Math.PI / 6) * r)); };
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8; ctx.drawImage(chronoTint(shape, '#0a0714'), 0, 0); ctx.restore();
  ring(chronoTint(shape, look ? look.kerb[0] : GEN.kerb[0]), 9); ring(chronoTint(shape, look ? look.kerb[1] : GEN.kerb[1]), 6);
  { const art = document.createElement('canvas'); art.width = W; art.height = H; const g = art.getContext('2d'); g.drawImage(shape, 0, 0); g.globalCompositeOperation = 'source-in'; paint(g, look ? null : floorImg, look ? look.road : '#b8923f'); ctx.drawImage(art, 0, 0); }
  const style = { kerb: look ? look.kerb[1] : GEN.kerb[1] };
  // The room's objects where they stand (dimmed once used).
  const ICON = 104;
  for (const o of objs) {
    const x = Math.max(ICON / 2, Math.min(W - ICON / 2, o.x)), y = Math.max(ICON / 2, Math.min(H - ICON / 2, o.y + 6));
    ctx.globalAlpha = o.used ? 0.45 : 1;
    const img = o.src && typeof Image !== 'undefined' && typeof mapImage === 'function' ? mapImage(o.src, onReady) : null;
    if (img && img.complete && img.naturalWidth) { const k = ICON / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k; ctx.drawImage(img, x - w / 2, y - h / 2, w, h); }
    else { if (img) complete = false;
      ctx.fillStyle = '#16222e'; ctx.strokeStyle = style.kerb; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, ICON / 2 - 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (o.glyph) { ctx.fillStyle = '#eaf6ff'; ctx.font = '700 30px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.glyph, x, y + 1); } }
    ctx.globalAlpha = 1;
  }
  if (complete && typeof mapTileCache !== 'undefined') mapTileCache[ck] = tile;
  return tile;
}

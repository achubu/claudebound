// Round 857 (owner): "design each world so that as you progress toward a boss the enemies get harder and harder ... limit his
// pathing options to the first quest ... if the world does branch into two or three paths, each path should increase in difficulty
// of enemies while heading towards a boss or mini boss ... only minimal backtracking ... loop back onto a path to the next boss
// easily"; loops "requiring a mini boss defeat".
//
// Each routed world's doors are rebuilt from its room map once, at load, in the source tables every system reads (the generator
// draws roads from them, so a closed door has no road):
//   - a corridor of single doors from the start to a hub (the first quest's area), at most ROUTE_HUB_AT rooms in;
//   - from the hub, a road to each mini-boss and the boss in the order they are met (nearest mini-boss first), each the shortest
//     way from the road already built (never through the start's corridor or another boss's room);
//   - every other room joins the band of the road nearest it; all doors inside one band stay (its loops), doors between bands
//     close, so each band is one area whose enemies rise toward its boss;
//   - after each mini-boss, one shortcut door that leaves its room (or a room beside it) for the next boss's road, the door that
//     saves the most walking; it stays locked (requires 'route:<mini-boss room>') until that mini-boss falls.
// Levels follow the road: a band's road rises from the level where it leaves the road before it to its boss's level; a room off
// the road takes the level of the road room it hangs from (one more three rooms off). The world's level range is kept.
const ROUTE_WORLDS = ['city', 'elaris', 'sky', 'wilds', 'vespera'];
const ROUTE_HUB_AT = 3;
const ROUTES = {};

function routeTables(region) {
  const out = [];
  const add = t => { if (t && !out.includes(t)) out.push(t); };
  if (region === 'city') { add(typeof CITY_ROOMS !== 'undefined' && CITY_ROOMS); add(typeof rooms !== 'undefined' && typeof activeRegion !== 'undefined' && activeRegion === 'city' && rooms); }
  else if (region === 'elaris') add(typeof SOLARIS_LAYOUT !== 'undefined' && SOLARIS_LAYOUT);
  else {
    add(typeof TILE_REGIONS !== 'undefined' && TILE_REGIONS[region] && TILE_REGIONS[region].rooms);
    add(typeof TILE_WORLD_DATA !== 'undefined' && TILE_WORLD_DATA[region] && TILE_WORLD_DATA[region].layout);
    if (region === 'vespera') add(typeof VESPERA_ROOM_DATA !== 'undefined' && VESPERA_ROOM_DATA);
  }
  return out;
}
function routeRoles(region) {
  if (region === 'city') {
    const src = CITY_ROOMS, minis = [], boss = [];
    for (const [k, r] of Object.entries(src)) { const e = r.enemy && enemies[r.enemy[0]]; if (e && e.boss) (e.miniBoss ? minis : boss).push(k); }
    return { start: '0,5', minis, boss: boss[0] };
  }
  if (region === 'elaris') return { start: '0,0', minis: ['5,2', '8,0'], boss: '8,5' };
  const r = TILE_WORLD_DATA[region].roles;
  return { start: r.start, minis: [r.mini1, r.mini2], boss: r.boss };
}
const routeTo = raw => typeof raw === 'string' ? raw : raw && raw.to;
const routeDirs = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
function routeDirOf(a, b) { const [ax, ay] = a.split(',').map(Number), [bx, by] = b.split(',').map(Number); return Object.keys(routeDirs).find(d => routeDirs[d][0] === bx - ax && routeDirs[d][1] === by - ay) || null; }

// The plan, from a room map {key: {exits, level}} (only straight doors count).
function routePlan(src, roles) {
  const keys = Object.keys(src).sort(), adj = {};
  for (const k of keys) adj[k] = [...new Set(Object.entries(src[k].exits || {}).filter(([d]) => d.length === 1).map(([, raw]) => routeTo(raw)).filter(t => src[t]))].sort();
  const bfs = (from, ok, nb = adj) => { const d = {}, q = []; for (const f of [].concat(from)) { d[f] = 0; q.push(f); } for (let h = 0; h < q.length; h++) for (const t of nb[q[h]]) if (!(t in d) && ok(t)) { d[t] = d[q[h]] + 1; q.push(t); } return d; };
  const all = () => true, E = (a, b) => [a, b].sort().join('|');
  const S = roles.start, d0 = bfs(S, all);
  const targets = [...roles.minis].sort((a, b) => d0[a] - d0[b] || (a < b ? -1 : 1)).concat(roles.boss), T = new Set(targets);
  const lvls = keys.filter(k => k !== S && typeof src[k].level === 'number').map(k => src[k].level);
  const low = Math.min(...lvls), lvT = Object.fromEntries(targets.map(t => [t, src[t].level])), top = Math.max(...Object.values(lvT));
  // the hub: on a shortest way to the first mini-boss, ROUTE_HUB_AT rooms in, nearest all three bosses
  const t1 = targets[0], dT = bfs(t1, all), hubD = Math.max(1, Math.min(ROUTE_HUB_AT, d0[t1] - 2));
  const sumT = k => { const d = bfs(k, all); return targets.reduce((s, t) => s + d[t], 0); };
  const H = keys.filter(k => d0[k] === hubD && d0[k] + dT[k] === d0[t1]).sort((a, b) => sumT(a) - sumT(b) || adj[b].length - adj[a].length || (a < b ? -1 : 1))[0];
  const corridor = [H]; while (corridor[0] !== S) { const c = corridor[0]; corridor.unshift(adj[c].filter(n => d0[n] === d0[c] - 1)[0]); }
  const C = new Set(corridor.slice(0, -1)), band = { [H]: 'hub' }, entry = {}, roads = {}, tree = new Set([H]), edges = new Set();
  for (let i = 1; i < corridor.length; i++) edges.add(E(corridor[i - 1], corridor[i]));
  // the roads, boss by boss
  for (const t of targets) {
    const ok = k => !C.has(k) && (k === t || !T.has(k)), d = bfs([...tree].filter(k => !T.has(k)), ok), path = [t];
    if (!(t in d)) continue;
    while (!tree.has(path[0])) { const c = path[0]; path.unshift(adj[c].filter(n => n in d && d[n] === d[c] - 1 && (tree.has(n) ? !T.has(n) : ok(n)))[0]); }
    entry[t] = path[0]; roads[t] = path;
    for (let i = 1; i < path.length; i++) { edges.add(E(path[i - 1], path[i])); if (!tree.has(path[i])) { tree.add(path[i]); band[path[i]] = t; } }
  }
  // bands: every other room joins the nearest road (not through the hub or a boss's room)
  const origin = {}, hop = {}, q = [...tree].filter(k => !T.has(k) && k !== H), seen = new Set([...tree, ...C]);
  for (const k of q) { origin[k] = k; hop[k] = 0; }
  for (let h = 0; h < q.length; h++) { const k = q[h]; for (const t of adj[k]) if (!seen.has(t) && !T.has(t)) { seen.add(t); band[t] = band[k]; origin[t] = origin[k]; hop[t] = hop[k] + 1; q.push(t); } }
  // doors: every door inside one band (the hub and the corridor keep only their road)
  for (const a of keys) for (const b of adj[a]) if (a < b && band[a] && band[a] === band[b] && band[a] !== 'hub' && !T.has(a) && !T.has(b)) edges.add(E(a, b));
  const graph = () => { const n = {}; for (const k of keys) n[k] = []; for (const e of edges) { const [a, b] = e.split('|'); n[a].push(b); n[b].push(a); } for (const k of keys) n[k].sort(); return n; };
  // a room nothing reaches (cut off by the corridor) joins a reached neighbour's band
  for (let guard = 0; guard < keys.length; guard++) {
    const reach = bfs(S, all, graph()), lost = keys.filter(k => !(k in reach));
    if (!lost.length) break;
    // (a room beside only the corridor hangs off a corridor room, never the start, as a nook)
    const okN = (n, loose) => n in reach && !T.has(n) && n !== S && (loose || !C.has(n));
    const loose = !lost.some(k => adj[k].some(n => okN(n, false)));
    const k = lost.find(k => adj[k].some(n => okN(n, loose))); if (!k) break;
    const n = adj[k].filter(n => okN(n, loose)).sort((a, b) => (band[a] === 'hub') - (band[b] === 'hub') || (a < b ? -1 : 1))[0];
    edges.add(E(k, n)); band[k] = C.has(n) ? 'nook' : band[n] === 'hub' ? targets[0] : band[n]; origin[k] = origin[n] || n; hop[k] = (hop[n] || 0) + 1;
    for (const m of adj[k]) if (band[m] === band[k] && m in reach && !C.has(m) && !T.has(m)) edges.add(E(k, m));
  }
  // levels
  const level = {}; for (const k of corridor) level[k] = low;
  let nb = graph();
  for (const t of targets) {
    if (!(t in entry)) continue;
    const e = entry[t], d = bfs(e, k => band[k] === t || k === e, nb), dt = d[t] || 1, a = level[e] ?? low;
    for (const k of keys) if (band[k] === t && (origin[k] === k || k === t)) level[k] = k === t ? lvT[t] : Math.min(lvT[t] - 1, Math.max(a, Math.round(a + (lvT[t] - a) * (d[k] ?? dt) / dt)));
  }
  for (const k of keys) if (!(k in level) && origin[k] && origin[k] in level) level[k] = Math.min(level[origin[k]] + (hop[k] >= 3 ? 1 : 0), top - 1);
  for (const k of keys) if (!(k in level)) level[k] = low;
  // shortcuts: after each mini-boss, the door into the next boss's road that saves the most walking
  const shortcuts = [];
  for (let i = 0; i < targets.length - 1; i++) {
    const t = targets[i], nx = targets[i + 1], dk = bfs(nx, all, nb), dn = bfs(t, all, nb), base = dn[nx];
    let best = null;
    for (const u of keys.filter(k => dn[k] <= 2 && !C.has(k))) for (const v of adj[u]) {
      if (edges.has(E(u, v)) || C.has(v) || !(v in dk) || T.has(v) && v !== nx) continue;
      const g = base - (dn[u] + 1 + dk[v]); if (g > 0 && (!best || g > best.gain)) best = { from: u, to: v, mini: t, gain: g };
    }
    if (best) { shortcuts.push(best); edges.add(E(best.from, best.to)); nb = graph(); }
  }
  return { start: S, hub: H, corridor, targets, band, level, edges: [...edges].sort(), shortcuts, roads, origin, hop };
}

// Rewrites a world's source tables to its plan (once); returns the plan.
function routeEnsure(region) {
  if (ROUTES[region]) return ROUTES[region];
  const tables = routeTables(region); if (!tables.length) return null;
  // the straight links a tile world puts in place of its diagonal walkways count as doors
  const th = typeof GEN_THEMES !== 'undefined' && typeof GEN_REGIONS !== 'undefined' && GEN_REGIONS[region] && GEN_THEMES[GEN_REGIONS[region].theme];
  const links = th && th.extraLinks && region !== 'city' && region !== 'elaris' ? th.extraLinks() : [];
  const src = JSON.parse(JSON.stringify(tables[0]));
  for (const [a, d, b] of links) if (src[a] && src[b] && !src[a].exits[d]) src[a].exits[d] = b;
  const plan = routePlan(src, routeRoles(region)), nb = {};
  for (const k of Object.keys(src)) nb[k] = new Set();
  plan.links = links;
  for (const e of plan.edges) { const [a, b] = e.split('|'); nb[a].add(b); nb[b].add(a); }
  for (const t of tables) for (const [k, r] of Object.entries(t)) {
    if (!r || !r.exits || !nb[k]) continue;
    const exits = {};
    for (const b of [...nb[k]].sort()) { const d = routeDirOf(k, b); if (d) exits[d] = b; }
    r.exits = exits;
    if (k !== plan.start) { r.level = plan.level[k]; if (region === 'city' && !plan.targets.includes(k)) r.zone = Math.max(1, Math.min(8, plan.level[k])); }
  }
  if (th) th.linksCache = null;
  if (typeof regionDistanceCache !== 'undefined') delete regionDistanceCache[region];
  return ROUTES[region] = plan;
}
function routeOn(region = activeRegion) { return ROUTE_WORLDS.includes(region) && !!ROUTES[region]; }
function routeShortcutLock(token) { const k = token.slice(6); return ROUTES[activeRegion] && ROUTES[activeRegion].shortcuts.find(s => s.mini === k) || null; }
// a shortcut opens once its mini-boss has fallen
function routeMiniBeaten(key) { const r = rooms[key], id = r && r.enemy && r.enemy[0]; return !!(id && state && (state.bosses || []).includes(id)); }

for (const w of ROUTE_WORLDS) routeEnsure(w);

const hasRelicBeforeRoutes = hasRelic;
hasRelic = function (id) { if (typeof id === 'string' && id.startsWith('route:')) return routeMiniBeaten(id.slice(6)) || hasRelicBeforeRoutes(id); return hasRelicBeforeRoutes(id); }; // (a save may also hold the token itself: tests/playtest-walk.cjs opens every door)
const configureRegionBeforeRoutes = configureRegion;
configureRegion = function (region) {
  if (ROUTE_WORLDS.includes(region)) routeEnsure(region);
  const out = configureRegionBeforeRoutes.apply(this, arguments);
  const plan = ROUTES[region];
  if (plan) for (const s of plan.shortcuts) for (const [a, b] of [[s.from, s.to], [s.to, s.from]]) {
    const r = rooms[a], d = r && routeDirOf(a, b);
    if (d && routeTo(r.exits[d]) === b && !(typeof r.exits[d] === 'object' && r.exits[d].requires)) r.exits[d] = { to: b, requires: 'route:' + s.mini };
  }
  return out;
};
const transitionBeforeRoutes = transition;
transition = function (dir) {
  const info = exitInfo(dir);
  if (info && typeof info.requires === 'string' && info.requires.startsWith('route:') && doorLocked(info)) {
    const k = info.requires.slice(6), e = rooms[k] && rooms[k].enemy && enemies[rooms[k].enemy[0]];
    toast('A shortcut, barred from this side of ' + rooms[k].name + '. It opens once ' + (e ? e.name : 'its guardian') + ' falls.');
    return false;
  }
  return transitionBeforeRoutes(dir);
};
// The first Nexus Waypoint (Round 229: a few rooms in, alone in its room) stands on the corridor, two rooms from the start; a save
// that found it in its old room has it in its new one.
const ROUTE_OLD_WAYPOINT = {};
if (typeof FIRST_WAYPOINT_ROOMS !== 'undefined') for (const w of ROUTE_WORLDS) {
  const P = ROUTES[w], key = P && P.corridor[Math.min(2, P.corridor.length - 1)];
  if (!key || FIRST_WAYPOINT_ROOMS[w] === key) continue;
  ROUTE_OLD_WAYPOINT[w] = FIRST_WAYPOINT_ROOMS[w]; FIRST_WAYPOINT_ROOMS[w] = key;
  if (typeof NEXUS_POINTS !== 'undefined' && NEXUS_POINTS[w]) NEXUS_POINTS[w].start = key;
}
if (typeof ensureExplore === 'function') {
  const ensureExploreBeforeRoutes = ensureExplore;
  ensureExplore = function (s = state) {
    const r = ensureExploreBeforeRoutes.apply(this, arguments);
    if (s && s.poi && Array.isArray(s.poi.nexus)) for (const [w, old] of Object.entries(ROUTE_OLD_WAYPOINT)) {
      const o = w + ':' + old, n = w + ':' + FIRST_WAYPOINT_ROOMS[w], i = s.poi.nexus.indexOf(o);
      if (i >= 0) { if (s.poi.nexus.includes(n)) s.poi.nexus.splice(i, 1); else s.poi.nexus[i] = n; }
    }
    return r;
  };
}
// What grows "with distance from the start" (patrol counts, elite chance, heavy hits, armor: regionDistanceFrac) follows the route's
// levels in a routed world, so it rises with the enemies toward each boss, not with how far round the roads a room lies.
if (typeof regionDistanceFrac === 'function') {
  const regionDistanceFracBeforeRoutes = regionDistanceFrac;
  regionDistanceFrac = function (key, region = activeRegion) {
    const P = ROUTES[region]; if (!P || !(key in P.level)) return regionDistanceFracBeforeRoutes.apply(this, arguments);
    if (key === P.start) return 0;
    const lv = Object.values(P.level), lo = Math.min(...lv), hi = Math.max(...P.targets.map(t => P.level[t]));
    return hi > lo ? Math.max(0, Math.min(1, (P.level[key] - lo) / (hi - lo))) : 0;
  };
}

// --- Round 860: what stands along the route ---
// Owner: "quests become available for objectives up ahead ... avoid backtracking ... limit his pathing options to the first quest".
// In a routed world the corridor and hub hold only: the first Nexus Waypoint (corridor[2]), the city's Patch (corridor[1], her first
// talk is the city's opening objective) and the hunt quest's giver (the hub: the first quest, on the one road in). Every other object
// takes its room by the route's play order (routePlayOrder: the corridor, then each boss's road from where it leaves the road
// before, each side room right after the road room it hangs from):
//   - each quest's giver stands before its target, the earliest free room in the target's band (the quest is picked up on entering
//     the band and its objective lies ahead); the elite quest's in the first band;
//   - the switches (the city's breakers, the other worlds' relays) one per boss band, so each is passed on the way;
//   - a vault those switches open stands in the first free room after the last switch (it is reached with all three thrown);
//   - the Wanted Board in the first free room past the hub;
//   - a sealed door's quest pieces (shown once the quest is taken at the door) in the boss's band, nearest the door.
function routeOf(region = activeRegion) { return typeof ROUTES !== 'undefined' && ROUTES[region] || null; }
function routeReserved(key, region = activeRegion) { const P = routeOf(region); return !!P && P.corridor.includes(key); }
const routeOrderCache = {};
function routePlayOrder(region = activeRegion) {
  const P = routeOf(region); if (!P) return [];
  if (routeOrderCache[region]) return routeOrderCache[region];
  const out = [], seen = new Set(), add = k => { if (k && !seen.has(k)) { seen.add(k); out.push(k); } };
  const keys = Object.keys(P.level).concat(P.start).sort();
  const sides = o => keys.filter(k => P.origin[k] === o && k !== o).sort((a, b) => (P.hop[a] || 0) - (P.hop[b] || 0) || (a < b ? -1 : 1));
  for (const k of P.corridor) { add(k); for (const s of keys.filter(k2 => P.band[k2] === 'nook' && P.origin[k2] === k)) add(s); }
  for (const s of sides(P.hub)) add(s); // (Round 865: the Chronospire's rooms off its hub)
  for (const t of P.targets) for (const k of (P.roads[t] || []).slice(1)) { add(k); for (const s of sides(k)) add(s); }
  for (const k of keys) add(k);
  return routeOrderCache[region] = out;
}
function routeIndex(key, region = activeRegion) { const i = routePlayOrder(region).indexOf(key); return i < 0 ? 1e9 : i; }
function routeBandOf(key, region = activeRegion) { const P = routeOf(region); return P ? (P.targets.includes(key) ? key : P.band[key]) : null; }
// one room a boss band, in the order the bands are met (seeded within a band)
function routeOnePerBand(keys, tag) {
  const P = routeOf(), rand = seeded(hashSeed(state.seed + tag + activeRegion)), out = [];
  for (const t of P.targets) { const c = keys.filter(k => P.band[k] === t && !P.targets.includes(k) && !routeReserved(k) && !out.includes(k)).sort(); if (c.length) out.push(c[Math.floor(rand() * c.length)]); }
  for (const k of keys.filter(k => !routeReserved(k) && !P.targets.includes(k) && !out.includes(k)).sort((a, b) => routeIndex(a) - routeIndex(b))) { if (out.length >= 3) break; out.push(k); }
  return out;
}

// --- Round 865: the Chronospire's route ---
// Its room map is generated (chrono-gen.js, chronoGraph: a corridor from the gate, wings behind breaker-sealed doors, every step of
// the chain ahead of the one before), so its doors are never rewritten here; the route plan is read off the map, so the objects
// placed by route-placement.js follow it as in the other worlds: the corridor and hub hold only the first waypoint, the vault
// stands after the last breaker, quest givers along the way. Its targets are its five fights in the order of play.
function chronoRoutePlan(g) {
  const L = g.layout, R = g.roles, keys = Object.keys(L).sort(), adj = {};
  for (const k of keys) adj[k] = Object.values(L[k].exits).map(routeTo).filter(t => L[t]).sort();
  const path = (from, to) => { const p = { [from]: null }, q = [from]; for (let h = 0; h < q.length && !(to in p); h++) for (const t of adj[q[h]]) if (!(t in p)) { p[t] = q[h]; q.push(t); } const out = []; for (let c = to; c !== undefined && c !== null; c = p[c]) out.unshift(c); return out; };
  const hub = L[g.waypoint] && g.corridor.length && adj[g.corridor[g.corridor.length - 1]].includes(g.waypoint) ? g.waypoint : path(R.start, R.mini1)[g.corridor.length];
  const corridor = g.corridor.concat(hub), targets = [R.mini1, R.boss1, R.mini2, R.boss2, R.boss], roads = {}, band = { [hub]: 'hub' }, onRoad = new Set(corridor);
  let at = hub;
  for (const t of targets) {
    const p = path(at, t); let i = 0; while (i < p.length - 1 && onRoad.has(p[i + 1])) i++;
    roads[t] = p.slice(i); for (const k of roads[t]) if (!onRoad.has(k)) { onRoad.add(k); if (k !== t) band[k] = t; }
    at = t;
  }
  // (rooms off the hub hang from it, in the first fight's band; the corridor has no side rooms)
  const origin = {}, hop = {}, q = [...onRoad].filter(k => k === hub || !corridor.includes(k) && !targets.includes(k));
  for (const k of q) { origin[k] = k; hop[k] = 0; }
  for (let h = 0; h < q.length; h++) for (const t of adj[q[h]]) if (!(t in origin) && !onRoad.has(t)) { origin[t] = origin[q[h]]; hop[t] = hop[q[h]] + 1; band[t] = band[q[h]] === 'hub' ? targets[0] : band[q[h]]; q.push(t); }
  const level = {}; for (const k of keys) level[k] = k === R.start ? (L[hub].level || 0) : L[k].level;
  return { start: R.start, hub, corridor, targets, band, level, roads, origin, hop, edges: [], links: [], shortcuts: (g.shortcuts || []).map(s => ({ from: s.from, to: s.to, mini: R[s.mini], gain: s.gain })), chrono: true };
}
if (typeof chronoApplyGraph === 'function') {
  const chronoApplyGraphBeforeRoutes = chronoApplyGraph;
  chronoApplyGraph = function (g) { const out = chronoApplyGraphBeforeRoutes.apply(this, arguments); ROUTES.chronospire = chronoRoutePlan(g); delete routeOrderCache.chronospire; return out; };
  if (typeof chronoMap !== 'undefined' && chronoMap) ROUTES.chronospire = chronoRoutePlan(chronoMap);
}

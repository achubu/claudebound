'use strict';
// Round 663 (owner: "make sure all world generation is procedural ... creating a new world should be simple, the next time we do
// it, i don't want to run into any edge issues or collision issues that we see in other worlds"). One contract every world played
// on the generator must keep, on several seeds. The worlds are read from GEN_REGIONS (every region whose generator is live), so a
// new world is checked the day it is switched on, with no list here to extend. Before this, most of these rules were tested on the
// city (and some on Solaris) only, or by browser scripts outside the suite.
//
//   1. Objects (roomObjects: every system that places one): each picture keeps CITY_ITEM_GAP clear of every sprite (buildings,
//      landmarks, yard pieces, trees, pools, rubble, cars, street furniture, bridges) and of every other object in its room,
//      stands on walkable, reachable ground off the street; edges (kerbs, rims, sea wall, island rims) only where a room has no
//      other spot, and no more than a few such objects per world.
//   2. Doors: every door sets you down on walkable ground.
//   3. Borders: every side of every yard and park has a border (a street's kerb, its own rim, or its neighbour's).
//   4. Trees: every tree's canopy stands inside its park; no palm's trunk in a pool.
//   5. Clutter: no street clutter's picture over a building or a landmark.
//   6. Bridges: every street cell over water or open sky lies under a bridge's deck; no two bridges' decks overlap; parked cars and
//      street furniture keep CITY_BRIDGE_CLEAR from every bridge (by their pictures' boxes).
//   7. Cars and furniture: no street furniture's picture within CITY_SPRITE_GAP of a parked car's.
//   8. Its own world (Round 664): a world's theme plans its own rooms, never another's (its keys, start, boss rooms, extra links
//      and main roads come from its own data), and no two worlds share a cache. A new world made by copying a theme cannot
//      quietly plan the world it was copied from.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const SEEDS = (process.env.SEEDS || '77,9').split(',').map(Number);
const regions = JSON.parse(run(`JSON.stringify(Object.keys(GEN_REGIONS).filter(r => genLive(r)))`));
assert(regions.length >= 5, 'the generated worlds: ' + regions);
const totals = {}, fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); }, none = (list, msg) => check(!list.length, msg);
// 8. every live world answers for itself (once: it does not depend on the seed's layout)
{ const own = JSON.parse(run(`(() => { const out = {}, caches = {};
    for (const region of ${JSON.stringify(regions)}) { newGame(); state.seed = ${SEEDS[0]}; state.region = region; configureRegion(region); cityGenEnsure();
      const G = GEN_REGIONS[region], T = GEN_THEMES[G.theme], o = out[region] = { bad: [] }, keys = Object.keys(rooms), bad = m => o.bad.push(m);
      if (T.id !== G.theme) bad('theme id ' + T.id + ' is not ' + G.theme);
      if (G.rooms === 'tile') { const D = TILE_WORLD_DATA[region], tk = T.keys();
        if (tk.length !== Object.keys(D.layout).length || tk.some(k => !D.layout[k])) bad('keys() are not its own layout');
        if (T.startKey !== D.roles.start || regionStartRoom() !== T.startKey) bad('start ' + T.startKey + ' is not its own (' + D.roles.start + ')');
        if (T.bossRooms().some(k => !Object.values(D.roles).includes(k))) bad('boss rooms are not its own roles');
        if (T.extraLinks().some(([a, , b]) => !D.layout[a] || !D.layout[b])) bad('extra links outside its own rooms'); }
      for (const k of keys) { if (!GEN.world(k)) bad('no world cell for room ' + k); }
      genWith(G.theme, () => { if (T.mains) T.mains(chronoSeed()); if (T.rivers) T.rivers(chronoSeed()); });
      for (const c of ['mainsCache', 'riverCache', 'linksCache']) if (T[c]) { const at = (caches[c] = caches[c] || new Map()); if (at.has(T[c])) bad(c + ' shared with ' + at.get(T[c])); else at.set(T[c], region); } }
    return JSON.stringify(out); })()`));
  for (const [region, o] of Object.entries(own)) none(o.bad, region + ': its theme plans its own world: ' + o.bad.join(', '));
  console.log('ok every world plans its own rooms (' + Object.keys(own).join(', ') + ')'); }
// every rule is checked in every world before the test fails, so one run lists all that is wrong
for (const seed of SEEDS) for (const region of regions) {
  const r = JSON.parse(run(`(() => { newGame(); state.seed = ${seed}; state.region = '${region}'; configureRegion('${region}'); cityGenEnsure();
    const theme = genTheme(), sd = chronoSeed(), keys = Object.keys(rooms), o = { objects: 0, objBad: [], objEdge: [], objWalk: [], doors: [], borders: [], trees: 0, treeBad: [], clutterBad: [], bridges: 0, bridgeMiss: [], bridgeMeet: [], bridgeNear: [], carNear: [] };
    // 1. objects
    const objs = {}; for (const k of keys) objs[k] = roomObjects(k);
    genWith(theme, () => { const G = CITY_ITEM_GAP, hit = (A, B) => A.x0 - G < B.x1 && A.x1 + G > B.x0 && A.y0 - G < B.y1 && A.y1 + G > B.y0;
      for (const k of keys) { const sprites = citySpriteBoxes(sd, k, cityGenPlan(k));
        for (const it of objs[k]) { o.objects++; const B = cityItemBox(it, it.type), tag = k + ' ' + it.src + ':' + it.type + '@' + Math.round(it.x) + ',' + Math.round(it.y);
          for (const s of sprites) if (hit(B, s)) (s.kind.startsWith('edge:') ? o.objEdge : o.objBad).push(tag + ' by ' + s.kind);
          for (const it2 of objs[k]) if (it2 !== it && !(it2.x === it.x && it2.y === it.y && it2.src === it.src) && hit(B, cityItemBox(it2, it2.type))) o.objBad.push(tag + ' by ' + it2.src + ':' + it2.type);
          if (!walkable(k, it.x, it.y) || cityItemOnStreet(k, it.x, it.y) || (typeof organicReachableAt === 'function' && !organicReachableAt(k, it))) o.objWalk.push(tag); } } });
    o.objEdge = [...new Set(o.objEdge.map(s => s.split(' by ')[0]))];
    // 2. doors
    for (const k of keys) for (const d of ['n', 's', 'e', 'w']) { if (!rooms[k].exits[d]) continue; const dd = organicDoor(k, d); if (!dd || !walkable(k, dd.inward.x, dd.inward.y)) o.doors.push(k + d); }
    genWith(theme, () => { const wl = genWorld(sd), L = wl.lotsPx, C = 25, rim = l => l.use === 'park' || cityIsYard(l);
      // 3. borders (as tests/city-layout.test.cjs, Round 469)
      if (L.length) cityRimKeep(L[0]); const idx = wl.lotIndex;
      L.forEach((l, i) => { if (!rim(l)) return; const keep = cityRimKeep(l), x0 = l.r[0] / C, y0 = l.r[1] / C, x1 = l.r[2] / C, y1 = l.r[3] / C;
        const side = (X, Y, NX, NY) => { if (NX < 0 || NY < 0 || NX >= wl.CW || NY >= wl.CH) return; if (keep(X, Y, NX, NY)) return; if (wl.cell[NY * wl.CW + NX] === 2) return; if (keep.inArea && keep.inArea(NX, NY)) return;
          const j = idx[NY * wl.CW + NX]; if (j >= 0 && j !== i && rim(L[j]) && cityRimKeep(L[j])(NX, NY, X, Y)) return; o.borders.push(i + '@' + X + ',' + Y + '>' + NX + ',' + NY); };
        for (let x = x0; x < x1; x++) { side(x, y0, x, y0 - 1); side(x, y1 - 1, x, y1); } for (let y = y0; y < y1; y++) { side(x0, y, x0 - 1, y); side(x1 - 1, y, x1, y); } });
      // 4. trees (as tests/solaris-gen.test.cjs, Rounds 489-490)
      for (const l of L) { if (l.use !== 'park') continue; const bx = [l.r[0] + 4, l.r[1] + 4, l.r[2] - 4, l.r[3] - 4], pool = cityOasisPool(bx, bx[2] - bx[0], bx[3] - bx[1]);
        for (const [x, y, rr] of cityParkTrees(chronoRng(sd + ':roof:' + l.seed), bx, bx[2] - bx[0], bx[3] - bx[1])) { o.trees++; const m = 1.3 * rr + CITY_TREE_INSET - 0.01;
          if (x - m < bx[0] || x + m > bx[2] || y - m < bx[1] || y + m > bx[3]) o.treeBad.push('canopy ' + l.seed); if (pool && cityTreeFootInPool([x, y, rr], pool)) o.treeBad.push('in pool ' + l.seed); } }
      // 5. clutter, 6. bridges, 7. cars and furniture, room by room
      const hole = GEN.hole && CITY_HAS('bridge'), g = CITY_BRIDGE_CLEAR - 1, near = (a, q, m) => a[0] < q[2] + m && a[2] > q[0] - m && a[1] < q[3] + m && a[3] > q[1] - m;
      for (const k of keys) { const p = cityGenPlan(k), [wx, wy] = GEN.world(k), ox = wx * 800, oy = wy * 500, furn = cityStreetFurniture(sd, p), cars = cityParkedCars(sd, p).map(cityCarBox);
        for (const f of furn) { if (f.slot === 'clutter') { const hw = f.h * 0.7, X = f.x + ox, Y = f.y + oy;
            if (L.some(l => { const I = l.use === 'roof' ? 8 : l.use === 'landmark' ? 4 : -1; return I >= 0 && X - hw < l.r[2] - I && X + hw > l.r[0] + I && Y - f.h < l.r[3] - I && Y > l.r[1] + I; })) o.clutterBad.push(k + ' ' + f.n); }
          const fb = cityFurnitureBox(f); if (cars.some(c => near(fb, c, CITY_SPRITE_GAP - 0.01))) o.carNear.push(k + ' ' + (f.slot || f.n)); }
        if (!hole) continue; const bb = genBridgeBoxes(sd, k); o.bridges += bb.length;
        for (let i = 0; i < bb.length; i++) for (let j = i + 1; j < bb.length; j++) if (near(bb[i].deck, bb[j].deck, 0)) o.bridgeMeet.push(k);
        for (let Y = 0; Y < FG_ROWS; Y++) for (let X = 0; X < FG_COLS; X++) { const GX = wx * FG_COLS + X, GY = wy * FG_ROWS + Y; if (wl.cell[GY * wl.CW + GX] !== 2 || !GEN.hole(sd, Math.floor(GX / 2), Math.floor(GY / 2))) continue;
          const cx = X * 25 + 12.5, cy = Y * 25 + 12.5; if (!bb.some(q => cx >= q[0] && cx <= q[2] && cy >= q[1] && cy <= q[3])) o.bridgeMiss.push(k + '@' + X + ',' + Y); }
        for (const c of cars) if (bb.some(q => near(c, q, g))) o.bridgeNear.push(k + ' car'); for (const f of furn) if (bb.some(q => near(cityFurnitureBox(f), q, g))) o.bridgeNear.push(k + ' ' + (f.slot || f.n)); } });
    return JSON.stringify(o); })()`));
  const at = region + ' seed ' + seed + ': ', few = a => a.slice(0, 8).join(', ') + (a.length > 8 ? ' ... (' + a.length + ')' : '');
  const T = totals[region] || (totals[region] = { objects: 0, edge: 0, bridges: 0, trees: 0 }); T.objects += r.objects; T.edge += r.objEdge.length; T.bridges += r.bridges; T.trees += r.trees;
  if (r.objEdge.length) console.log('  ' + at + 'objects touching an edge (no spot clear of edges in their room): ' + few(r.objEdge));
  check(r.objects >= 30, at + 'every system places its objects (' + r.objects + ')');
  none(r.objBad, at + 'every object keeps ' + 'CITY_ITEM_GAP clear of every sprite and every other object: ' + few(r.objBad));
  none(r.objWalk, at + 'every object stands on walkable, reachable ground off the street: ' + few(r.objWalk));
  check(r.objEdge.length <= 2, at + 'objects keep clear of edges (at most two rooms with no other spot): ' + few(r.objEdge));
  none(r.doors, at + 'every door sets you down on walkable ground: ' + few(r.doors));
  none(r.borders, at + 'every side of a yard or park has a border: ' + few(r.borders));
  none(r.treeBad, at + 'every tree inside its park, no palm in a pool: ' + few(r.treeBad));
  none(r.clutterBad, at + 'no street clutter over a building: ' + few(r.clutterBad));
  none(r.carNear, at + 'no street furniture against a parked car: ' + few(r.carNear));
  none(r.bridgeMiss, at + 'every street over water or sky is under a bridge: ' + few(r.bridgeMiss));
  none(r.bridgeMeet, at + 'no two bridges overlap: ' + few(r.bridgeMeet));
  none(r.bridgeNear, at + 'cars and street furniture keep CITY_BRIDGE_CLEAR from every bridge: ' + few(r.bridgeNear));
  console.log('ok ' + at + r.objects + ' objects, ' + r.trees + ' trees, ' + r.bridges + ' bridges');
}
assert(!fails.length, fails.length + ' broken rules:\n  ' + fails.join('\n  '));
console.log('PASS: every generated world (' + regions.join(', ') + ') keeps the contract on seeds ' + SEEDS.join(', ') + '.');

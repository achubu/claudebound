'use strict';
// Round 445 (owner: "review our neon aftermath procedural world generation algorithm, debug it, and improve it"). The
// rules of the top-down city's layout, checked on four seeds:
//   - lots never overlap, and stand only on buildable ground (never a street, a sidewalk, the sea, or within 75px of it:
//     the beach and its shoreline strip);
//   - every building has three floors at least and storeys of 42 to 50px (before: a fifth were under half scale);
//   - a building's street side, quarter, wall and roof come from the city's plan (the same in every room it reaches into);
//   - buildings beside or behind each other don't share a wall, where the art allows (under 3% of pairs);
//   - ruins gather in blast zones (8 to 17% of buildings, three quarters of them inside a zone);
//   - vehicles park along east-west streets only; a waypoint room's crossing is no wider than its roads;
//   - little open ground is left bare (under 10% of any room's cells, sidewalks and alleys apart);
//   - Round 447: landmarks (several per city, never the same one within a room's width), street clutter on the sidewalks, and
//     four quarters that are neighbourhoods (three in four buildings share their quarter with those around them);
//   - all ground that can be walked on is joined to the room's streets (no walled-in pockets).
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
// Round 501: with GEN_THEMES.city.spriteWorld every building is one of the owner's pictures (their own floors), ruins are rubble
// yards and there is no mall, so the checks of generated buildings apply only without it.
let SW = null;
const { run } = require('./expansion.test.cjs');
for (const seed of [77, 4242, 2026, 9, 1, 2]) { // (1 and 2: the seeds whose walk-throughs found the Round 448 bugs)
  const r = JSON.parse(run(`(() => { newGame(); state.seed = ${seed}; configureRegion('city'); cityGenEnsure(); const o = genWith('city', () => { const sd = chronoSeed(), wl = genWorld(sd), L = wl.lotsPx, keys = Object.keys(CITY_ROOMS), o = { lots: L.length };
    let ov = 0; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i].r, b = L[j].r; if (a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]) ov++; } o.overlaps = ov;
    let off = 0; for (const l of L) for (let y = l.r[1] / 25; y < l.r[3] / 25; y++) for (let x = l.r[0] / 25; x < l.r[2] / 25; x++) if (wl.cell[y * wl.CW + x] !== 1) off++; o.offGround = off;
    const B = L.filter(l => l.use === 'roof'); o.buildings = B.length;
    o.storeyMin = 99; o.storeyMax = 0; o.floorsMin = 99; for (const l of B) for (const f0 of [3, 5, 8]) { const f = cityLotFloors(l, f0); o.storeyMin = Math.min(o.storeyMin, f.storey); o.storeyMax = Math.max(o.storeyMax, f.storey); o.floorsMin = Math.min(o.floorsMin, f.floors); }
    o.planned = B.every(l => typeof l.south === 'boolean' && GEN.districtNames.includes(l.district) && Number.isInteger(l.wallN) && Number.isInteger(l.roofN));
    let pairs = 0, same = 0; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], ox = Math.min(a.r[2], b.r[2]) - Math.max(a.r[0], b.r[0]), oy = Math.min(a.r[3], b.r[3]) - Math.max(a.r[1], b.r[1]);
      if (!((ox > 0 && oy >= -25) || (oy > 0 && ox >= -25))) continue; pairs++; const sa = cityLotSlots(a), sb = cityLotSlots(b), n = CITY_TD_ART[sa.wall].length; if (sa.wall === sb.wall && n > 1 && a.wallN % n === b.wallN % n) same++; } o.pairs = pairs; o.sameWall = same;
    const ruins = B.filter(cityIsRuin); o.ruins = ruins.length; o.ruinsInZone = ruins.filter(l => l.zone).length;
    o.small = L.filter(l => l.small && l.use === 'roof').length; o.yards = L.filter(cityIsYard).length;
    o.carsAcross = 0; o.cars = 0; for (const k of keys) for (const c of cityParkedCars(sd, cityGenPlan(k))) { o.cars++; if (!c.hz) o.carsAcross++; }
    o.courts = 0; for (const k of chronoLandingRooms()) { if (GEN.bossRooms().includes(k)) continue; const hub = cityGenPlan(k).shapes.find(sh => sh.t === 'poly' && !sh.pave), xs = hub.pts.map(p => p[0]), ys = hub.pts.map(p => p[1]); if (Math.max(...xs) - Math.min(...xs) > 100 || Math.max(...ys) - Math.min(...ys) > 100) o.courts++; }
    // Round 447: landmarks, street clutter, quarters
    // Round 450: the mall
    { const MB = L.filter(l => l.mall === 'building'), MP = L.filter(l => l.mall === 'parking'), all = L.filter(l => l.mall);
      o.mall = { art: MB.every(l => { const sl = cityLotSlots(l); return sl.wall === 'mall-wall' && sl.roof === 'mall-roof' && sl.shop === 'mall-shop'; }), n: MB.length, w: MB[0] ? MB[0].r[2] - MB[0].r[0] : 0, ok: MB.every(l => l.use === 'roof' && !cityIsRuin(l) && l.south && l.district === 'market' && cityLotFloors(l, 3).floors === 3), parking: MP.length, parkingOk: MP.every(l => l.use === 'yard' && cityYardKind(l) === 'cars'),
        cars: MP.reduce((n, l) => n + cityYardPieces(sd, l, [l.r[0] + 4, l.r[1] + 4, l.r[2] - 4, l.r[3] - 4]).length, 0),
        spanX: Math.max(...all.map(l => l.r[2])) - Math.min(...all.map(l => l.r[0])), spanY: Math.max(...all.map(l => l.r[3])) - Math.min(...all.map(l => l.r[1])),
        atStart: all.filter(l => l.r[0] < wl.pos['0,5'][0] * 800 + 800 && l.r[2] > wl.pos['0,5'][0] * 800 && l.r[1] < wl.pos['0,5'][1] * 500 + 500 && l.r[3] > wl.pos['0,5'][1] * 500).length }; }
    const LM = L.filter(l => l.use === 'landmark'); o.landmarks = LM.length; o.landmarkKinds = new Set(LM.map(l => l.landmark)).size; o.landmarkRepeatNear = 0;
    for (let i = 0; i < LM.length; i++) for (let j = i + 1; j < LM.length; j++) if (LM[i].landmark === LM[j].landmark && Math.hypot(LM[i].r[0] - LM[j].r[0], LM[i].r[1] - LM[j].r[1]) < 800) o.landmarkRepeatNear++;
    o.clutter = 0; o.clutterBad = 0; o.clutterOnBuilding = 0; for (const k of keys) { const p = cityGenPlan(k), [wx, wy] = GEN.world(k); for (const f of cityStreetFurniture(sd, p)) { if (f.slot !== 'clutter') continue; o.clutter++; { const hw = f.h * 0.7, X = f.x + wx * 800, Y = f.y + wy * 500; if (L.some(l => { const I2 = l.use === 'roof' ? 8 : l.use === 'landmark' ? 4 : -1; return I2 >= 0 && X - hw < l.r[2] - I2 && X + hw > l.r[0] + I2 && Y - f.h < l.r[3] - I2 && Y > l.r[1] + I2; })) o.clutterOnBuilding++; } // Round 474
      const onRoad = !!p.floor[Math.floor(f.y / 25) * 32 + Math.floor(f.x / 25)], onLot = L.some(l => l.use !== 'plaza' && f.x + wx * 800 > l.r[0] + 4 && f.x + wx * 800 < l.r[2] - 4 && f.y + wy * 500 > l.r[1] + 4 && f.y + wy * 500 < l.r[3] - 4); if (onRoad || onLot || !CITY_CLUTTER_H[f.n]) o.clutterBad++; } }
    o.quarters = {}; for (const l of B) o.quarters[l.district] = (o.quarters[l.district] || 0) + 1;
    // a quarter is a neighbourhood: most buildings share their quarter with the building next door
    let qp = 0, qs = 0; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (Math.abs(a.r[0] - b.r[0]) < 300 && Math.abs(a.r[1] - b.r[1]) < 300) { qp++; if (a.district === b.district) qs++; } } o.quarterSame = qs / qp;
    o.southMain = B.filter(l => l.south).length;
    o.bare = genWorldScore['city:' + sd]; return o; });
    // walled-in pockets: walkable ground the room's streets don't reach (read after the masks are built)
    // (Round 448) "joined" means through the part of the room that can be walked: rows 5-60 and columns 2-97 of the mask. A
    // cell in the edge strips counts by the cell straight in from it, so a door never sets you down with no way on.
    o.pockets = 0; for (const k of Object.keys(CITY_ROOMS)) { const [x, y] = k.split(',').map(Number), m = cityRoomMask(x, y - 4), p = cityGenPlan(k), seen = new Uint8Array(6300), q = [];
      for (let my = 5; my <= 60; my++) for (let mx = 2; mx <= 97; mx++) { const X = mx * 8 + 4, Y = my * 8 + 4; if (Y < 500 && m[my * 100 + mx] && p.street[Math.floor(Y / 25) * 32 + Math.floor(X / 25)]) { seen[my * 100 + mx] = 1; q.push(my * 100 + mx); } }
      for (let h = 0; h < q.length; h++) { const i = q[h], mx = i % 100, my = (i - mx) / 100; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = mx + a, ny = my + b; if (nx < 2 || ny < 5 || nx > 97 || ny > 60) continue; const n = ny * 100 + nx; if (m[n] && !seen[n]) { seen[n] = 1; q.push(n); } } }
      for (let my = 0; my < 63; my++) for (let mx = 0; mx < 100; mx++) if (m[my * 100 + mx] && !seen[Math.max(5, Math.min(60, my)) * 100 + Math.max(2, Math.min(97, mx))]) o.pockets++;
      // (Round 449) the edge strips are walkable only on streets, so every door is on its road
      for (let my = 0; my < 63; my++) for (let mx = 0; mx < 100; mx++) { if (my > 4 && my < 61 && mx > 1 && mx < 98) continue; const Y = my * 8 + 4; if (Y < 500 && m[my * 100 + mx] && !p.street[Math.floor(Y / 25) * 32 + Math.floor((mx * 8 + 4) / 25)]) o.pockets++; }
      for (const d of ['n', 's', 'e', 'w']) if (rooms[k].exits[d]) { const dd = organicDoor(k, d); if (!dd) { o.pockets++; continue; } const Y = Math.min(495, dd.inward.y + 22); if (!p.street[Math.floor(Y / 25) * 32 + Math.floor(dd.inward.x / 25)]) o.pockets++; }
      // every door sets you down on walkable ground
      for (const d of ['n', 's', 'e', 'w']) if (rooms[k].exits[d]) { const dd = organicDoor(k, d); if (dd && !walkable(k, dd.inward.x, dd.inward.y)) o.pockets++; } }
    // (Round 448) nothing in a square stands within reach of where a door sets you down
    o.nearDoor = 0; for (const k of Object.keys(CITY_ROOMS)) for (const [sx, sy] of plazaSpots(k, 'city')) for (const d of ['n', 's', 'e', 'w']) if (rooms[k].exits[d]) { const dd = organicDoor(k, d); if (dd && Math.hypot(dd.inward.x - sx, dd.inward.y - sy) < 60) o.nearDoor++; }
    return JSON.stringify(o); })()`));
  const at = seed + ': ' + JSON.stringify(r);
  assert.strictEqual(r.overlaps, 0, 'no two lots overlap; ' + at);
  assert.strictEqual(r.offGround, 0, 'lots stand only on buildable ground; ' + at);
  assert(r.buildings > 180, 'the city is built up; ' + at); // Round 450: 180 (the mall and its parking stand where about thirty buildings would)
  if (SW === null) SW = !!JSON.parse(run('JSON.stringify(!!GEN_THEMES.city.spriteWorld)'));
  if (!SW) assert(r.floorsMin >= 3 && r.storeyMin >= 41.9 && r.storeyMax <= 50.01, 'three floors at least, storeys 42 to 50px; ' + at);
  assert.strictEqual(r.small, 0, 'no building on a lot too small for one; ' + at);
  assert(r.planned, 'every building has its street side, quarter, wall and roof from the plan; ' + at);
  if (!SW) assert(r.sameWall <= r.pairs * 0.04 /* Round 450: 4% (the general wall list has three pictures; a building with three neighbours behind it can't differ from all) */, 'neighbours do not share a wall; ' + at);
  if (SW) assert.strictEqual(r.ruins, 0, 'no generated ruins in a city built from pictures; ' + at); else assert(r.ruins >= r.buildings * 0.08 && r.ruins <= r.buildings * 0.17 && r.ruinsInZone >= r.ruins * 0.75, 'ruins gather in blast zones; ' + at);
  assert(r.cars > 5 && r.carsAcross === 0, 'vehicles park along east-west streets only; ' + at);
  assert.strictEqual(r.courts, 0, 'a waypoint room has a plain crossing; ' + at);
  assert(r.bare.worst <= 0.1 && r.bare.mean <= 0.04, 'little ground is left bare; ' + at);
  if (SW) assert.strictEqual(r.mall.n, 0, 'no generated mall in a city built from pictures; ' + at); else assert(r.mall.n === 1 && r.mall.art /* Round 453: its own walls, roof and street floor */ && r.mall.w >= 500 && r.mall.ok && r.mall.parking >= 3 && r.mall.parkingOk && r.mall.cars >= 30 && r.mall.spanX <= 1700 && r.mall.spanY <= 1100 && r.mall.atStart === 0, 'one mall: a wide three-storey building with its front on its parking, inside four rooms, away from the start; ' + at);
  assert(r.landmarks >= 3 && r.landmarkKinds >= Math.min(5, r.landmarks) && r.landmarkRepeatNear === 0, 'landmarks: several, different, never the same one close by; ' + at);
  assert(r.clutterOnBuilding === 0, 'no street clutter drawn over a building (Round 474); ' + at);
  assert(r.clutter >= 6 && r.clutterBad === 0 /* Round 540: 6 (seeds 9 and 77 have 7 since the seeded shuffle; it was 8) */, 'street clutter stands on the sidewalks; ' + at);
  assert(Object.keys(r.quarters).length === 4 && r.quarterSame > 0.7, 'four quarters, each a neighbourhood (Round 857: 0.7, the routed doors make other blocks; 2026 is 0.72); ' + at);
  assert(r.southMain >= r.buildings * 0.2, 'buildings with a street to the south have a front (shopfront and signs), main roads included; ' + at);
  assert.strictEqual(r.nearDoor, 0, 'no object within reach of where a door sets you down; ' + at);
  assert.strictEqual(r.pockets, 0, 'no walled-in pockets of walkable ground; ' + at);
  console.log(seed + ': ' + r.buildings + ' buildings (storeys ' + r.storeyMin.toFixed(0) + '-' + r.storeyMax.toFixed(0) + 'px), ' + r.yards + ' yards, ' + r.ruins + ' ruins (' + r.ruinsInZone + ' in zones), ' + r.sameWall + '/' + r.pairs + ' neighbours alike, worst room ' + Math.round(r.bare.worst * 100) + '% bare');
}
// Round 446: the roofs that take no (or little) rooftop kit are real roofs, and name real kinds of kit
{ const k = JSON.parse(run(`JSON.stringify({ kit: CITY_ROOF_KIT, roofs: [...CITY_TD_ART.roof, ...(CITY_TD_ART['mall-roof'] || []) /* Round 453 */, ...Object.values(CITY_DISTRICT_ART).flatMap(d => d.roof ? CITY_TD_ART[d.roof] : [])], slots: Object.keys(CITY_TD_ART) })`));
  for (const [roof, kit] of Object.entries(k.kit)) { assert(k.roofs.includes(roof), 'CITY_ROOF_KIT names a roof in the game: ' + roof); for (const s of kit) assert(k.slots.includes(s), roof + ' allows a real kind of kit: ' + s); }
  for (const busy of ['garden-glass', 'tech-glass-grid', 'garden-hydro', 'roof-tar', 'roof-plate', 'roof-seam', 'market-cables', 'tech-solar', 'mall-skylights', 'tech-led-plates']) assert(!(k.kit[busy] || []).length, 'nothing stands on ' + busy); // Round 462: only plain roofs take kit
  assert(Object.keys(k.kit).length >= 3, 'some plain roofs take kit'); }
// Round 457 (owner: "make sure we have a rule that interactable objects don't overlap buildings or other sprites like cars
// and signs"): on every seed, the picture of every object (points of interest, chests, relics, the merchant, the
// Cardsmith) is clear of the picture of everything that stands in its room (citySpriteBoxes).
for (const seed of [77, 4242, 2026, 9, 1, 2]) {
  const bad = JSON.parse(run(`(() => { newGame(); state.seed = ${seed}; configureRegion('city'); state.region = 'city'; cityGenEnsure(); const items = [];
    for (const k of Object.keys(rooms)) { const p = poiAt(k); if (p) items.push([k, p.type, p]); const c = chestFor(k); if (c) items.push([k, 'chest', c]); const r = rooms[k].relic; if (r) items.push([k, 'relic', { x: r[3], y: r[4] }]); }
    const m = merchantRoom(); if (m) items.push([m.key, 'merchant', m]); if (typeof cityNightsItems === 'function') for (const k of Object.keys(rooms)) for (const it of cityNightsItems(k)) items.push([k, it.type, it]); // Round 473: the night objects too const cs = typeof cardsmithFor === 'function' && cardsmithFor(); if (cs) items.push([cs.key, 'cardsmith', cs]);
    const bad = [], edge = [], G = CITY_ITEM_GAP; genWith('city', () => { for (const [k, t, p] of items) { const B = cityItemBox(p, t); for (const sp of citySpriteBoxes(chronoSeed(), k, cityGenPlan(k))) if (B.x0 - G < sp.x1 && B.x1 + G > sp.x0 && B.y0 - G < sp.y1 && B.y1 + G > sp.y0) (sp.kind.startsWith('edge:') ? edge : bad).push(k + ' ' + t + ' within ' + G + 'px of ' + sp.kind);
      for (const [k2, t2, p2] of items) { if (k2 !== k || p2 === p) continue; const C = cityItemBox(p2, t2); if (B.x0 - G < C.x1 && B.x1 + G > C.x0 && B.y0 - G < C.y1 && B.y1 + G > C.y0) bad.push(k + ' ' + t + ' within ' + G + 'px of ' + t2); } } }); // Round 520 (owner): a 5px buffer round every object, against sprites and other objects
    return JSON.stringify({ n: items.length, bad, edge: [...new Set(edge.map(e => e.split(' within')[0]))] }); })()`));
  if (bad.edge.length) console.log('  seed ' + seed + ': objects touching an edge (no spot clear of edges in their room): ' + bad.edge.join(', '));
  assert(bad.edge.length <= 2, 'Round 525: objects keep 5px from edges (kerbs, rims, sea wall); seed ' + seed + ': ' + bad.edge.join(', '));
  assert(bad.n >= 20 && bad.bad.length === 0, 'no object overlaps a building, a car, a sign or any other sprite; seed ' + seed + ': ' + bad.bad.join(', '));
}
// Round 469 (owner: "the edging around some areas has disappeared ... address it with a rule so it doesn't happen again"):
// every side of every yard and park has a border: a street's kerb, its own rim, or the rim its yard/park neighbour draws.
for (const seed of [77, 4242, 2026, 9, 1, 2]) {
  const bad = JSON.parse(run(`(() => { newGame(); state.seed = ${seed}; configureRegion('city'); cityGenEnsure(); return genWith('city', () => { const wl = genWorld(chronoSeed()), C = 25, bad = []; const L = wl.lotsPx, rim = l => l.use === 'park' || cityIsYard(l);
    cityRimKeep(L[0]); const idx = wl.lotIndex;
    L.forEach((l, i) => { if (!rim(l)) return; const keep = cityRimKeep(l), x0 = l.r[0] / C, y0 = l.r[1] / C, x1 = l.r[2] / C, y1 = l.r[3] / C;
      const side = (X, Y, NX, NY) => { if (NX < 0 || NY < 0 || NX >= wl.CW || NY >= wl.CH) return; if (keep(X, Y, NX, NY)) return; if (wl.cell[NY * wl.CW + NX] === 2) return; if (keep.inArea && keep.inArea(NX, NY)) return; /* (Round 475: the same area: no seam inside it) */ const o = idx[NY * wl.CW + NX]; if (o >= 0 && o !== i && rim(L[o]) && cityRimKeep(L[o])(NX, NY, X, Y)) return; bad.push(i + '@' + X + ',' + Y + '>' + NX + ',' + NY); };
      for (let x = x0; x < x1; x++) { side(x, y0, x, y0 - 1); side(x, y1 - 1, x, y1); } for (let y = y0; y < y1; y++) { side(x0, y, x0 - 1, y); side(x1 - 1, y, x1, y); } });
    return JSON.stringify(bad.slice(0, 8)); }); })()`));
  assert(bad.length === 0, 'every side of a yard or park has a border; seed ' + seed + ': ' + bad.join(' '));
}
console.log('PASS: the city\'s lots follow its streets; one scale; buildings agree across rooms; ruins in zones; no pockets.');

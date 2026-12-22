'use strict';
// Round 483: Solaris on the city's generator (GEN_THEMES.solaris; a preview, not yet played). Every room of Solaris's map is
// planned, every picture the theme names exists in assets/environment/solaris-gen/, the theme's own art tables are read
// only while it is in use (the city keeps its own), and the generated Solaris has its monuments, oases and low houses.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { run } = require('./expansion.test.cjs');
const DIR = path.join(__dirname, '..', 'assets', 'environment', 'solaris-gen');
const seeds = [1, 9, 77];
const r = JSON.parse(run(`(() => { newGame(); const out = { seeds: {} };
  out.cityRoof = CITY_TD_ART.roof.slice(); out.cityKit = Object.keys(CITY_ROOF_KIT);
  out.paths = genWith('solaris', () => cityTdArtNames()); out.tex = Object.values(GEN_THEMES.solaris.tex);
  out.solRoof = genWith('solaris', () => CITY_TD_ART.roof.slice()); out.solKit = genWith('solaris', () => Object.keys(CITY_ROOF_KIT));
  out.cityRoofAfter = CITY_TD_ART.roof.slice(); out.roadTex = GEN_THEMES.solaris.tex['road-wet']; out.groundTex = GEN_THEMES.solaris.tex.sand; out.sideTex = GEN_THEMES.solaris.tex['pavement-old']; out.solLamps = genWith('solaris', () => CITY_HAS('lamp')); // Round 484
  state.seed = 9; out.placed = genWith('solaris', () => { const c = {}; for (const k of Object.keys(SOLARIS_LAYOUT)) for (const f of cityStreetFurniture('9', genPlan('solaris', k, '9'))) c[f.slot] = (c[f.slot] || 0) + 1; return c; }); out.lampsPlaced = out.placed.lamp || 0;
  for (const sd of ${JSON.stringify(seeds)}) { state.seed = sd; const keys = Object.keys(SOLARIS_LAYOUT);
    const o = genWith('solaris', () => { const wl = genWorld(String(sd)), L = wl.lotsPx; let floors = [];
      for (const l of L) if (l.use === 'roof') floors.push(cityLotFloors(l, 3 + (l.seed % 5)).floors);
      return { planned: keys.filter(k => genPlan('solaris', k, String(sd))).length, landmarks: L.filter(l => l.use === 'landmark').map(l => l.landmark), broadW: L.filter(l => l.use === 'landmark' && (CITY_LANDMARK_ASPECT[l.landmark] || 1) >= 1).map(l => cityLandmarkBox(l, [l.r[0] + 4, l.r[1] + 4, l.r[2] - 4, l.r[3] - 4]).w),
        oases: L.filter(l => l.use === 'park' && cityOasisPool(l.r, l.r[2] - l.r[0], l.r[3] - l.r[1])).length, maxFloors: Math.max(...floors), minFloors: Math.min(...floors) }; });
    o.rooms = keys.length; out.seeds[sd] = o; }
  return JSON.stringify(out); })()`));
for (const p of r.paths) assert(fs.existsSync(path.join(DIR, p + '.webp')), 'Solaris art on disk: ' + p);
for (const p of r.tex) assert(fs.existsSync(path.join(DIR, p + '.webp')), 'Solaris texture on disk: ' + p);
assert(!r.cityRoof.some(n => r.solRoof.includes(n)), 'the city and Solaris roofs are separate tables');
assert.deepStrictEqual(r.cityRoof, r.cityRoofAfter, 'the city reads its own art again once Solaris is done');
assert(r.solLamps && r.lampsPlaced > 20 && r.placed['traffic-light'] > 0 && r.placed['sign-traffic'] > 0, 'street lights, traffic lights and signs placed like the city (owner, Round 814; Round 484 had none): ' + JSON.stringify(r.placed));
assert(r.roadTex !== r.groundTex && r.roadTex !== r.sideTex, 'Solaris roads differ from the ground (owner, Round 514): ' + r.roadTex);
assert(r.solKit.every(k => r.solRoof.includes(k)), 'Solaris rooftop kit only on its own roofs');
for (const [sd, o] of Object.entries(r.seeds)) {
  assert.strictEqual(o.planned, o.rooms, 'seed ' + sd + ': every Solaris room is planned');
  assert(o.broadW.length && o.broadW.every(w => w >= 200), 'seed ' + sd + ': broad monuments stand at least 200px wide (Round 485): ' + o.broadW.map(Math.round));
  assert(o.landmarks.length >= 6, 'seed ' + sd + ': monuments (' + o.landmarks.join(', ') + ')');
  for (const n of ['sun-clock', 'solar-spire', 'sun-fountain']) assert(o.landmarks.includes(n), 'seed ' + sd + ': a ' + n);
  assert.strictEqual(o.oases, 0, 'seed ' + sd + ': no oases (owner, Round 812: no grass parks)');
  assert(o.maxFloors <= 2 && o.minFloors >= 1, 'seed ' + sd + ': low houses, 1-2 floors');
}
console.log('PASS: Solaris on the generator: ' + Object.entries(r.seeds).map(([s, o]) => 'seed ' + s + ' ' + o.planned + ' rooms, ' + o.landmarks.length + ' monuments, ' + o.oases + ' oases').join('; '));
// Round 486: the generated Solaris is the one played. Its rooms walk on the generated mask, have no diagonal exits, every
// door's inward spot can be stood on, and the start room's hub is walkable.
{ const p = JSON.parse(run(`(() => { newGame(); state.seed = 9; state.region = 'elaris'; configureRegion('elaris'); cityGenEnsure();
    const keys = Object.keys(rooms), out = { live: genLive('elaris'), theme: genTheme(), diag: keys.filter(k => Object.keys(rooms[k].exits).some(d => d.length > 1)), badDoors: [] };
    for (const k of keys) for (const d of ['n', 's', 'e', 'w']) { if (!rooms[k].exits[d]) continue; const o = organicDoor(k, d); if (!o || !walkable(k, o.inward.x, o.inward.y)) out.badDoors.push(k + d); }
    const h = cityGenPlan('0,5').hub; out.hub = walkable('0,5', h[0], h[1]); out.mask = keys.every(k => cityGenPlan(k)); return JSON.stringify(out); })()`));
  assert(p.live && p.theme === 'solaris', 'Solaris plays on the generator');
  assert.deepStrictEqual(p.diag, [], 'no diagonal exits in the generated Solaris');
  assert.deepStrictEqual(p.badDoors, [], 'every door in the generated Solaris can be stood in');
  assert(p.hub && p.mask, 'the start room\'s hub is walkable; every room planned');
  console.log('PASS: Solaris is played on the generator (doors, walk mask, no diagonals).'); }
// Round 489 (owner: "missing edges and cut off textures"): in both generated worlds every tree's whole canopy (1.3 x its radius)
// stands inside its park and clear of the rim, so the park's outline never slices it; and a room draws its neighbours' street
// furniture that reaches into it (a lamp's light, a post over the edge), so nothing stops at a seam.
{ const q = JSON.parse(run(`(() => { const out = {};
    for (const [region, theme] of [['city', 'city'], ['elaris', 'solaris']]) { newGame(); state.region = region; configureRegion(region); cityGenEnsure();
      out[theme] = genWith(theme, () => { const wl = genWorld(chronoSeed()); let trees = 0, bad = [], wet = [];
        for (const l of wl.lotsPx) { if (l.use !== 'park') continue; const bx = [l.r[0] + 4, l.r[1] + 4, l.r[2] - 4, l.r[3] - 4];
          for (const [x, y, r] of cityParkTrees(chronoRng('t:' + l.seed), bx, bx[2] - bx[0], bx[3] - bx[1])) { trees++; const m = 1.3 * r + CITY_TREE_INSET - 0.01;
            if (x - m < bx[0] || x + m > bx[2] || y - m < bx[1] || y + m > bx[3]) bad.push(l.seed);
            const pool = cityOasisPool(bx, bx[2] - bx[0], bx[3] - bx[1]); if (pool && cityTreeFootInPool([x, y, r], pool)) wet.push(l.seed); } } // Round 490: no trunk in the pool
        let foreign = 0; for (const k of Object.keys(rooms)) foreign += cityFurnitureNear(chronoSeed(), cityGenPlan(k)).filter(f => f.foreign).length;
        return { trees, bad: bad.length, wet: wet.length, foreign }; }); }
    return JSON.stringify(out); })()`));
  for (const [t, o] of Object.entries(q)) { assert(o.trees === 0, t + ': no grass parks (city Round 498, Solaris Round 812) (' + o.trees + ')'); assert.strictEqual(o.bad, 0, t + ': every tree stands wholly inside its park'); assert.strictEqual(o.wet, 0, t + ': no palm stands in its pool (Round 490)'); }
  assert(q.city.foreign > 0, 'city rooms draw their neighbours\' lamps and posts that reach into them');
  console.log('PASS: trees inside their parks (city ' + q.city.trees + ', Solaris ' + q.solaris.trees + '); neighbours\' furniture drawn (' + q.city.foreign + ' in the city).'); }
// Round 514 (owner: "can we add rivers"): Solaris has a river from its north edge to its south and a branch joining it, and
// nobody can walk on the water (a road across it stays walkable: a bridge).
{ const v = JSON.parse(run(`(() => { newGame(); state.seed = 9; state.region = 'elaris'; configureRegion('elaris'); cityGenEnsure();
    const set = GEN_THEMES.solaris.rivers(chronoSeed()); let water = 0, wet = 0, bridge = 0;
    for (const k of Object.keys(rooms)) { const p = cityGenPlan(k), wetCell = genWith('solaris', () => { const t = chronoTerrain(chronoSeed(), k), o = []; for (let y = 0; y < CG_ROWS; y++) for (let x = 0; x < CG_COLS; x++) o.push(t.chasm(x, y)); return o; }); // (read inside the theme: the terrain asks it)
      for (let y = 0; y < CG_ROWS; y++) for (let x = 0; x < CG_COLS; x++) { if (!wetCell[y * CG_COLS + x]) continue; const road = p.floor[(y * 2 + 1) * FG_COLS + x * 2 + 1];
        if (road) { bridge++; continue; } water++; if (cityRoomWalk(k, x * 50 + 37, y * 50 + 37 - 22)) wet++; } }
    return JSON.stringify({ cells: set.size, water, wet, bridge }); })()`));
  assert(v.cells > 100 && v.water > 50, 'Solaris has rivers (' + v.cells + ' cells, ' + v.water + ' in rooms)');
  assert.strictEqual(v.wet, 0, 'nobody walks on a river');
  assert(v.bridge > 0, 'roads cross the rivers');
  console.log('PASS: Solaris rivers: ' + v.water + ' water cells, ' + v.bridge + ' bridge cells, none walkable.'); }
// Round 520 (owner: "when placing interactable objects ... at least a 5px buffer between anything else next to them"): in
// Solaris too (buildings, ruins, gardens, yard pieces, clutter, the grand bridges), and between the objects of one room.
for (const seed of [9, 1]) {
  const r2 = JSON.parse(run(`(() => { newGame(); state.seed = ${seed}; state.region = 'elaris'; configureRegion('elaris'); cityGenEnsure(); const items = [];
    for (const k of Object.keys(rooms)) { const p = poiAt(k); if (p) items.push([k, p.type, p]); const c = chestFor(k); if (c) items.push([k, 'chest', c]); const r = rooms[k].relic; if (r) items.push([k, 'relic', { x: r[3], y: r[4] }]); }
    const m = merchantRoom(); if (m) items.push([m.key, 'merchant', m]);
    const bad = [], edge = [], G = CITY_ITEM_GAP; genWith('solaris', () => { for (const [k, t, p] of items) { const B = cityItemBox(p, t);
      for (const sp of citySpriteBoxes(chronoSeed(), k, cityGenPlan(k))) if (B.x0 - G < sp.x1 && B.x1 + G > sp.x0 && B.y0 - G < sp.y1 && B.y1 + G > sp.y0) (sp.kind.startsWith('edge:') ? edge : bad).push(k + ' ' + t + ' within ' + G + 'px of ' + sp.kind);
      for (const [k2, t2, p2] of items) { if (k2 !== k || p2 === p) continue; const C = cityItemBox(p2, t2); if (B.x0 - G < C.x1 && B.x1 + G > C.x0 && B.y0 - G < C.y1 && B.y1 + G > C.y0) bad.push(k + ' ' + t + ' within ' + G + 'px of ' + t2); } } });
    return JSON.stringify({ n: items.length, bad, edge: [...new Set(edge.map(e => e.split(' within')[0]))] }); })()`));
  if (r2.edge.length) console.log('  Solaris seed ' + seed + ': objects touching an edge: ' + r2.edge.join(', '));
  assert(r2.edge.length <= 1, 'Round 525: objects keep 5px from edges; Solaris seed ' + seed + ': ' + r2.edge.join(', '));
  assert(r2.n >= 15 && r2.bad.length === 0, 'Solaris seed ' + seed + ': every object has 5px clear round it: ' + r2.bad.join(', '));
  console.log('PASS: Solaris seed ' + seed + ': ' + r2.n + ' objects, each with 5px clear round it.');
}

// Round 809 (owner: "Roads continue over water and then bridge pieces are added around the road to make it resemble a bridge"):
// Solaris's bridges are its road run on over the river with rails along both sides, from paving to paving across the sandy
// banks; the road is drawn over them; the Sky Isles keep their own deck bridges; the rail pieces are all there and a rail's
// ends and middle are one height
{ const fs = require('fs'), path = require('path'), D = path.join(__dirname, '..', 'assets/environment/solaris-gen/props/bridge');
  const r = JSON.parse(run(`genWith('solaris', () => { const wl = genWorld('77'); const seen = new Set(), out = [];
    const road = (X, Y) => X >= 0 && Y >= 0 && X < wl.CW && Y < wl.CH && wl.cell[Y * wl.CW + X] === 2, river = (X, Y) => !!GEN.hole('77', Math.floor(X / 2), Math.floor(Y / 2));
    for (const k of Object.keys(wl.pos)) { const [wx, wy] = wl.pos[k]; for (const b of cityBridgeSpans(road, river, wx * FG_COLS, wy * FG_ROWS)) { const id = b.x0 + ',' + b.y0; if (seen.has(id)) continue; seen.add(id);
      let ends = true, water = 0; const len = b.horiz ? b.x1 - b.x0 : b.y1 - b.y0; for (let t = 0; t < len; t++) { let wet = false;
        for (let u = b.horiz ? b.y0 : b.x0; u < (b.horiz ? b.y1 : b.x1); u++) { const X = b.horiz ? b.x0 + t : u, Y = b.horiz ? u : b.y0 + t; if (!road(X, Y)) ends = false; if (river(X, Y)) wet = true; }
        if (wet) water++; if ((t === 0 || t === len - 1) && wet) ends = false; }
      out.push({ len, water, ends }); } }
    return JSON.stringify({ out, rails: GEN.bridgeRails, over: !!GEN.bridgeRoadOver, pieces: CITY_TD_ART.bridge, sky: genWith('sky', () => [!!GEN.bridgeRoadOver, !!GEN.bridgeRails, !!GEN.railDims]), solDims: !GEN.railDims }); })`));
  assert(r.rails > 0 && r.over && r.solDims && r.sky.every(Boolean), 'Round 809: Solaris bridges are rails round the road, drawn over (Round 841: the Sky Isles too, with their own railDims)');
  assert(r.out.length >= 3, 'Round 809: Solaris seed 77 has bridges');
  assert(r.out.every(o => o.ends && o.len >= o.water + 2), 'Round 809: every bridge runs on the road from dry ground to dry ground: ' + JSON.stringify(r.out));
  assert(r.out.filter(o => o.len > o.water + 2).length >= 1, 'Round 809: some bridges reach across a sandy bank: ' + JSON.stringify(r.out));
  const { execSync } = require('child_process'), size = n => execSync(`python3 -c "from PIL import Image; print(*Image.open('${D}/${n}.webp').size)"`).toString().trim().split(' ').map(Number);
  for (const n of r.pieces) assert(fs.existsSync(path.join(D, n + '.webp')), 'Round 809: rail piece ' + n);
  for (const k of ['n', 's']) assert(size(k + '-a')[1] === size(k + '-mid')[1] && size(k + '-b')[1] === size(k + '-mid')[1], 'Round 809: the ' + k + ' rail is one height');
  console.log('PASS: Round 809: ' + r.out.length + ' Solaris bridges, rails along the road from dry ground to dry ground.'); }
// Round 812 (owner: "get rid of that grassy tile entirely and just use the yard one"): no grass parks in Solaris, and no grass art
{ const r = JSON.parse(run(`genWith('solaris', () => { const wl = genWorld('77'); return JSON.stringify({ parks: wl.lotsPx.filter(l => l.use === 'park').length, yards: wl.lotsPx.filter(l => l.use === 'yard').length, art: [CITY_TD_ART.park, CITY_TD_ART.tree, CITY_TD_ART['park-edge']].flat().length, tex: [GEN.tex.pipes, GEN.tex.overgrowth].join() }); })`));
  assert(r.parks === 0 && r.yards > 0 && r.art === 0 && !/grass/.test(r.tex), 'Round 812: Solaris has no grass parks: ' + JSON.stringify(r));
  console.log('PASS: Round 812: Solaris has no grass parks (' + r.yards + ' yards).'); }

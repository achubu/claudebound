// Round 858: touching things is one rule. A fight starts when the hero's body touches the creature as drawn (ENEMY_BOX), the same
// from every side; a tap on an object's picture is aimed at it, so reaching it opens it wherever the path ends; a tap on an enemy
// follows it while it walks.
process.env.HARNESS_ONLY = '1';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { run } = require('./expansion.test.cjs');
run(fs.readFileSync(path.join(__dirname, '../assets/touch-controls.js'), 'utf8'));
run(fs.readFileSync(path.join(__dirname, '../assets/hit-boxes.js'), 'utf8')); // after the touch rules it replaces, as in the page
const r = JSON.parse(run(`(() => { const o = {};
  // every creature on any world's map has a measured box, for both facings and as a pair's partner
  newGame(); o.missing = []; o.bad = [];
  for (const w of WORLD_ORDER) { configureRegion(w); const types = new Set(); for (const k of Object.keys(rooms)) for (const s of roomSpawns(k)) types.add(s.type);
    if (typeof PAIR_ZONES === 'function' && PAIR_ZONES()[w]) for (const t of PAIR_ZONES()[w]) types.add(t);
    for (const t of types) { const e = ENEMY_BOX[t]; if (!e) { o.missing.push(w + ':' + t); continue; }
      for (const f of ['r', 'l', 'g']) { const b = e[f]; if (!b || b.length !== 4 || !(b[0] < b[2] && b[1] < b[3]) || b[2] - b[0] < 20 || b[3] - b[1] < 20) o.bad.push(t + '.' + f); } } }
  // contact: the same rule from every side, at the creature's drawn edge
  newGame(); configureRegion('city'); globalThis.NO_PAIRS = true;
  const key = Object.keys(rooms).find(k => roomSpawns(k).some(s => !s.boss)), s = roomSpawns(key).find(s => !s.boss), p = { x: 400, y: 250, angle: 0 };
  state.room = key; const b = enemyDrawnBox(key, s, p), at = pos => enemyTouches(key, s, p, pos);
  o.sides = { left: [at({ x: b.x0 - 12, y: 250 }), at({ x: b.x0 - 13, y: 250 })], right: [at({ x: b.x1 + 12, y: 250 }), at({ x: b.x1 + 13, y: 250 })],
    top: [at({ x: 400, y: b.y0 - 26 }), at({ x: 400, y: b.y0 - 27 })], bottom: [at({ x: 400, y: b.y1 + 28 }), at({ x: 400, y: b.y1 + 29 })] };
  // the old circle let the hero walk into the picture from below without a fight (creatures are drawn below their point)
  o.oldMissed = Math.hypot(0, (b.y1 + 28 - 6) - 250) >= 43 && at({ x: 400, y: b.y1 + 28 - 6 });
  // facing left mirrors the box about the sprite; a pair covers its partner too
  const bl = enemyDrawnBox(key, s, { x: 400, y: 250, angle: Math.PI }); o.mirror = Math.abs((b.x1 - 400) - (400 - bl.x0)) <= 2;
  globalThis.NO_PAIRS = false; let pairWide = null;
  for (const w of PAIR_WORLDS) { configureRegion(w); state.region = w; for (const k of Object.keys(rooms)) { state.room = k; const sp = roomSpawns(k).find(x => pairMateFor(k, x)); if (sp) { const q = patrolFor(sp), one = enemyBoxOf(sp.type).r, both = enemyDrawnBox(k, sp, { ...q, angle: 0 }); pairWide = both.x0 < q.x + one[0] - 40; break; } } if (pairWide !== null) break; }
  o.pairWide = pairWide;
  // a tap on the top corner of a big picture is aimed at it; reaching it opens it, others stay shut
  configureRegion('city'); state.region = 'city'; ensureExplore(); const m = merchantRoom(); state.room = m.key; state.pos = { x: 400, y: 250 };
  const area = joinedArea(), off = cellOffset(m.key, area), mb = interactBox(m, 'merchant');
  const aim = tapAimAt(area, { x: off.x + mb.x0 + 3, y: off.y + mb.y0 + 3 }); o.aim = !!aim && aim.type === 'merchant';
  setTouchDestination(aim.at); tapAimRoute(aim);
  o.aimedOpens = !touchPassingBy(m); o.tapped = touchTapped(m); o.otherShut = touchPassingBy({ x: m.x + 200, y: m.y, type: 'chest' });
  o.offPicture = !tapAimAt(area, { x: off.x + mb.x0 - 40, y: off.y + mb.y0 - 40 });
  cancelTouchRoute();
  // a tap on an enemy follows it: the route is re-planned once it has moved
  const ek = Object.keys(rooms).find(k => roomSpawns(k).some(x => !x.boss)), es = roomSpawns(ek).find(x => !x.boss), ep = patrolFor(es);
  state.room = ek; state.pos = { x: 60, y: 60 }; if (!walkable(ek, 60, 60)) state.pos = organicSpot(ek, 60, 60);
  setTouchDestination({ x: ep.x, y: ep.y }); tapChaseRoute(ek, es); const t0 = { ...touchRoute.target };
  const moved = [[40, 0], [-40, 0], [0, 40], [0, -40]].map(([dx, dy]) => ({ x: ep.x + dx, y: ep.y + dy })).find(q => walkable(ek, q.x, q.y)); ep.x = moved.x; ep.y = moved.y;
  chaseUpdate(1); o.chased = Math.hypot(touchRoute.target.x - t0.x, touchRoute.target.y - t0.y) > 10;
  cancelTouchRoute();
  return JSON.stringify(o); })()`));
assert.deepStrictEqual(r.missing, [], 'every map creature has a measured box (run node tools/enemy-boxes.cjs)');
assert.deepStrictEqual(r.bad, [], 'boxes are sensible');
for (const [side, [touch, clear]] of Object.entries(r.sides)) assert(touch && !clear, 'a fight starts exactly when the hero touches the creature from the ' + side + ': ' + JSON.stringify(r.sides));
assert(r.oldMissed, 'walking into the bottom of its picture starts the fight (the old 43px circle did not)');
assert(r.mirror, 'facing left mirrors the box');
assert.strictEqual(r.pairWide, true, 'a pair is touched on its partner too');
assert(r.aim && r.offPicture, 'a tap on the corner of the merchant is aimed at the merchant; a tap well off it is not: ' + JSON.stringify(r));
assert(r.aimedOpens && r.tapped && r.otherShut, 'reaching an aimed object opens it, and only it: ' + JSON.stringify(r));
assert(r.chased, 'a tapped enemy is followed as it walks');
console.log('PASS: touching a creature as drawn starts the fight from every side; taps on pictures are aimed; tapped enemies are followed.');

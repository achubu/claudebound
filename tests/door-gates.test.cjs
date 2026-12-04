'use strict';
// Round 647 (owner's gate sheet: "just use the 3rd row for doors on the sides for now, that's the look im going for"): every
// world's locked boss doors (and the Chronospire's wing doors) draw a gate from tools/cut_gate_sheet.py's pieces. A front gate
// (north or south door) is scaled by one factor so the gap between its pillars is the road at the doorway, kerbs included, and
// centred on it; a side gate (east or west) is the narrow side-on piece, as long as the road is wide. Round 651 (the owner's second sheet): a side gate is a pillar on each kerb with the doors between,
// and its open picture is the pillars alone.
const assert = require('assert'), fs = require('fs'), path = require('path');
process.env.HARNESS_ONLY = '1';
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const out = [];
  for (const w of WORLD_ORDER) { newGame(); state.region = w; configureRegion(w); state.room = regionStartRoom(w);
    for (const k of Object.keys(rooms)) for (const [d, v] of Object.entries(rooms[k].exits || {})) {
      if (!doorGateToken(v)) continue;
      const road = doorRoadAt(k, d), s = doorGateBox(k, d, true), o = doorGateBox(k, d, false);
      out.push({ w, k, d, road, s, o, open: GATE_OPEN[w], pics: GATE_PICS[w], side: GATE_SIDE[w], src: s && doorGateSrc(s.pic), sprites: doorGateSprites(k, w), top: GATE_TOP[w], gap: GATE_GAP, min: GATE_MIN_SCALE });
    } }
  return JSON.stringify(out); })()`));
const worlds = new Set(r.map(x => x.w));
assert.equal(worlds.size, 6, 'gated doors in all six worlds: ' + [...worlds]);
for (const x of r) {
  const tag = x.w + ' ' + x.k + ' ' + x.d;
  assert(x.road && x.road.width >= 40 && x.road.width <= 260, 'the doorway has a road: ' + tag + ' ' + JSON.stringify(x.road));
  assert(x.s, 'a sealed gate is drawn: ' + tag);
  assert(fs.existsSync(path.join(__dirname, '..', x.src.split('?')[0])), 'its picture exists: ' + x.src);
  const [pw, ph] = x.pics[x.s.pic];
  assert(Math.abs(x.s.w - x.s.h * pw / ph) <= 0.6 + 0.5 * pw / ph, 'never stretched (one scale for both sides): ' + tag);
  if (x.d === 'e' || x.d === 'w') {
    assert.equal(x.s.pic, 'side-sealed', 'the side piece on a side door: ' + tag);
    assert(Math.abs(x.s.y + x.s.h - (x.road.mid + x.road.width / 2)) <= 1, 'the lower pillar stands on the lower kerb: ' + tag);
    assert(Math.abs(x.s.y + x.s.h - x.side[1] * x.s.h / x.pics['side-sealed'][1] - (x.road.mid - x.road.width / 2)) <= 1.5, 'the upper pillar stands on the upper kerb: ' + tag);
    assert(x.s.x >= 0 && x.s.x + x.s.w <= 800 && (x.d === 'w' ? x.s.x < 10 : x.s.x + x.s.w > 790), 'on the room edge: ' + tag);
    assert(x.o && x.o.pic === 'side-open' && x.o.h === x.s.h && x.o.y === x.s.y, 'an open side door keeps its two pillars where they stood: ' + tag);
  } else {
    assert(Math.abs(x.s.x + x.s.w / 2 - x.road.mid) <= 1, 'centred on the road: ' + tag);
    // the gap between the pillars is the road, or (Round 662) the gate shrinks by one factor, never below GATE_MIN_SCALE, to keep its gap
    const f = x.s.w * x.open / x.road.width;
    assert(f < 1 + 3 / x.road.width && f > x.min - 0.02, 'the gap between the pillars is the road, or a smaller gate: ' + tag + ' ' + f);
    assert(x.o && x.o.pic === 'front-open' && Math.abs(x.o.h - x.s.h) <= 1, 'the open gate keeps the same pillars: ' + tag);
    // Round 662 (owner): a north gate's top is the room's edge, a south gate's foot; either moves out past it (cut off) until its
    // picture is clear of every sprite of the room
    const G = x.gap, hit = g => x.sprites.filter(b => g.x - G < b.x1 && g.x + g.w + G > b.x0 && g.y - G < b.y1 && g.y + g.h + G > b.y0);
    if (x.d === 's') assert(x.s.y + x.s.h >= 500, 'a south gate stands on the room edge or past it: ' + tag);
    else assert(x.s.y <= -Math.ceil(x.top * x.s.h), 'a north gate is raised past the edge so no road shows above it: ' + tag);
    if (!x.road.stub) assert(!hit(x.s).length || Math.abs(x.d === 's' ? x.s.y + x.s.h - 500 : x.s.y) >= x.s.h * 0.74, 'clear of every sprite: ' + tag + ' ' + JSON.stringify(hit(x.s)));
    if (f < 1 - 3 / x.road.width) assert(!hit(x.s).length, 'a smaller gate is clear: ' + tag);
    if (!x.road.stub && x.d === 'n' && x.s.y < -Math.ceil(x.top * x.s.h)) assert(hit({ ...x.s, y: x.s.y + 1 }).length, 'moved out no further than it must: ' + tag);
  }
}
console.log('door-gates ok (' + r.length + ' gates in ' + worlds.size + ' worlds; ' + r.filter(x => x.d !== 'e' && x.d !== 'w' && (x.d === 's' ? x.s.y + x.s.h > 500 : x.s.y < -Math.ceil(x.top * x.s.h))).length + ' moved past the edge to clear a sprite, ' + r.filter(x => x.d !== 'e' && x.d !== 'w' && x.s.w * x.open < x.road.width - 3).length + ' made smaller)');

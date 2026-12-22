'use strict';
// Round 844 (owner: "the overgrowth needs to be more random and not just rectangular areas"; "more variety in the overgrowth and
// Round 847: the moss trails (16 edge tiles, off water and roads, the same answer from a fresh start).
// Round 846: the 30 pieces in the growth are listed, on disk and sized under the hero.
// open spaces with object in the growth"): GEN.overgrowth (assets/chrono-gen.js, genGrowthCorner / genPaintGrowth), Elaris first.
// On a few seeds:
//  1. every one of the 15 corner layouts has a drawn tile (a tile, or one of its group a quarter-turn round), and the 16 tiles are on disk;
//  2. no overgrown point touches the water (a lake cell no road crosses);
//  3. between a third and three fifths of the points are overgrown (patches with clearings, not a carpet), and main roads stay
//     mostly clear (under a quarter of their points);
//  4. a point's answer is the world's, not the room's: the same from any room (so patches run on across seams).
process.env.HARNESS_ONLY = '1';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const out = { seeds: [] };
  const rot = c => ((c << 1) | (c >> 3)) & 15, have = new Set(); GEN_GROWTH_TILE.forEach(c0 => { let c = c0; for (let k = 0; k < 4; k++) { have.add(c); c = rot(c); } });
  out.missing = []; for (let c = 1; c < 16; c++) if (!have.has(c)) out.missing.push(c);
  out.tiles = GEN_THEMES.wilds.tdArt[GEN_THEMES.wilds.overgrowth.tiles].map(n => genWith('wilds', () => cityArtPath(GEN_THEMES.wilds.overgrowth.tiles, n)));
  for (const sd of [77, 1, 9]) { newGame(); state.seed = sd; state.region = 'wilds'; configureRegion('wilds'); cityGenEnsure();
    out.seeds.push(genWith('wilds', () => { const seed = chronoSeed(), wl = genWorld(seed), P = GEN.overgrowth.step, C = FG_CELL; let on = 0, n = 0, road = 0, roadOn = 0, wet = 0;
      const isWet = (x, y) => GEN.hole(seed, Math.floor(x / 2), Math.floor(y / 2)) && !(x >= 0 && y >= 0 && x < wl.CW && y < wl.CH && wl.cell[y * wl.CW + x] === 2);
      for (let j = 0; j * P <= wl.CH * C; j++) for (let i = 0; i * P <= wl.CW * C; i++) { n++; const g = genGrowthCorner(seed, i, j), X = Math.round(i * P / C), Y = Math.round(j * P / C);
        if (g) { on++; if ([[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([a, b]) => isWet(X + a, Y + b))) wet++; }
        if (X < wl.CW && Y < wl.CH && wl.cell[Y * wl.CW + X] === 2) { road++; if (g) roadOn++; } }
      genGrowthMemo.clear(); let same = 0; for (let t = 0; t < 200; t++) { const i = t * 7 % 60, j = t * 3 % 40, a = genGrowthCorner(seed, i, j); genGrowthMemo.clear(); if (genGrowthCorner(seed, i, j) === a) same++; }
      return { sd, share: on / n, roads: roadOn / road, wet, same }; })); }
  return JSON.stringify(out); })()`));
assert.deepStrictEqual(r.missing, [], 'every corner layout has a tile');
assert.strictEqual(r.tiles.length, 16, '16 overgrowth tiles');
for (const t of r.tiles) assert(fs.existsSync(path.join(__dirname, '..', 'assets/environment/wilds-gen', t + '.webp')), t + ' is on disk');
for (const s of r.seeds) {
  assert.strictEqual(s.wet, 0, s.sd + ': no overgrowth on the water');
  assert(s.share > 0.25 && s.share < 0.5, s.sd + ': patches, not a carpet or nothing (' + Math.round(s.share * 100) + '%)');
  assert(s.roads < 0.25, s.sd + ': main roads stay mostly clear (' + Math.round(s.roads * 100) + '%)');
  assert.strictEqual(s.same, 200, s.sd + ': the same answer from every room');
  console.log('seed ' + s.sd + ': ' + Math.round(s.share * 100) + '% overgrown, main roads ' + Math.round(s.roads * 100) + '%');
}
// Round 846: the pieces in the growth are the owner's sheet, every one listed and on disk, sized for the hero (~60px)
const pc = run(`genWith('wilds', () => GEN.overgrowth.pieces.map(([sl, n, w]) => [cityArtPath(sl, n), w, (GEN.tdArt[sl] || []).includes(n)]))`);
assert.strictEqual(pc.length, 30, '30 pieces in the growth');
for (const [path, w, listed] of pc) { assert(listed, path + ' listed in its slot'); assert(fs.existsSync(require('path').join(__dirname, '..', 'assets/environment/wilds-gen', path + '.webp')), path + ' on disk'); assert(w >= 30 && w <= 72, path + ' sized under the hero'); }
// Round 847: the moss trails: 16 edge tiles on disk (t<mask>, N 1 E 2 S 4 W 8), strands never on water or a road, some in the
// world, and the same answer from a fresh start (the lot map is built by the trail itself, not left to whoever asked first)
const tr = run(`genWith('wilds', () => { const seed = chronoSeed(), wl = genWorld(seed), T = GEN.overgrowth.trails, S = T.step, C = FG_CELL, out = { tiles: GEN.tdArt[T.tiles].map(n => cityArtPath(T.tiles, n)), on: 0, bad: 0, cells: 0, first: [] };
  for (let b = 0; b < Math.floor(wl.CH * C / S); b++) for (let a = 0; a < Math.floor(wl.CW * C / S); a++) { out.cells++; if (!genTrailOn(seed, a, b)) continue; out.on++; if (out.first.length < 50) out.first.push([a, b]);
    for (let y = Math.floor(a * 0 + b * S / C); y < Math.floor((b + 1) * S / C); y++) for (let x = Math.floor(a * S / C); x < Math.floor((a + 1) * S / C); x++) if (wl.cell[y * wl.CW + x] === 2 || (GEN.hole && GEN.hole(seed, Math.floor(x / 2), Math.floor(y / 2)))) out.bad++; }
  genTrailMemo.clear(); delete wl.lotIndex; out.again = out.first.every(([a, b]) => genTrailOn(seed, a, b)); return out; })`);
assert.strictEqual(new Set(tr.tiles).size, 16, '16 trail tiles');
for (const t of tr.tiles) assert(fs.existsSync(path.join(__dirname, '..', 'assets/environment/wilds-gen', t + '.webp')), t + ' on disk');
assert.strictEqual(tr.bad, 0, 'no trail on water or a road');
assert(tr.on > tr.cells * 0.05 && tr.on < tr.cells * 0.3, 'trails in 5-30% of their cells (' + tr.on + ' of ' + tr.cells + ')');
assert(tr.again, 'a trail cell is trail again from a fresh start');
console.log('trails: ' + tr.on + ' of ' + tr.cells + ' cells');
console.log('overgrowth ok');

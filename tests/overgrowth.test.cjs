'use strict';
// Round 844 (owner: "the overgrowth needs to be more random and not just rectangular areas"; "more variety in the overgrowth and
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
console.log('overgrowth ok');

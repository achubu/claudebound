// Round 824 (owner: "don't have objects such as cars repeat in rooms"; "there are other objects in yards that shouldn't repeat
// either in a single room"; building-sized yards holding one object): in every generated world no room shows the same yard piece,
// car picture or clutter picture twice; yards stand their pieces on a grid, so a big yard is never left with one; a yard with no
// fresh piece left is plain paving (l.bare).
process.env.HARNESS_ONLY = '1'; const { run } = require('./expansion.test.cjs'); const assert = require('assert');
for (const w of ['city', 'elaris', 'sky', 'wilds', 'vespera', 'chronospire']) {
  const r = run(`configureRegion('${w}'); var thR = GEN_REGIONS['${w}'].theme; genWith(thR, () => { const seed = chronoSeed(), wl = genWorld(seed), bad = [], thin = [];
    for (const key of Object.keys(rooms)) { const plan = genPlan(thR, key, seed); if (!plan) continue; const [wx, wy] = GEN.world(key), ox = wx * 800, oy = wy * 500, names = [];
      for (const l of wl.lotsPx) { const q = [l.r[0] - ox + 4, l.r[1] - oy + 4, l.r[2] - ox - 4, l.r[3] - oy - 4]; if (q[2] < 0 || q[0] > 800 || q[3] < 0 || q[1] > 500 || !cityIsYard(l)) continue;
        for (const c of cityYardPieces(seed, l, q)) if (c.n && c.x + c.w > 0 && c.x < 800 && c.y + c.h > 0 && c.y < 500) names.push('yard ' + c.n); }
      const nc = (CITY_TD_ART.car || []).length; for (const c of cityParkedCars(seed, plan)) names.push('car ' + Math.floor(c.artR * nc));
      for (const f of cityStreetFurniture(seed, plan)) if (f.slot === 'clutter') names.push('clutter ' + f.n);
      const dup = names.filter((n, i) => names.indexOf(n) !== i); if (dup.length) bad.push(key + ': ' + dup.join(', ')); }
    for (const l of wl.lotsPx) { if (!cityIsYard(l)) continue; const k = cityYardKind(l); if (k !== 'cargo' && k !== 'market') continue; const bw = l.r[2] - l.r[0] - 8, bh = l.r[3] - l.r[1] - 8, p = cityYardPieces(seed, l, [4, 4, 4 + bw, 4 + bh]);
      if (!p.length || (bw * bh > 30000 && p.length < 2 && (l.yardNames || []).length >= 2)) thin.push(bw + 'x' + bh + ':' + p.length); }
    return { bad, thin, bare: wl.lotsPx.filter(l => l.bare).length }; })`);
  assert.strictEqual(JSON.stringify(r.bad), '[]', w + ': pictures repeated in a room');
  assert.strictEqual(JSON.stringify(r.thin), '[]', w + ': yards left empty or with one piece where more fit');
  console.log('ok ' + w + ': no repeats in any room; ' + r.bare + ' yards with no fresh piece left as paving');
}
console.log('PASS: room-repeats');

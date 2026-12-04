'use strict';
// Round 608 (owner: "bridge in this image is over a tile and that tile is showing"): every street cell over the open sky in the Sky
// Isles must lie under a bridge's deck; one that doesn't shows its floor tiles over the clouds. Paints every room of the world
// for a few seeds (the page served on :8123) and lists the cells where road or kerb shows over the sky (4px or more inside it, so the
// seam under an island's rim doesn't count) outside every bridge's deck.
//   node tests/sky-bridges.cjs [seeds, e.g. 1,2,77]   (WORLD=vespera: Vespera's piers; nothing parked against them)
const { chromium } = require('playwright');
(async () => {
  const seeds = (process.argv[2] || '1,2,9,77').split(',');
  const b = await chromium.launch(), page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://localhost:8123/index.html?x=' + Date.now()); await page.waitForTimeout(1200);
  let bad = 0;
  for (const seed of seeds) {
    const r = await page.evaluate(async ([seed, W]) => {
      newGame(); state.seed = +seed; state.region = W; configureRegion(W);
      const out = [], keys = Object.keys(rooms); /* (Round 664: this world's rooms; it read the Sky Isles' whatever W was) */
      for (const key of keys) { const c = document.createElement('canvas'); if (chronoPainted.clear) chronoPainted.clear(); GEN_BRIDGE_LOG = [];
        for (let t = 0; t < 200; t++) { if (genWith(W, () => paintChronoRoom(c, key))) break; GEN_BRIDGE_LOG = []; await new Promise(r => setTimeout(r, 30)); }
        const boxes = GEN_BRIDGE_LOG; GEN_BRIDGE_LOG = null; out.boxes = (out.boxes || 0) + boxes.length;
        // every painted road or kerb pixel over the painted sky must be under a bridge's deck (checked every 2px)
        const L = boxes, miss = [];
        if (L.road && L.sky) { const W = L.road.width, H = L.road.height, rd = L.road.getContext('2d').getImageData(0, 0, W, H).data, sk = L.sky.getContext('2d').getImageData(0, 0, W, H).data,
            kb = L.kerb ? L.kerb.getContext('2d').getImageData(0, 0, W, H).data : null, cells = new Set();
          for (let y = 0; y < 500; y += 2) for (let x = 0; x < 800; x += 2) { const i = (Math.floor(y * L.K) * W + Math.floor(x * L.K)) * 4 + 3;
            const skyAt = (dx, dy) => { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= 800 || yy >= 500) return true; return sk[(Math.floor(yy * L.K) * W + Math.floor(xx * L.K)) * 4 + 3] >= 128; };
            if (!skyAt(0, 0) || !skyAt(4, 0) || !skyAt(-4, 0) || !skyAt(0, 4) || !skyAt(0, -4)) continue; // (well inside the sky: the seam under an island's rim is the rim's)
            if (rd[i] < 128 && !(kb && kb[i] > 128)) continue;
            const px = x + L.ox, py = y + L.oy; if (L.some(bx => px >= bx.x0 && px <= bx.x1 && py >= bx.y0 && py <= bx.y1)) continue;
            cells.add(Math.floor(x / 25) + ',' + Math.floor(y / 25)); }
          miss.push(...cells); }
        // (and nothing parked or standing under or against a bridge: cars and street furniture keep CITY_BRIDGE_CLEAR from its picture)
        const near = genWith(W, () => { const sd = chronoSeed(), plan = genPlan(W, key, sd), bb = genBridgeBoxes(sd, key), g = CITY_BRIDGE_CLEAR - 1, hit = []; if (!plan) return hit;
          for (const c of cityParkedCars(sd, plan)) if (bb.some(q => c.px + 31 > q[0] - g && c.px - 31 < q[2] + g && c.py + 20 > q[1] - g && c.py - 20 < q[3] + g)) hit.push('car ' + Math.round(c.px) + ',' + Math.round(c.py));
          for (const f of cityStreetFurniture(sd, plan)) if (bb.some(q => f.x > q[0] - g && f.x < q[2] + g && f.y > q[1] - g && f.y < q[3] + g)) hit.push((f.slot || f.kind || 'post') + ' ' + Math.round(f.x) + ',' + Math.round(f.y));
          return hit; });
        if (near.length) out.push(key + ': by a bridge: ' + near.join(', '));
        if (miss && miss.length) out.push(key + ': ' + miss.length + ' cells with road or kerb over sky (' + miss.slice(0, 6).join(' ') + (miss.length > 6 ? ' ...' : '') + ')'); }
      return { list: out, boxes: out.boxes }; }, [seed, process.env.WORLD || 'sky']).then(x => { const l = x.list; l.boxes = x.boxes; return l; });
    console.log('seed ' + seed + ' (' + r.boxes + ' bridges drawn): ' + (r.length ? r.length + ' rooms with street over open sky and no bridge\n  ' + r.join('\n  ') : 'every street over the sky is under a bridge'));
    bad += r.length; }
  if (errs.length) console.log('page errors:', errs.slice(0, 3));
  await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();

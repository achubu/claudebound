// Round 675 (owner: "other worlds show older versions when loading ... you can see it when you teleport"): right after a teleport
// into each generated world, the room's ground canvas shows either the room itself (painted by the generator) or the world's plain
// loading colour, never the old painted world it starts with. Needs the server: python3 -m http.server 8123
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1000, height: 660 } }); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://localhost:8123/index.html?x=' + Date.now()); await page.waitForTimeout(1500);
  const bad = await page.evaluate(() => { newGame(); state.seed = 77; startBattle = function () {}; ensureExplore(); const out = [];
    for (const r of Object.keys(GEN_REGIONS)) { configureRegion(activeRegion); const k = NEXUS_POINTS[r] && (NEXUS_POINTS[r].mid || NEXUS_POINTS[r].start); if (!k) continue;
      state.poi.nexus.push(nexusId(r, k)); /* (asked for just before the trip: the Chronospire's waypoint rooms come from its seed's map) */ const from = activeRegion;
      nexusTravel(r, k); if (activeRegion !== r || state.room !== k) { out.push(r + ': the teleport from ' + from + ' did not arrive'); continue; } const c = document.querySelector('#world canvas.city-ground'); if (!c) { out.push(r + ': no ground canvas'); continue; }
      if (c.chronoShown) continue; // (the room itself)
      const px = c.getContext('2d').getImageData(Math.floor(c.width / 2), Math.floor(c.height / 2), 1, 1).data, hex = '#' + [0, 1, 2].map(i => px[i].toString(16).padStart(2, '0')).join('');
      if (hex !== ROOM_LOADING_COLOR[r]) out.push(r + ': shows ' + hex + ' while loading, not ' + ROOM_LOADING_COLOR[r]); }
    return out; });
  await b.close();
  if (bad.length || errs.length) { console.error('FAIL', bad, errs.slice(0, 3)); process.exit(1); }
  console.log('PASS: a teleport into each generated world shows the room or its loading colour, never the old painted world');
})();

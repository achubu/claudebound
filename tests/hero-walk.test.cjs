'use strict';
// Round 251: the hero walks with the owner's sheets: a standing pose and a walk per direction; keys and tap routes both
// turn him and step through the cycle. Round 603: the original 9-column sheet again (idle and an 8-step walk). Runs in Chromium.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exit(1); } console.log('ok', msg); };
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});
server.listen(0, async () => {
  const url = 'http://localhost:' + server.address().port + '/index.html';
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(url); await page.waitForFunction(() => typeof startBattle === 'function');
    await page.evaluate(() => { newGame(); if (state.tutorialPending && typeof tutorialFinish === 'function') tutorialFinish(state.pool.slice(0, 6)); closeMenu(); startBattle = function () {}; collides = function () { return false; }; NeonCity.blocked = function () { return false; }; /* (the animation is under test, not walls: a random city can stop him against one) */ state.pos = { x: 400, y: 250 }; renderWorld(); });
    const read = () => page.evaluate(() => { if (!window.keepRoute) state.pos = { x: 400, y: 250 }; /* (kept mid-room: a door or the room's edge would stop the walk) */ return document.querySelector('#player .hero-sprite').style.backgroundPosition; });
    const size = await page.evaluate(() => getComputedStyle(document.querySelector('#player .hero-sprite')).backgroundSize);
    const steps = await page.evaluate(() => [HERO_STEP_PX, HERO_STEP_PX_VERTICAL]);
    assert(Math.abs(steps[1] * 1.3 - 17) < 1e-9, 'north and south play 30% faster than Round 633 (a step of 17/1.3 px; Round 789): ' + steps.join(', '));
    assert(size === '756px 336px', 'the sheet has 9 columns and 4 rows (' + size + ')');
    // (Round 602) each direction's poses, driven through animateHero with a fixed step: what plays doesn't depend on the random
    // world (a pop-up or the room's edge could pause the real walk); the real keyboard walk and a tap route are checked below.
    // (Round 632: the steps follow the ground covered, so each call moves him one step's length, HERO_STEP_PX; Round 633: longer
    // steps up and down the screen, HERO_STEP_PX_VERTICAL)
    const cycle = key => page.evaluate(key => { for (const k of Object.keys(keys)) keys[k] = false; keys[key] = true; const seen = [];
      const [sx, sy] = { ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1] }[key]; state.pos = { x: 400, y: 250 }; animateHero(.001, false);
      for (let i = 0; i < 16; i++) { const st = sy ? HERO_STEP_PX_VERTICAL : HERO_STEP_PX; state.pos = { x: state.pos.x + sx * st, y: state.pos.y + sy * st }; animateHero(.05, true); seen.push(document.querySelector('#player .hero-sprite').style.backgroundPosition); }
      keys[key] = false; for (let i = 0; i < 4; i++) animateHero(.1, false); return seen; }, key);
    const eight = [1, 2, 3, 4, 5, 6, 7, 8].map(c => -c * 84 + 'px');
    const want = { ArrowDown: ['0px', eight], ArrowLeft: ['-84px', eight], ArrowRight: ['-168px', eight], ArrowUp: ['-252px', eight] };
    for (const [key, [row, cols]] of Object.entries(want)) { const seen = await cycle(key);
      assert(seen.every(p => p.endsWith(' ' + row)) && JSON.stringify([...new Set(seen.map(p => p.split(' ')[0]))].sort()) === JSON.stringify(cols.slice().sort()), key + ': its own row, poses ' + cols.join(' ') + ' (' + [...new Set(seen)].join(', ') + ')'); }
    { await page.evaluate(() => { state.pos = { x: 400, y: 250 }; renderWorld(); }); await page.keyboard.down('ArrowRight'); const seen = new Set();
      for (let i = 0; i < 12; i++) { await page.waitForTimeout(60); seen.add(await read()); } await page.keyboard.up('ArrowRight'); await page.waitForTimeout(400);
      assert([...seen].some(p => p !== '0px -168px' && p.endsWith(' -168px')), 'the keyboard walks him (' + [...seen].join(', ') + ')'); }
    assert((await read()) .startsWith('0px '), 'standing again when he stops');
    const pb = await page.locator('#player').boundingBox(); await page.evaluate(() => { state.pos = { x: 300, y: 250 }; renderWorld(); });
    await page.evaluate(() => { window.keepRoute = true; }); const p2 = await page.locator('#player').boundingBox(); await page.mouse.click(p2.x + p2.width / 2 + 220, p2.y + p2.height / 2);
    const seen = new Set(); for (let i = 0; i < 14; i++) { await page.waitForTimeout(70); seen.add(await read()); }
    assert([...seen].filter(p => p.endsWith(' -168px') && !p.startsWith('0px ')).length >= 3, 'a tap route turns him and steps through the cycle (' + [...seen].join(', ') + ')');
    await page.close();
  } finally { await browser.close(); server.close(); }
});

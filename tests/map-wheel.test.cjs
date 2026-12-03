'use strict';
// Round 640 (owner: "make it so you can zoom in and out on the map using the scroll wheel"): the wheel zooms the Map screen
// around the cursor (no Ctrl needed), Shift + wheel still scrolls, and dragging with the mouse moves the map without
// clicking what is under it.
const assert = require('assert'), http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.json': 'application/json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
server.listen(0, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://localhost:' + server.address().port + '/index.html'); await page.waitForFunction(() => typeof showMap === 'function');
    await page.evaluate(() => { localStorage.removeItem('aethercede-map-zoom'); newGame(); tutorialFinish(state.pool.slice(0, 6)); closeMenu(); state.visited = Object.keys(rooms); mapZoom = 1; showMap(); });
    await page.waitForTimeout(300);
    const box = await page.evaluate(() => { const r = document.querySelector('.map-canvas').parentElement.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const z0 = await page.evaluate(() => mapZoom);
    await page.mouse.move(box.x, box.y); await page.mouse.wheel(0, -100); await page.waitForTimeout(100);
    const z1 = await page.evaluate(() => mapZoom);
    assert(z1 > z0 * 1.1, 'scrolling up zooms in (' + z0 + ' → ' + z1 + ')');
    await page.mouse.wheel(0, 100); await page.mouse.wheel(0, 100); await page.waitForTimeout(100);
    const z2 = await page.evaluate(() => mapZoom);
    assert(z2 < z1 * 0.8, 'scrolling down zooms out (' + z1 + ' → ' + z2 + ')');
    await page.keyboard.down('Shift'); await page.mouse.wheel(0, 100); await page.keyboard.up('Shift'); await page.waitForTimeout(100);
    assert.strictEqual(await page.evaluate(() => mapZoom), z2, 'Shift + wheel does not zoom');
    // zoom in far enough to scroll, then drag
    await page.evaluate(() => { const m = document.querySelector('.map-canvas'); applyMapZoom(m, m.parentElement, 2.5); });
    await page.waitForTimeout(200);
    const s0 = await page.evaluate(() => { const s = document.querySelector('.map-canvas').parentElement; s.scrollLeft = 300; s.scrollTop = 200; return [s.scrollLeft, s.scrollTop]; });
    let clicked = 0; await page.exposeFunction('noteClick', () => clicked++); await page.evaluate(() => document.querySelector('.map-canvas').addEventListener('click', () => noteClick()));
    await page.mouse.move(box.x, box.y); await page.mouse.down(); await page.mouse.move(box.x - 60, box.y - 40, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(100);
    const s1 = await page.evaluate(() => { const s = document.querySelector('.map-canvas').parentElement; return [s.scrollLeft, s.scrollTop]; });
    assert(s1[0] - s0[0] > 40 && s1[1] - s0[1] > 25, 'dragging moves the map (' + s0 + ' → ' + s1 + ')');
    assert.strictEqual(clicked, 0, 'a drag is not a click');
    await page.mouse.click(box.x, box.y); await page.waitForTimeout(50);
    assert.strictEqual(clicked, 1, 'a plain click still clicks');
    assert(/Scroll or pinch to zoom/.test(await page.evaluate(() => document.querySelector('.map-zoom').textContent)), 'the hint says so');
    assert(!errs.length, 'no page errors: ' + errs.join('; '));
    console.log('map-wheel ok');
  } finally { await browser.close(); server.close(); }
});

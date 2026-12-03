'use strict';
// Round 640 (owner: "make the talent tree easier to navigate, more compact and clearer and easier to use"): one branch at a
// time, rows labelled with the points they need, a details panel with a checklist, a second tap on a glowing talent learns
// it, tab switches keep the page, and the tree fits on a laptop screen and a phone.
const assert = require('assert'), http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.json': 'application/json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
server.listen(0, async () => {
  const browser = await chromium.launch();
  try {
    for (const [w, h] of [[1280, 800], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h } }); const errs = []; page.on('pageerror', e => errs.push(e.message));
      await page.goto('http://localhost:' + server.address().port + '/index.html'); await page.waitForFunction(() => typeof showCharacter === 'function');
      await page.evaluate(() => { newGame(); tutorialFinish(state.pool.slice(0, 6)); closeMenu(); state.playerLevel = 4; state.talents = {}; showCharacter(); });
      const a = await page.evaluate(() => { const m = document.getElementById('menuModal');
        return { trees: m.querySelectorAll('.tt-tree').length, old: !!m.querySelector('.talent-header, .talent-branch'), tabs: m.querySelectorAll('[data-talent-tab]').length,
          points: (m.querySelector('.tt-points') || {}).textContent, gates: [...m.querySelectorAll('.tt-gate')].map(g => g.textContent), wires: m.querySelectorAll('.tt-tree .connector-wire').length,
          tree: m.querySelector('.tt-tree').getBoundingClientRect().height }; });
      assert(a.trees === 1 && !a.old && a.tabs === 3, 'one branch shows at a time, the old layout is gone (' + JSON.stringify(a) + ')');
      assert(/3 points to spend/.test(a.points), 'the points to spend are in the header (' + a.points + ')');
      assert(a.gates[0] === '0' && a.gates.slice(1).some(g => /🔒/.test(g)), 'rows say the points they need, locked ones with a lock (' + a.gates + ')');
      assert(a.wires > 5, 'lines join the talents');
      if (w > 720) assert(a.tree < 680, 'a whole branch fits on a laptop screen (' + Math.round(a.tree) + 'px)');
      // first tap reads, second tap learns; a locked talent never learns
      await page.click('.tt-node[data-talent="powerCore"]');
      let r = await page.evaluate(() => ({ rank: talentRank('powerCore'), detail: document.getElementById('talentDetail').textContent }));
      assert(r.rank === 0 && /Power Core/.test(r.detail) && /Learn/.test(r.detail), 'the first tap shows the talent (' + r.detail.slice(0, 80) + ')');
      await page.click('.tt-node[data-talent="powerCore"]');
      assert.strictEqual(await page.evaluate(() => talentRank('powerCore')), 1, 'a second tap learns it');
      await page.click('.tt-node[data-talent="edge"]'); await page.click('.tt-node[data-talent="edge"]');
      r = await page.evaluate(() => ({ rank: talentRank('edge'), needs: [...document.querySelectorAll('.tt-needs .no')].map(li => li.textContent), btn: document.getElementById('learnTalent').disabled }));
      assert(r.rank === 0 && r.btn && r.needs.length >= 2, 'a locked talent lists what it still needs and cannot be learned (' + JSON.stringify(r) + ')');
      // the Learn button works too
      await page.click('.tt-node[data-talent="amplifier"]'); await page.click('#learnTalent');
      assert.strictEqual(await page.evaluate(() => talentRank('amplifier')), 1, 'Learn spends a point');
      // tabs switch the tree and keep the screen open
      await page.click('[data-talent-tab="resolve"]');
      r = await page.evaluate(() => ({ branch: document.querySelector('.tt-tree').dataset.branch, open: !document.getElementById('menuOverlay').classList.contains('hidden'), sel: document.querySelector('.tt-tab[aria-pressed=true]').dataset.talentTab }));
      assert(r.branch === 'resolve' && r.open && r.sel === 'resolve', 'a tab shows its branch (' + JSON.stringify(r) + ')');
      if (w > 720) { // hovering previews another talent and leaving puts the selected one back
        await page.hover('.tt-node[data-talent="bulwark"]'); const hov = await page.evaluate(() => document.querySelector('#talentDetail b').textContent);
        await page.mouse.move(5, 5); const back = await page.evaluate(() => document.querySelector('#talentDetail b').textContent);
        assert(hov === 'Bulwark Doctrine' && back !== hov, 'hover previews (' + hov + ' / ' + back + ')');
      }
      // no talent spills sideways out of the page
      const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      assert(!over, 'no sideways scroll at ' + w + 'px');
      assert(!errs.length, 'no page errors: ' + errs.join('; '));
      await page.close();
    }
    console.log('talent-tree ok');
  } finally { await browser.close(); server.close(); }
});

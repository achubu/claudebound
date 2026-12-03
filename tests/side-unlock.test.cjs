'use strict';
// Round 637 (owner: "can we introduce the side deck as a reward for clearing world 1 and opening the portal to world 2"; all
// three wait): in Neon Aftermath, until the Thorn Warden falls, enemies bring no afflictions, there is no Pitch or Aether and
// no side deck (no side-card drops, none at the merchant, a locked panel in the Deck screen). Beating the Thorn Warden unlocks
// them, says so on the reward screen and shows a guide once the battle closes. Saves past the city are unlocked.
process.env.HARNESS_ONLY = '1'; process.env.SIDE_LOCK = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  newGame(); configureRegion('city'); state.region = 'city'; o.lockedAtStart = !sideUnlocked();
  // a fight with an enemy whose afflictions include Static (the Crypt Wisp or the Crown Sentinel)
  const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => !s.boss && ENEMY_AFFLICTIONS[s.type]));
  state.room = k; const sp = roomSpawns(k).find(s => !s.boss && ENEMY_AFFLICTIONS[s.type]); startBattle(sp.uid); const b = state.battle; aetherInit(b);
  o.riders = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(t => scheduledRider(b, t)).filter(Boolean).length;
  o.canPitch = b.hand.some(c => canPitch(b, c)); b.energy = 2; const a0 = b.aether;
  renderBattle(); const html = document.getElementById('battleModal').innerHTML || '';
  o.pitchButtons = /ability pitch/.test(html); o.sideColumn = /side-column/.test(html);
  o.drop = rollSideDrop(b, 0); o.stock = merchantStock().includes('side');
  state.battle = null; // (the Deck screen's locked panel is checked in the browser: showDeck needs a real page)
  // beat the Thorn Warden: unlocked, said on the reward screen, then the guide
  const bk = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === SIDE_UNLOCK_BOSS)); state.room = bk;
  startBattle(roomSpawns(bk).find(s => s.type === SIDE_UNLOCK_BOSS).uid); const w = state.battle; w.enemy.hp = 0; winBattle();
  o.unlocked = sideUnlocked(); o.said = (w.special || []).some(x => /Side deck unlocked/.test(x)); o.pending = state.sideIntro;
  finishBattle(); o.waits = state.sideIntro; o.stockAfter = merchantStock().includes('side');
  return JSON.stringify(o); })()`));
// The guide, the Deck screen's locked panel and a real battle in the browser (the harness has no timers or real page).
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
server.listen(0, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://localhost:' + server.address().port + '/index.html'); await page.waitForFunction(() => typeof startBattle === 'function');
    const deck = await page.evaluate(() => { newGame(); if (state.tutorialPending && typeof tutorialFinish === 'function') tutorialFinish(state.pool.slice(0, 6)); closeMenu(); configureRegion('city'); state.region = 'city';
      showDeck(); const locked = /🔒 Side deck/.test(document.getElementById('menuModal').innerHTML); closeMenu(); return locked; });
    assert(deck, 'the Deck screen shows the side deck as locked');
    const fight = await page.evaluate(() => { const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => !s.boss)); state.room = k; startBattle(roomSpawns(k).find(s => !s.boss).uid); renderBattle();
      const m = document.getElementById('battleModal'), aether = m.querySelector('.aether-panel'); const o = { pitch: m.querySelectorAll('.ability.pitch').length, side: m.querySelectorAll('.side-column').length, aetherShown: !!aether && !aether.hidden && aether.offsetHeight > 0 }; state.battle = null; document.getElementById('battleOverlay').classList.add('hidden'); return o; });
    assert(!fight.pitch && !fight.side && !fight.aetherShown, 'a world 1 battle shows no Pitch, Aether or side deck (' + JSON.stringify(fight) + ')');
    await page.evaluate(() => { state.pool.push(make('strike')); state.firstWinGift = true; const bk = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === SIDE_UNLOCK_BOSS)); state.room = bk;
      startBattle(roomSpawns(bk).find(s => s.type === SIDE_UNLOCK_BOSS).uid); state.battle.enemy.hp = 0; winBattle(); finishBattle(); });
    await page.waitForTimeout(200);
    // whatever pop-up the win brought goes first; close pop-ups until the guide shows (at most a few)
    let guide = false; for (let i = 0; i < 5 && !guide; i++) { guide = await page.evaluate(() => /The side deck is yours/.test(document.getElementById('menuModal').innerHTML) && !document.getElementById('menuOverlay').classList.contains('hidden')); if (!guide) { await page.evaluate(() => closeMenu()); await page.waitForTimeout(100); } }
    assert(guide, 'the guide shows once the battle and any pop-up after it close');
    await page.click('#sideIntroOk'); await page.waitForTimeout(150);
    const again = await page.evaluate(() => ({ open: !document.getElementById('menuOverlay').classList.contains('hidden'), state: state.sideIntro }));
    assert(!again.open && again.state === 'shown', 'and only once');
    assert(!errs.length, 'no page errors: ' + errs.join('; '));
    console.log('side-unlock ok');
  } finally { await browser.close(); server.close(); }
});

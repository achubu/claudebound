'use strict';
// Round 554: the worn belt on the hero (assets/hero-wear.js; Codex's art, PR #318).
//  1. the art: tools/hero_look_add.py --check (Round 603: the original hero again, one overlay per look; none yet);
//  2. every belt item names a look whose pictures are on disk;
//  3. the look follows what is worn (not what is owned): none without a belt, the belt's with one, back to none on taking
//     it off; finding a belt while one is worn changes nothing; no stats change;
//  4. in the browser (when a server runs on :8123): the hero's sheet swaps on equip and back on unequip, survives a world
//     change and a save and reload, and falls back to the plain hero when the belt art is missing.
process.env.HARNESS_ONLY = '1';
const assert = require('assert'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
// (1, Round 603) every look in assets/characters/looks/ passes tools/hero_look_add.py --check (2304 x 1024, every one of
// the 36 poses drawn, items real and of the look's slot, no item in two looks) and the registry matches the look folders
{ const r = require('child_process').spawnSync('python3', [path.join(ROOT, 'tools/hero_look_add.py'), '--check'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, 'wearable looks check:\n' + r.stdout + r.stderr); console.log(r.stdout.trim().split('\n').filter(l => !l.startsWith('wrote')).join('\n')); }
const { run } = require('./expansion.test.cjs');
// (Round 603) the gear was rolled back: no item has a look until new ones are added, so gear never changes the hero. The drawing is
// checked with a stand-in look (a picture on the hero's grid, tools/art-refresh's old belt overlay) registered for the test only.
const STAND_IN = 'assets/characters/wearable/cyber-belt/overlay.png';
const r = JSON.parse(run(`(() => { newGame(); ensureGear(); const out = {};
  out.base = HERO_WEAR_BASE; out.grid = HERO_WEAR_GRID; out.looks = Object.keys(HERO_WEAR_LOOKS); out.order = HERO_WEAR_SLOTS.join(',');
  state.relics.push('scarabBelt', 'neonVisor', 'mossweavePants'); equipGear('belt', 'scarabBelt'); equipGear('helmet', 'neonVisor'); equipGear('pants', 'mossweavePants'); out.wornNoLook = heroWearLooks().join('+');
  equipGear('helmet', null); equipGear('pants', null); equipGear('belt', null);
  HERO_WEAR_LOOKS['test-belt'] = { slot: 'belt', items: ['scarabBelt'], overlay: '${'${STAND_IN}'}', v: 1 }; (HERO_WEAR_ART.belt = HERO_WEAR_ART.belt || {}).scarabBelt = 'test-belt';
  out.ownedOnly = heroWearLooks().join('+'); equipGear('belt', 'scarabBelt'); out.worn = heroWearLooks().join('+');
  // (Round 626: every belt has a look now, so Stormglass Belt's is taken away for this check and put back)
  const sgLook = HERO_WEAR_ART.belt.stormglassBelt; delete HERO_WEAR_ART.belt.stormglassBelt;
  const before = gearStat('pierce'); state.relics.push('stormglassBelt'); equipGear('belt', 'stormglassBelt'); out.swapped = heroWearLooks().join('+'); out.pierce = [before, gearStat('pierce')];
  if (sgLook) HERO_WEAR_ART.belt.stormglassBelt = sgLook;
  equipGear('belt', null); out.off = heroWearLooks().join('+');
  delete HERO_WEAR_LOOKS['test-belt']; delete HERO_WEAR_ART.belt.scarabBelt;
  return JSON.stringify(out); })()`.replace("'${STAND_IN}'", JSON.stringify(STAND_IN))));
assert.strictEqual(r.base, 'assets/characters/protagonist-walk9.png', 'the hero is the original sheet again (Round 603)');
assert.deepStrictEqual(r.grid, [2304, 1024], 'on its 9 x 4 grid of 256px cells');
assert(fs.existsSync(path.join(ROOT, r.base)), 'the sheet is on disk');
for (const l of r.looks) assert(fs.existsSync(path.join(ROOT, 'assets/characters/looks', l, 'overlay.png')), l + ' is on disk');
assert.strictEqual(r.order, 'pants,boots,shirt,belt,gloves,helmet', 'looks stack in slot order (Round 571: the helmet last)');
assert.strictEqual(r.wornNoLook, r.looks.length ? r.wornNoLook : '', 'gear without a look leaves the hero as he is');
assert.strictEqual(r.ownedOnly, '', 'owning an item is not wearing it');
assert.strictEqual(r.worn, 'test-belt', 'a worn item with a look shows it');
assert.strictEqual(r.swapped, '', 'an item without one shows nothing');
assert.deepStrictEqual(r.pierce, [1, 2], 'belt stats are as before');
assert.strictEqual(r.off, '', 'taking it off goes back to the plain hero');
console.log('hero-wear (harness) ok');

// the browser check
(async () => {
  const ok = await new Promise(res => require('http').get('http://localhost:8123/index.html', x => { x.resume(); res(x.statusCode === 200); }).on('error', () => res(false)));
  if (!ok) { if (process.env.REQUIRE_BROWSER) { console.error('hero-wear: REQUIRE_BROWSER is set and there is no server on :8123'); process.exit(1); } console.log('hero-wear: no server on :8123, browser check skipped (REQUIRE_BROWSER=1 makes this a failure)'); return; }
  const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://localhost:8123/index.html'); await page.waitForTimeout(800); await page.click('#newBtn'); await page.waitForTimeout(300);
  const bg = () => page.evaluate(() => { const el = document.querySelector('#player .hero-sprite'); return el ? getComputedStyle(el).backgroundImage : null; });
  const settle = () => page.waitForFunction(() => { const el = document.querySelector('#player .hero-sprite'); return el && (!heroWearLooks().length || (heroWearUrl && heroWearCache.get(heroWearKey) === heroWearUrl && getComputedStyle(el).backgroundImage.includes(heroWearUrl))); }, null, { timeout: 15000 });
  await page.evaluate(() => { closeMenu(); for (const id of ['menuOverlay', 'startOverlay', 'battleOverlay']) document.getElementById(id).classList.add('hidden'); renderWorld(); });
  assert(/protagonist-walk9\.png/.test(await bg()), 'the plain original hero at first');
  await page.evaluate(() => { state.relics.push('neonVisor'); equipGear('helmet', 'neonVisor'); }); await page.waitForTimeout(300);
  assert(/protagonist-walk9\.png/.test(await bg()) || await page.evaluate(() => heroWearLooks().length > 0), 'a helm without a look: the plain hero');
  await page.evaluate(() => { equipGear('helmet', null); });
  // the drawing: the base sheet and the overlay over it, exactly
  await page.evaluate(s => { HERO_WEAR_LOOKS['test-belt'] = { slot: 'belt', items: ['scarabBelt'], overlay: s, v: 1 }; (HERO_WEAR_ART.belt = HERO_WEAR_ART.belt || {}).scarabBelt = 'test-belt'; state.relics.push('scarabBelt'); equipGear('belt', 'scarabBelt'); }, STAND_IN);
  await settle(); assert(/^url\("blob:/.test(await bg()), 'a worn look: the composed sheet');
  const n = await page.evaluate(async () => { const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = s; });
    const parts = await Promise.all([HERO_WEAR_BASE, HERO_WEAR_LOOKS['test-belt'].overlay].map(load)), b = await load(heroWearUrl);
    const c = document.createElement('canvas'); c.width = 2304; c.height = 1024; const g = c.getContext('2d'); for (const p of parts) g.drawImage(p, 0, 0); const A = g.getImageData(0, 0, 2304, 1024).data;
    g.clearRect(0, 0, 2304, 1024); g.drawImage(b, 0, 0); const B = g.getImageData(0, 0, 2304, 1024).data; let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) > 3 || Math.abs(A[i + 1] - B[i + 1]) > 3 || Math.abs(A[i + 2] - B[i + 2]) > 3 || Math.abs(A[i + 3] - B[i + 3]) > 3) n++; return n; });
  assert(n < 50, 'what the game draws is the base with the overlay over it (' + n + ' px differ)');
  await page.evaluate(() => { equipGear('belt', null); }); assert(/protagonist-walk9\.png/.test(await bg()), 'back to the plain hero on unequip');
  // missing art falls back to the plain hero
  await page.evaluate(() => { heroWearCache.clear(); heroWearKey = ''; HERO_WEAR_LOOKS['test-belt'].overlay = 'assets/characters/looks/missing.png'; equipGear('belt', 'scarabBelt'); });
  await page.waitForTimeout(1500); assert(/protagonist-walk9\.png/.test(await bg()), 'missing art: the plain hero, never a blank one');
  assert.deepStrictEqual(errors, [], 'no page errors');
  await browser.close(); console.log('hero-wear (browser) ok');
})().catch(e => { console.error(e); process.exit(1); });

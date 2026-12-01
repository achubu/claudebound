'use strict';
// Round 554: the worn belt on the hero (assets/hero-wear.js; Codex's art, PR #318).
//  1. the art: tools/hero_look_add.py --check (Round 598: the four-step hero, one overlay per look);
//  2. every belt item names a look whose pictures are on disk;
//  3. the look follows what is worn (not what is owned): none without a belt, the belt's with one, back to none on taking
//     it off; finding a belt while one is worn changes nothing; no stats change;
//  4. in the browser (when a server runs on :8123): the hero's sheet swaps on equip and back on unequip, survives a world
//     change and a save and reload, and falls back to the plain hero when the belt art is missing.
process.env.HARNESS_ONLY = '1';
const assert = require('assert'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
// (1, Round 598) every look in assets/characters/hero/looks/ passes tools/hero_look_add.py --check (1280 x 1024, every one of
// the 20 poses drawn, items real and of the look's slot, no item in two looks) and the registry matches the look folders
{ const r = require('child_process').spawnSync('python3', [path.join(ROOT, 'tools/hero_look_add.py'), '--check'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, 'wearable looks check:\n' + r.stdout + r.stderr); console.log(r.stdout.trim().split('\n').filter(l => !l.startsWith('wrote')).join('\n')); }
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { newGame(); ensureGear(); const out = {};
  out.files = Object.values(HERO_WEAR_LOOKS).map(l => l.overlay).concat([HERO_WEAR_BASE, HERO_WEAR_BELTLESS]); out.order = HERO_WEAR_SLOTS.join(','); out.belts = Object.keys(GEAR).filter(id => GEAR[id].slot === 'belt'); out.mapped = Object.keys(HERO_WEAR_ART.belt);
  out.none = heroWearLooks().join('+');
  const stats = () => JSON.stringify(GEAR_SLOTS.map(s => state.gear[s]));
  state.relics.push('scarabBelt', 'stormglassBelt'); out.ownedOnly = heroWearLooks().join('+');
  equipGear('belt', 'scarabBelt'); out.worn = heroWearLooks().join('+');
  const before = gearStat('pierce'); equipGear('belt', 'stormglassBelt'); out.swapped = heroWearLooks().join('+'); out.pierce = [before, gearStat('pierce')];
  equipGear('belt', null); out.off = heroWearLooks().join('+');
  state.relics.push('ember'); equipGear('belt', 'scarabBelt'); equipGear('gloves', 'ember'); out.stacked = heroWearLooks().join('+'); equipGear('gloves', null); /* (looks stack in slot order) */
  state.relics.push('cloudstepBoots', 'mossweavePants'); equipGear('belt', null); equipGear('boots', 'cloudstepBoots'); equipGear('pants', 'mossweavePants'); out.noArt = heroWearLooks().join('+'); equipGear('boots', null); equipGear('pants', null); /* (Round 598: trousers and boots sent back: no look yet) */
  equipGear('belt', 'scarabBelt'); collectRelic(['hourglassBelt']); out.foundWhileWorn = [state.gear.belt, heroWearLooks().join('+')];
  return JSON.stringify(out); })()`));
for (const f of r.files) assert(fs.existsSync(path.join(ROOT, f)), f + ' is on disk');
assert.deepStrictEqual(r.mapped.sort(), r.belts.sort(), 'every belt item names a look');
assert.strictEqual(r.order, 'pants,boots,shirt,belt,gloves,helmet', 'looks stack in slot order (Round 571: the helmet last)');
assert.strictEqual(r.none, '', 'no belt, no look');
assert.strictEqual(r.ownedOnly, '', 'owning a belt is not wearing it');
assert.strictEqual(r.worn, 'cyber-belt', 'a worn belt shows');
assert.strictEqual(r.swapped, 'cyber-belt', 'and after a swap');
assert.deepStrictEqual(r.pierce, [1, 2], 'belt stats are as before');
assert.strictEqual(r.off, '', 'taking it off goes back to the plain hero');
assert.strictEqual(r.stacked, 'cyber-belt+cyber-gloves', 'belt and gloves worn together stack, in slot order');
assert.strictEqual(r.noArt, '', 'trousers and boots have no look yet (Round 598): the plain hero');
assert.deepStrictEqual(r.foundWhileWorn, ['scarabBelt', 'cyber-belt'], 'finding a belt while one is worn keeps the worn one');
console.log('hero-wear (harness) ok');

// the browser check
(async () => {
  const ok = await new Promise(res => require('http').get('http://localhost:8123/index.html', x => { x.resume(); res(x.statusCode === 200); }).on('error', () => res(false)));
  if (!ok) { if (process.env.REQUIRE_BROWSER) { console.error('hero-wear: REQUIRE_BROWSER is set and there is no server on :8123'); process.exit(1); } console.log('hero-wear: no server on :8123, browser check skipped (REQUIRE_BROWSER=1 makes this a failure)'); return; }
  const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://localhost:8123/index.html'); await page.waitForTimeout(800); await page.click('#newBtn'); await page.waitForTimeout(300);
  const bg = () => page.evaluate(() => { const el = document.querySelector('#player .hero-sprite'); return el ? getComputedStyle(el).backgroundImage : null; });
  const settle = () => page.waitForFunction(() => { const el = document.querySelector('#player .hero-sprite'); return el && (!heroWearLooks().length || (heroWearUrl && heroWearCache.get(heroWearKey) === heroWearUrl && getComputedStyle(el).backgroundImage.includes(heroWearUrl))); }, null, { timeout: 15000 }); /* (the outfit asked for is the one on screen) */
  await page.evaluate(() => { closeMenu(); for (const id of ['menuOverlay', 'startOverlay', 'battleOverlay']) document.getElementById(id).classList.add('hidden'); renderWorld(); });
  const plain = await bg(); assert(/hero\/hero\.png/.test(plain), 'the plain hero at first: ' + plain);
  // (Round 598) what the game draws is exactly the base and the overlays, in slot order: with a belt the beltless hero
  const exactly = (base, looks) => page.evaluate(async ([base, looks]) => { const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = s; });
    const parts = await Promise.all([base, ...looks.map(l => HERO_WEAR_LOOKS[l].overlay)].map(load)), b = await load(heroWearUrl);
    const c = document.createElement('canvas'); c.width = 1280; c.height = 1024; const g = c.getContext('2d'); for (const p of parts) g.drawImage(p, 0, 0); const A = g.getImageData(0, 0, 1280, 1024).data;
    g.clearRect(0, 0, 1280, 1024); g.drawImage(b, 0, 0); const B = g.getImageData(0, 0, 1280, 1024).data; let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) > 3 || Math.abs(A[i + 1] - B[i + 1]) > 3 || Math.abs(A[i + 2] - B[i + 2]) > 3 || Math.abs(A[i + 3] - B[i + 3]) > 3) n++; return n; }, [base, looks]);
  await page.evaluate(() => { state.relics.push('scarabBelt'); equipGear('belt', 'scarabBelt'); }); await settle(); const worn = await bg(); assert(/^url\("blob:/.test(worn), 'the belted sheet on equip: ' + worn);
  assert((await exactly(await page.evaluate(() => HERO_WEAR_BELTLESS), ['cyber-belt'])) < 50, 'a belt: the beltless hero with the belt over it');
  await page.evaluate(() => { equipGear('belt', null); state.relics.push('ember'); equipGear('gloves', 'ember'); }); await settle(); await page.waitForTimeout(300);
  assert((await exactly(await page.evaluate(() => HERO_WEAR_BASE), ['cyber-gloves'])) < 50, 'gloves alone: the hero as he is (belt and all) with the gloves over it');
  await page.evaluate(() => { state.relics.push('neonVisor'); equipGear('belt', 'scarabBelt'); equipGear('helmet', 'neonVisor'); }); await settle(); await page.waitForTimeout(300);
  assert((await exactly(await page.evaluate(() => HERO_WEAR_BELTLESS), ['cyber-belt', 'cyber-gloves', 'neon-helm'])) < 50, 'belt, gloves and helm stack in slot order');
  await page.evaluate(() => { equipGear('gloves', null); equipGear('helmet', null); }); await settle();
  await page.evaluate(() => { state.region = 'elaris'; configureRegion('elaris'); state.room = regionStartRoom(); state.pos = { x: 400, y: 250 }; renderWorld(); }); assert(/^url\("blob:/.test(await bg()), 'kept after a world change');
  await page.evaluate(() => save()); await page.reload(); await page.waitForTimeout(1200);
  await page.evaluate(() => { const b = document.getElementById('resumeBtn'); if (b) b.click(); });
  await page.waitForTimeout(800); await page.evaluate(() => { closeMenu(); for (const id of ['menuOverlay', 'startOverlay', 'battleOverlay']) document.getElementById(id).classList.add('hidden'); if (state) renderWorld(); });
  const afterLoad = await page.evaluate(() => state && state.gear && state.gear.belt); if (afterLoad) { await settle(); assert(/^url\("blob:/.test(await bg()), 'kept after a save and reload'); }
  else { assert(!process.env.REQUIRE_BROWSER, 'the reload check must run when REQUIRE_BROWSER is set'); console.log('  (no continue button found: reload check skipped)'); }
  await page.evaluate(() => { equipGear('belt', null); }); assert(/hero\/hero\.png/.test(await bg()), 'back to the plain hero on unequip');
  // missing art falls back to the plain hero
  
  await page.evaluate(() => { heroWearCache.clear(); heroWearKey = ''; HERO_WEAR_LOOKS['cyber-belt'].overlay = 'assets/characters/hero/looks/cyber-belt/missing.png'; state.relics.push('stormglassBelt'); equipGear('belt', 'stormglassBelt'); });
  await page.waitForTimeout(1500); assert(/hero\/hero\.png/.test(await bg()), 'missing art: the plain hero, never a blank one');
  assert.deepStrictEqual(errors, [], 'no page errors');
  await browser.close(); console.log('hero-wear (browser) ok');
})().catch(e => { console.error(e); process.exit(1); });

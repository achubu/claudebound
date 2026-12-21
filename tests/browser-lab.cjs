// Round 830: the Difficulty lab's encounters fought inside the real page, with every game script loaded (pairs, enemy armor,
// traits, tempers, attack boosts, gear rules...), which the Node lab (tests/balance-sim.cjs) leaves out. Not part of the suite.
//   python3 -m http.server 8123 &   then   W=<world> [CL=<card level>] [M=<fights per build and style>] [NOPAIR=1] [KIND=all] [DELTA=<player levels over>] node tests/browser-lab.cjs
// Four lab builds x two play styles, player at the enemy's level; by default the first, middle and last regular and a mini-boss.
const { chromium } = require('playwright');
const fs = require('fs');
const region = process.env.W || 'sky', M = +(process.env.M || 3), CL = process.env.CL, DELTA = +(process.env.DELTA || 0), KIND = process.env.KIND || 'pick';
(async () => {
  const browser = await chromium.launch(); const page = await (await browser.newContext()).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://localhost:8123/index.html'); await page.waitForFunction(() => typeof startBattle === 'function');
  for (const f of ['bot', 'lab']) await page.addScriptTag({ content: fs.readFileSync(require('path').join(__dirname, '../assets/sim/') + f + '.js', 'utf8') });
  page.setDefaultTimeout(0);
  const list = await page.evaluate(({ region, CL, NOPAIR }) => {
    SIM_BUILDS = Object.fromEntries(Object.entries(SIM_BUILDS).filter(([k]) => ['Old·Hybrid', 'S·Crit', 'D·Draw', 'R·Fortress'].includes(k)));
    if (NOPAIR) globalThis.NO_PAIRS = true;
    if (CL != null) { const sb = startBattle; startBattle = function (...a) { for (const c of state.pool) c.level = +CL; return sb.apply(this, a); }; }
    globalThis.__enc = simEncounters(region); return __enc.map((e, i) => [i, e.kind, e.level, e.type]);
  }, { region, CL, NOPAIR: !!process.env.NOPAIR });
  const zs = list.filter(x => x[1] === 'zone');
  const pick = KIND === 'all' ? list : [zs[0], zs[Math.floor(zs.length / 2)], zs[zs.length - 1], list.find(x => x[1] === 'mini')].filter(Boolean);
  for (const [i, kind, lv, type] of pick) {
    const r = await page.evaluate(({ region, i, M, DELTA }) => { const r = simEncounterRun(region, __enc[i], M, { withGear: true, levelDelta: DELTA }); while (r.step()); state.battle = null; return r.result(); }, { region, i, M, DELTA });
    console.log(kind, type.padEnd(18), 'Lv' + lv, r.typical + '%', 'turns', r.avgTurns, 'hpLeft', r.hpLeftWhenWon);
  }
  if (errs.length) console.log('errors', errs.slice(0, 3));
  await browser.close();
})();

// Round 684: the battle screen's Aetherlink panel (after an ability crystal is found): hidden before, buttons work, Disrupt's
// pick list, nothing off screen at 1400px and on a 390px phone. Needs: python3 -m http.server 8123
const { chromium } = require('playwright');
const shots = process.argv[2];
(async () => {
  const br = await chromium.launch(); const out = [];
  for (const vp of [{ width: 1400, height: 900 }, { width: 390, height: 844, isMobile: true, hasTouch: true }]) {
    const p = await br.newPage({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
    const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('http://localhost:8123/index.html?x=' + Date.now()); await p.waitForTimeout(1200);
    const res = await p.evaluate(() => {
      const bad = []; newGame(); configureRegion('city');
      const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === 'thornWarden')); state.room = k;
      startBattle(roomSpawns(k).find(s => s.type === 'thornWarden').uid); renderBattle();
      if (document.getElementById('linkPanel')) bad.push('panel before any ability crystal');
      state.battle = null; const f = grantAbilityCrystal('foresight'), d = grantAbilityCrystal('disrupt'); state.playerLevel = 12; state.device.slots[0] = f.uid; state.device.slots[1] = d.uid;
      startBattle(roomSpawns(k).find(s => s.type === 'thornWarden').uid); renderBattle();
      const el = document.getElementById('linkPanel'); if (!el) return { bad: bad.concat('no panel') };
      const btns = el.querySelectorAll('[data-ability]'); if (btns.length !== 2) bad.push(btns.length + ' buttons');
      btns[0].click(); const seen = document.querySelector('#linkPanel .link-seen'); if (!seen) bad.push('Foresight shows nothing');
      document.querySelector('#linkPanel [data-ability="' + d.uid + '"]').click();
      const picks = document.querySelectorAll('#linkPanel [data-discard]'); if (picks.length !== state.battle.duel.hand.length) bad.push('pick list ' + picks.length);
      for (const e of document.querySelectorAll('#linkPanel button')) { const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1) bad.push('button off screen'); }
      return { bad, seen: seen && seen.textContent };
    });
    if (shots) await p.screenshot({ path: shots + '/link-' + vp.width + '.png' });
    await p.click('#linkPanel [data-discard] >> nth=0'); await p.waitForTimeout(150);
    const after = await p.evaluate(() => ({ used: document.querySelectorAll('#linkPanel [data-ability]:disabled').length, pick: !!document.querySelector('#linkPanel [data-discard]') }));
    if (after.used !== 2 || after.pick) res.bad.push('after discard ' + JSON.stringify(after));
    out.push(vp.width + ': ' + ((res.bad || []).concat(errs).join('; ') || 'ok') + ' (' + res.seen + ')');
    await p.close();
  }
  console.log(out.join('\n')); await br.close(); if (out.some(l => !/: ok /.test(l))) process.exit(1);
})();

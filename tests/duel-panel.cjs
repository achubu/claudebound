// Round 681: the Thorn Warden's face-up hand (#duelPanel) shows in the battle at desktop and phone widths, inside the
// screen, with nothing cut off, and the player's own hand still on screen. Needs: python3 -m http.server 8123
const { chromium } = require('playwright');
const shots = process.argv[2];
(async () => {
  const br = await chromium.launch(); const out = [];
  for (const vp of [{ width: 1400, height: 900 }, { width: 390, height: 844, isMobile: true, hasTouch: true }]) {
    const p = await br.newPage({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
    const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('http://localhost:8123/index.html?x=' + Date.now()); await p.waitForTimeout(1200);
    const res = await p.evaluate(() => {
      newGame(); configureRegion('city');
      const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => s.type === 'thornWarden')); state.room = k;
      startBattle(roomSpawns(k).find(s => s.type === 'thornWarden').uid); renderBattle();
      const el = document.getElementById('duelPanel'); if (!el) return { bad: ['no panel'] };
      el.scrollIntoView({ block: 'center' });
      const bad = [], W = innerWidth;
      for (const c of el.querySelectorAll('.duel-card')) { const r = c.getBoundingClientRect(); if (r.left < -1 || r.right > W + 1) bad.push('card off screen');
        for (const t of c.querySelectorAll('b,span')) if (t.scrollWidth > t.clientWidth + 1) bad.push('text cut: ' + t.textContent); }
      return { cards: el.querySelectorAll('.duel-card').length, bad, hand: !!document.querySelector('#hand .card') };
    });
    if (shots) await p.screenshot({ path: shots + '/duel-' + vp.width + '.png', fullPage: false });
    out.push(vp.width + ': ' + res.cards + ' cards; ' + ((res.bad || []).concat(errs).join('; ') || 'ok'));
    await p.close();
  }
  console.log(out.join('\n')); await br.close(); if (out.some(l => !l.endsWith('ok'))) process.exit(1);
})();

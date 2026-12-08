// Round 685: every counter card's text (with its ⚑ line) fits on the card, at desktop, tablet and phone widths: nothing cut
// off, nothing outside the card. Needs: python3 -m http.server 8123. SHOT=<file> saves the desktop hand.
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(); const out = [];
  for (const vp of [{ width: 1400, height: 900 }, { width: 1024, height: 768 }, { width: 390, height: 844, isMobile: true, hasTouch: true }]) {
    const p = await br.newPage({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
    await p.addInitScript(() => { window.NO_SIDE_LOCK = true; });
    await p.goto('http://localhost:8123/index.html?x=' + Date.now()); await p.waitForTimeout(1200);
    const ids = await p.evaluate(() => COUNTER_DEFS.map(d => d[0]).concat(['pruningShears', 'thornproofBark']));
    const bad = [];
    for (let i = 0; i < ids.length; i += 5) {
      const res = await p.evaluate(group => {
        newGame(); state.region = 'elaris'; configureRegion('elaris'); state.battle = null;
        const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => !s.boss)); state.room = k; startBattle(roomSpawns(k).find(s => !s.boss).uid);
        const b = state.battle; b.hand = group.map((id, j) => { const c = make(id); c.level = j % 4; return c; }); b.energy = 3; renderBattle();
        const bad = [];
        for (const card of document.querySelectorAll('#hand .card, .hand .card')) {
          const name = (card.querySelector('.card-name') || {}).textContent, r = card.querySelector('.rules'); if (!r) continue;
          const cr = card.getBoundingClientRect(), q = r.getBoundingClientRect();
          if (r.scrollHeight > r.clientHeight + 1) bad.push(name + ': text cut off');
          if (q.bottom > cr.bottom + 1 || q.right > cr.right + 1) bad.push(name + ': text outside the card');
          if (!/⚑/.test(r.textContent)) bad.push(name + ': no ⚑ line');
        }
        return { n: document.querySelectorAll('#hand .card, .hand .card').length, bad };
      }, ids.slice(i, i + 5));
      if (!res.n) bad.push('no cards drawn'); bad.push(...res.bad);
      if (process.env.SHOT && i === 0 && vp.width === 1400) await p.screenshot({ path: process.env.SHOT });
    }
    out.push(vp.width + ': ' + ids.length + ' cards; ' + (bad.join('; ') || 'all fit'));
    await p.close();
  }
  console.log(out.join('\n')); await br.close(); if (out.some(l => !l.endsWith('all fit'))) process.exit(1);
})();

// Round 680 (owner: "make sure nothing on the card is covered up"): an Aetherbloom card's ◆ Aether badge never overlaps its
// name, art, energy cost, ownership bar or text, at desktop, tablet and phone widths. Needs: python3 -m http.server 8123
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(); const out = [];
  for (const vp of [{ width: 1400, height: 900 }, { width: 1024, height: 768 }, { width: 390, height: 844, isMobile: true, hasTouch: true }]) {
    const p = await br.newPage({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
    await p.addInitScript(() => { window.NO_SIDE_LOCK = true; });
    await p.goto('http://localhost:8123/index.html?x=' + Date.now()); await p.waitForTimeout(1200);
    const res = await p.evaluate(() => {
      newGame(); state.region = 'wilds'; configureRegion('wilds');
      const k = Object.keys(rooms).find(k => roomSpawns(k).some(s => !s.boss)); state.room = k; startBattle(roomSpawns(k).find(s => !s.boss).uid);
      const b = state.battle; b.hand = HYBRID_CARDS.map(id => make(id)); b.hand.forEach((c, i) => c.level = i % 4); b.energy = 3; b.aether = 8; renderBattle();
      // also the deck / reward style: render a lone card element
      const lone = cardElement(make('thornbreaker'), () => {}); document.body.append(lone);
      const bad = [];
      for (const card of document.querySelectorAll('.card')) { const a = card.querySelector('.aether-cost'); if (!a) continue;
        const r = a.getBoundingClientRect(), name = card.querySelector('.card-name').textContent;
        for (const sel of ['.card-name', '.art', '.cost', '.ownership', '.rules']) { const e = card.querySelector(sel); if (!e) continue; const q = e.getBoundingClientRect();
          // the name box is padded on the right for the badge: test its text, not its box
          let box = q; if (sel === '.card-name') { const rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()]; box = rs.length ? rs.reduce((m, x) => ({ left: Math.min(m.left, x.left), right: Math.max(m.right, x.right), top: Math.min(m.top, x.top), bottom: Math.max(m.bottom, x.bottom) }), { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 }) : q; }
          if (box.left < r.right && box.right > r.left && box.top < r.bottom && box.bottom > r.top) bad.push(name + ' ◆ overlaps ' + sel); }
        const cr = card.getBoundingClientRect(); if (r.right > cr.right + 1 || r.top < cr.top - 1) bad.push(name + ' ◆ outside the card'); }
      return { n: document.querySelectorAll('.aether-cost').length, bad };
    });
    out.push(vp.width + ': ' + res.n + ' badges; ' + (res.bad.join('; ') || 'no overlaps'));
    
    await p.close();
  }
  console.log(out.join("\n")); await br.close(); if (out.some(l => !l.endsWith("no overlaps"))) process.exit(1);
})();

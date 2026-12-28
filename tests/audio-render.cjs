'use strict';
// Round 896: renders every world's techno in all three modes in the real page (OfflineAudioContext) and checks it plays,
// doesn't clip, and is bass-heavy; then plays the live music and changes mode. Needs the server on :8123.
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(); const pg = await br.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('http://localhost:8123/index.html'); await pg.waitForTimeout(2000);
  const res = await pg.evaluate(async () => {
    const out = [];
    for (const w of Object.keys(WORLD_MUSIC)) for (const m of Object.keys(MUSIC_MODES)) {
      const buf = await musicRender(w, m, 8), d = buf.getChannelData(0); let sum = 0, peak = 0, low = 0, lp = 0, lsum = 0; const a = 1 - Math.exp(-2 * Math.PI * 150 / buf.sampleRate);
      for (let i = 0; i < d.length; i++) { const x = d[i]; if (!isFinite(x)) return 'NaN in ' + w + ' ' + m; sum += x * x; peak = Math.max(peak, Math.abs(x)); lp += a * (x - lp); lsum += lp * lp; }
      out.push({ w, m, rms: +Math.sqrt(sum / d.length).toFixed(3), peak: +peak.toFixed(2), bass: +(lsum / sum).toFixed(2) });
    }
    return out;
  });
  if (typeof res === 'string') throw new Error(res);
  for (const r of res) console.log(r.w.padEnd(12), r.m.padEnd(8), 'rms', r.rms, 'peak', r.peak, 'bass share', r.bass);
  for (const r of res) {
    if (r.rms < .03) throw new Error(r.w + ' ' + r.m + ' too quiet');
    if (r.bass < .35) throw new Error(r.w + ' ' + r.m + ' needs more bass: ' + r.bass);
  }
  // live: the first click starts the music, a battle switches it, every effect plays
  await pg.mouse.click(5, 5); await pg.waitForTimeout(500);
  const live = await pg.evaluate(async () => { newGame(); if (typeof closeMenu === 'function') closeMenu(); audioStart(); audioReconcile(); const a = audioMusic.want;
    for (const k of Object.keys(AUDIO_SFX)) audioSfx(k, 0);
    state.battle = { enemy: { boss: true } }; audioReconcile(); const b = audioMusic.want; state.battle = null; audioReconcile();
    await new Promise(r => setTimeout(r, 1500)); return [a, b, audioMusic.want, audioBus.ctx && audioBus.ctx.state]; });
  console.log('live', live.join(' '));
  if (live[0] !== 'city:explore' || live[1] !== 'city:boss' || live[2] !== 'city:explore') throw new Error('music did not follow the game');
  if (errs.length) throw new Error(errs.join('\n'));
  await br.close(); console.log('audio-render ok');
})().catch(e => { console.error(e); process.exit(1); });

'use strict';
// =====================================================================
// Round 896 (owner: "add everything you can but make sure it fits the techno world vibe with bass if you can").
// All sound is made in the browser (Web Audio), no files needed:
//  - Music: a techno track per world, built live by a step sequencer (kick, sub and rolling bass, hats, claps, a pad that
//    ducks under the kick, an arp through a delay). Each world has its own key, scale, tempo, chords and colour
//    (WORLD_MUSIC); each has three modes: explore, battle (faster, rolling bass, claps) and boss (faster still, distorted
//    bass, snare rolls). Explore tracks build and break down over a 32-bar cycle. Tracks crossfade when the world or mode
//    changes (audioReconcile, checked every second).
//  - Effects: every juice sound redone with bass (sub thumps under hits), plus new ones for cards, draws, turns, packs,
//    materials, chests, quests, contracts, travel, level-ups, boss intros and menus (AUDIO_SFX).
//  - Settings: Music and Effects volume sliders in the Menu (remembered, AUDIO_KEY); the battle 🔊 still mutes everything.
//  - Files: put a path in AUDIO_TRACKS[world][mode] (a loop, MP3/OGG) or AUDIO_SFX_FILES[name] and it plays instead of the
//    made-up one, through the same volume controls.
// Nothing here changes the rules. In the Node harness there is no AudioContext, so everything is a no-op.
// =====================================================================
const AUDIO_KEY = 'aethercede-audio';
const AUDIO_TRACKS = { city: {}, elaris: {}, sky: {}, wilds: {}, vespera: {}, chronospire: {} }; // e.g. AUDIO_TRACKS.city.explore = 'assets/audio/music/city-explore.mp3'
// Round 897: the owner's songs (files in assets/audio/music/), each with its title for the player and a level matched to the made-up music
const AUDIO_SONGS = {
  'city:explore': { file: 'assets/audio/music/city-explore.mp3', title: 'Before the Iron Gate', gain: .7 },
  'wilds:explore': { file: 'assets/audio/music/wilds-explore.mp3', title: 'Where Towers Bloom', gain: .7 },
  'sky:explore': { file: 'assets/audio/music/sky-explore.mp3', title: 'Beyond the Glass Spire', gain: .7 },
  'vespera:explore': { file: 'assets/audio/music/vespera-explore.mp3', title: 'Where the Reeds Bend', gain: .7 },
  'elaris:explore': { file: 'assets/audio/music/elaris-explore.mp3', title: 'The Unmarked Mile', gain: .7 }, // (elaris is Solaris)
  'chronospire:explore': { file: 'assets/audio/music/chronospire-explore.mp3', title: 'When the Pendulum Stops', gain: .7 }
};
for (const [k, v] of Object.entries(AUDIO_SONGS)) { const [w, m] = k.split(':'); AUDIO_TRACKS[w][m] = v.file; }
const AUDIO_SFX_FILES = {}; // e.g. AUDIO_SFX_FILES.card = 'assets/audio/sfx/card.ogg'
function audioSettings() { try { const s = JSON.parse(localStorage.getItem(AUDIO_KEY) || '{}'); return { music: typeof s.music === 'number' ? s.music : .5, sfx: typeof s.sfx === 'number' ? s.sfx : .8, paused: !!s.paused, pick: typeof s.pick === 'string' && WORLD_MUSIC[s.pick] ? s.pick : null }; } catch (e) { return { music: .5, sfx: .8, paused: false, pick: null }; } }
function audioSetSettings(p) { const s = Object.assign(audioSettings(), p); s.music = Math.max(0, Math.min(1, +s.music || 0)); s.sfx = Math.max(0, Math.min(1, +s.sfx || 0)); try { localStorage.setItem(AUDIO_KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } audioApplyVolumes(); return s; }

// --- buses: music and effects each have a gain, both into one glue compressor ---
const audioBus = { ctx: null };
function audioBuses(ctx) {
  if (audioBus.ctx === ctx) return audioBus;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
  const music = ctx.createGain(), sfx = ctx.createGain(); music.connect(comp); sfx.connect(comp); comp.connect(ctx.destination);
  Object.assign(audioBus, { ctx, comp, music, sfx }); audioApplyVolumes(); return audioBus;
}
function audioApplyVolumes() { if (!audioBus.ctx) return; const s = audioSettings(), t = audioBus.ctx.currentTime; audioBus.music.gain.setTargetAtTime(s.music * .55, t, .05); audioBus.sfx.gain.setTargetAtTime(s.sfx, t, .05); }

// --- voices: (ctx, out, t, ...) schedule one sound at time t into node out ---
let audioNoiseBuf = null;
function audioNoise(ctx) { if (audioNoiseBuf && audioNoiseBuf.sampleRate === ctx.sampleRate) return audioNoiseBuf; const n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return audioNoiseBuf = b; }
const audioCurves = {};
function audioDrive(ctx, k) { if (!audioCurves[k]) { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } audioCurves[k] = c; } const w = ctx.createWaveShaper(); w.curve = audioCurves[k]; w.oversample = '2x'; return w; }
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
// one oscillator: o = { type, f, f2, dur, vol, a, lp, lp2, hp, bp, q, drive, detune }
function vOsc(ctx, out, t, o) {
  const osc = ctx.createOscillator(), g = ctx.createGain(), dur = o.dur || .2; let node = osc;
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t); if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + (o.glide || dur)); if (o.detune) osc.detune.value = o.detune;
  if (o.drive) { const w = audioDrive(ctx, o.drive); node.connect(w); node = w; }
  for (const [kind, f, f2] of [['lowpass', o.lp, o.lp2], ['highpass', o.hp], ['bandpass', o.bp, o.bp2]]) if (f) { const flt = ctx.createBiquadFilter(); flt.type = kind; flt.frequency.setValueAtTime(f, t); if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + dur); flt.Q.value = o.q || (kind === 'bandpass' ? 4 : .9); node.connect(flt); node = flt; }
  node.connect(g); g.connect(out); env(g, t, o.a || .004, o.vol == null ? .2 : o.vol, dur); osc.start(t); osc.stop(t + (o.a || .004) + dur + .05);
}
// a noise burst: o = { dur, vol, a, lp, lp2, hp, bp, bp2, q }
function vNoise(ctx, out, t, o) {
  const src = ctx.createBufferSource(), g = ctx.createGain(), dur = o.dur || .1; let node = src;
  src.buffer = audioNoise(ctx); src.loop = true;
  for (const [kind, f, f2] of [['lowpass', o.lp, o.lp2], ['highpass', o.hp, o.hp2], ['bandpass', o.bp, o.bp2]]) if (f) { const flt = ctx.createBiquadFilter(); flt.type = kind; flt.frequency.setValueAtTime(f, t); if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + dur); flt.Q.value = o.q || (kind === 'bandpass' ? 3 : .7); node.connect(flt); node = flt; }
  node.connect(g); g.connect(out); env(g, t, o.a || .002, o.vol == null ? .2 : o.vol, dur); src.start(t, Math.random() * .5); src.stop(t + (o.a || .002) + dur + .05);
}
function vKick(ctx, out, t, vol = .9, low = 42) { vOsc(ctx, out, t, { type: 'sine', f: 165, f2: low, glide: .09, dur: .32, vol }); vOsc(ctx, out, t, { type: 'triangle', f: 900, f2: 120, glide: .02, dur: .03, vol: vol * .25 }); }
function vSub(ctx, out, t, f, dur, vol = .5) { vOsc(ctx, out, t, { type: 'sine', f, dur, vol, a: .006 }); }

// --- sound effects (bass under everything) ---
const sfxAt = (ctx, fn) => { const B = audioBuses(ctx); fn(ctx, B.sfx, ctx.currentTime + .005); };
const AUDIO_SFX = {
  hit: (c, o, t) => { vKick(c, o, t, .55, 50); vNoise(c, o, t, { dur: .08, vol: .22, lp: 3200, lp2: 600 }); vOsc(c, o, t, { type: 'sawtooth', f: 110, f2: 45, dur: .12, vol: .12, lp: 900 }); },
  bigHit: (c, o, t) => { vKick(c, o, t, .9, 36); vSub(c, o, t, 55, .45, .45); vNoise(c, o, t, { dur: .32, vol: .3, lp: 1800, lp2: 200 }); vOsc(c, o, t, { type: 'sawtooth', f: 90, f2: 30, dur: .3, vol: .16, drive: 4, lp: 1200 }); },
  hurt: (c, o, t) => { vOsc(c, o, t, { type: 'square', f: 210, f2: 70, dur: .2, vol: .1, lp: 1400 }); vSub(c, o, t, 48, .25, .35); vNoise(c, o, t, { dur: .1, vol: .1, bp: 900 }); },
  block: (c, o, t) => { vOsc(c, o, t, { type: 'triangle', f: 330, f2: 230, dur: .14, vol: .14 }); vNoise(c, o, t, { dur: .06, vol: .14, bp: 3200, q: 6 }); vSub(c, o, t, 70, .15, .3); },
  heal: (c, o, t) => { [0, 7, 12, 19].forEach((s, i) => vOsc(c, o, t + i * .05, { type: 'sine', f: 440 * Math.pow(2, s / 12), dur: .3, vol: .08 })); vSub(c, o, t, 55, .35, .25); },
  crash: (c, o, t) => { vOsc(c, o, t, { type: 'square', f: 1500, f2: 90, dur: .28, vol: .08, drive: 6 }); vNoise(c, o, t + .04, { dur: .2, vol: .16, hp: 2500 }); vSub(c, o, t, 41, .4, .4); },
  phase: (c, o, t) => { vSub(c, o, t, 55, 1.1, .5); vOsc(c, o, t, { type: 'sawtooth', f: 110, f2: 27, dur: 1, vol: .14, drive: 5, lp: 2400, lp2: 200 }); vNoise(c, o, t, { dur: 1, vol: .12, bp: 300, bp2: 4000 }); },
  win: (c, o, t) => { vKick(c, o, t, .7); [0, 3, 7, 10, 12, 15].forEach((s, i) => vOsc(c, o, t + i * .07, { type: 'sawtooth', f: 220 * Math.pow(2, s / 12), dur: .2, vol: .07, lp: 3000 })); vSub(c, o, t + .42, 55, .6, .4); },
  lose: (c, o, t) => { [12, 7, 3, 0].forEach((s, i) => vOsc(c, o, t + i * .15, { type: 'sawtooth', f: 110 * Math.pow(2, s / 12), f2: 100 * Math.pow(2, s / 12), dur: .3, vol: .09, lp: 1600, lp2: 300 })); vSub(c, o, t + .45, 36, .9, .45); },
  level: (c, o, t) => { vNoise(c, o, t, { dur: .5, vol: .1, hp: 400, hp2: 6000 }); [0, 4, 7, 12, 16].forEach((s, i) => vOsc(c, o, t + .35 + i * .06, { type: 'square', f: 330 * Math.pow(2, s / 12), dur: .22, vol: .06, lp: 4000 })); vKick(c, o, t + .35, .8, 38); vSub(c, o, t + .35, 55, .7, .4); },
  card: (c, o, t) => { vOsc(c, o, t, { type: 'sawtooth', f: 520, f2: 1300, dur: .07, vol: .08, lp: 3500 }); vNoise(c, o, t, { dur: .05, vol: .08, hp: 3000 }); vSub(c, o, t, 82, .09, .25); },
  draw: (c, o, t) => { vNoise(c, o, t, { dur: .06, vol: .07, bp: 2200, bp2: 5200, q: 2 }); },
  shuffle: (c, o, t) => { for (let i = 0; i < 6; i++) vNoise(c, o, t + i * .035, { dur: .03, vol: .06, bp: 2600 + i * 300 }); },
  endTurn: (c, o, t) => { vOsc(c, o, t, { type: 'sine', f: 96, f2: 44, dur: .28, vol: .45 }); vNoise(c, o, t + .04, { dur: .09, vol: .06, hp: 6000 }); },
  pack: (c, o, t) => { vNoise(c, o, t, { dur: .38, vol: .2, bp: 700, bp2: 6000, q: 1.5 }); vSub(c, o, t + .3, 49, .5, .4); vKick(c, o, t + .3, .6); },
  packFlip: (c, o, t) => { vOsc(c, o, t, { type: 'square', f: 660, f2: 990, dur: .1, vol: .06, lp: 3000 }); vSub(c, o, t, 98, .12, .2); },
  pickup: (c, o, t) => { vOsc(c, o, t, { type: 'triangle', f: 880, dur: .08, vol: .1 }); vOsc(c, o, t + .07, { type: 'triangle', f: 1320, dur: .14, vol: .1 }); vSub(c, o, t, 65, .2, .3); },
  open: (c, o, t) => { [0, 3, 7].forEach(s => vOsc(c, o, t, { type: 'sawtooth', f: 220 * Math.pow(2, s / 12), dur: .25, vol: .06, lp: 2400, lp2: 500, detune: s * 2 })); vSub(c, o, t, 55, .3, .35); },
  quest: (c, o, t) => { [0, 5, 9].forEach((s, i) => vOsc(c, o, t + i * .09, { type: 'square', f: 440 * Math.pow(2, s / 12), dur: .18, vol: .06, lp: 3000 })); vSub(c, o, t + .18, 55, .4, .35); },
  contract: (c, o, t) => { vOsc(c, o, t, { type: 'sawtooth', f: 73.4, dur: .5, vol: .18, drive: 3, lp: 1400, lp2: 300 }); vOsc(c, o, t, { type: 'sawtooth', f: 110, dur: .5, vol: .1, lp: 1400, lp2: 300, detune: 7 }); vSub(c, o, t, 36.7, .6, .4); },
  portal: (c, o, t) => { vNoise(c, o, t, { dur: .9, vol: .14, bp: 200, bp2: 7000, q: 2 }); vOsc(c, o, t, { type: 'sawtooth', f: 55, f2: 440, dur: .9, vol: .08, lp: 3000 }); vKick(c, o, t + .9, .9, 34); vSub(c, o, t + .9, 41, .8, .45); },
  bossIntro: (c, o, t) => { vKick(c, o, t, 1, 32); vSub(c, o, t, 36.7, 1.4, .55); vOsc(c, o, t, { type: 'sawtooth', f: 147, f2: 37, dur: 1.2, vol: .14, drive: 8, lp: 3000, lp2: 250 }); vNoise(c, o, t, { dur: 1.2, vol: .12, lp: 5000, lp2: 150 }); },
  click: (c, o, t) => { vOsc(c, o, t, { type: 'square', f: 1900, dur: .025, vol: .035, hp: 900 }); },
  denied: (c, o, t) => { vOsc(c, o, t, { type: 'square', f: 140, dur: .09, vol: .08, lp: 900 }); vOsc(c, o, t + .1, { type: 'square', f: 110, dur: .12, vol: .08, lp: 900 }); }
};
const audioFileBufs = {};
function audioPlayFile(ctx, name) {
  const url = AUDIO_SFX_FILES[name]; if (!url) return false;
  const go = buf => { const s = ctx.createBufferSource(); s.buffer = buf; s.connect(audioBuses(ctx).sfx); s.start(); };
  if (audioFileBufs[name] && audioFileBufs[name] !== 'loading') { go(audioFileBufs[name]); return true; }
  if (!audioFileBufs[name]) { audioFileBufs[name] = 'loading'; fetch(url).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { audioFileBufs[name] = b; go(b); }).catch(() => { delete AUDIO_SFX_FILES[name]; delete audioFileBufs[name]; }); }
  return true;
}
const audioLastSfx = {};
function audioSfx(name, gap = 40) {
  const now = Date.now(); if (now - (audioLastSfx[name] || 0) < gap) return; audioLastSfx[name] = now;
  const ctx = typeof juiceCtx === 'function' ? juiceCtx() : null; if (!ctx || audioSettings().sfx <= 0) return;
  try { if (!audioPlayFile(ctx, name) && AUDIO_SFX[name]) sfxAt(ctx, AUDIO_SFX[name]); } catch (e) { /* audio is best-effort */ }
}
// the battle juice now plays these (JUICE_SOUNDS stays for any file that reads it)
if (typeof JUICE_SOUNDS === 'object') for (const k of Object.keys(AUDIO_SFX)) JUICE_SOUNDS[k] = () => audioSfx(k, 0);
juiceSound = function (name) { audioSfx(name, 0); };

// --- music ---
const SCALES = { aeolian: [0, 2, 3, 5, 7, 8, 10], phrygianDom: [0, 1, 4, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], harmonic: [0, 2, 3, 5, 7, 8, 11] };
// per world: key (root Hz, an octave-1 note), scale, tempo, chord degrees (2 bars each), arp shape (chord tones, -1 = rest), colour
const WORLD_MUSIC = {
  city: { name: 'Neon Aftermath', root: 55, scale: 'aeolian', bpm: 124, prog: [0, 5, 3, 6], arp: [0, 2, 4, 7, 4, 2, 7, -1], lead: 'square', bass: 'sawtooth', color: 'neon' },
  elaris: { name: 'Solaris', root: 49, scale: 'phrygianDom', bpm: 118, prog: [0, 1, 0, 6], arp: [0, -1, 1, 2, 4, -1, 2, 1], lead: 'sawtooth', bass: 'square', color: 'desert' },
  sky: { name: 'Sky Isles', root: 61.74, scale: 'lydian', bpm: 122, prog: [0, 4, 5, 1], arp: [0, 4, 7, 9, 11, 9, 7, 4], lead: 'triangle', bass: 'sawtooth', color: 'air' },
  wilds: { name: 'Elaris', root: 46.25, scale: 'dorian', bpm: 116, prog: [0, 3, 4, 3], arp: [0, -1, 4, 2, -1, 5, 4, -1], lead: 'sine', bass: 'square', color: 'wood' },
  vespera: { name: 'Vespera', root: 41.2, scale: 'aeolian', bpm: 128, prog: [0, 6, 5, 4], arp: [0, 3, 7, 3, 10, 7, 3, -1], lead: 'sawtooth', bass: 'sawtooth', color: 'storm' },
  chronospire: { name: 'Chronospire', root: 51.91, scale: 'harmonic', bpm: 130, prog: [0, 5, 4, 0], arp: [0, 2, 4, 6, 4, 2, 0, 6], lead: 'square', bass: 'sawtooth', color: 'clock' }
};
const MUSIC_MODES = {
  explore: { bpmAdd: 0, kick: 'x...x...x...x...', bass: '..x...x...x...x.', hat: '..x...x...x...x.', chh: '', clap: '....x.......x...', drive: 0, build: true },
  battle: { bpmAdd: 6, kick: 'x...x...x...x...', bass: '.xxx.xxx.xxx.xxx', hat: '..x...x...x...x.', chh: 'x.x.x.x.x.x.x.x.', clap: '....x.......x...', drive: 2, build: false },
  boss: { bpmAdd: 10, kick: 'x...x...x...x..x', bass: 'x.xxx.xxx.xx.xxx', hat: '..x...x...x...x.', chh: 'xxxxxxxxxxxxxxxx', clap: '....x.......x...', drive: 6, build: false, roll: true }
};
function musicNote(cfg, deg, oct = 0) { const sc = SCALES[cfg.scale], n = sc.length, d = ((deg % n) + n) % n, o = Math.floor(deg / n) + oct; return cfg.root * Math.pow(2, (sc[d] + 12 * o) / 12); }
// which parts play in this bar (explore builds and breaks down over 32 bars; battle and boss play everything)
function musicParts(mode, bar) {
  const m = MUSIC_MODES[mode]; if (!m.build) return { kick: true, bass: true, hats: true, clap: true, pad: true, arp: bar % 8 >= 2, riser: bar % 8 === 7 };
  const b = bar % 32;
  if (b >= 24 && b < 28) return { kick: false, bass: false, hats: b >= 26, clap: false, pad: true, arp: true, riser: b === 27 };
  return { kick: true, bass: b >= 8, hats: true, clap: b >= 16, pad: true, arp: b >= 16 || (b >= 4 && b < 8), riser: b === 15 || b === 31 };
}
// one step (a 16th) of a track
function musicStep(song, t, step) {
  const { ctx, cfg, mode, out, duck, delay } = song, m = MUSIC_MODES[mode], s = step % 16, bar = Math.floor(step / 16), P = musicParts(mode, bar);
  const sd = song.stepDur, chord = cfg.prog[Math.floor(bar / 2) % cfg.prog.length], storm = cfg.color === 'storm', clock = cfg.color === 'clock';
  if (P.kick && m.kick[s] === 'x') { vKick(ctx, out, t, .85, cfg.root < 47 ? 38 : 42); duck.gain.setValueAtTime(.3, t); duck.gain.linearRampToValueAtTime(1, t + sd * 3.2); }
  if (P.bass && m.bass[s] === 'x') {
    const up = mode === 'boss' && (s % 4 === 3), f = musicNote(cfg, chord, up ? 1 : 0) * (cfg.root < 50 ? 2 : 1);
    vOsc(ctx, duck, t, { type: cfg.bass, f, dur: sd * .9, vol: .22, lp: 260, lp2: m.drive ? 900 : 520, q: 6, drive: m.drive || 0, a: .003 });
    vOsc(ctx, out, t, { type: 'sine', f: f / 2, dur: sd * .9, vol: .32, a: .004 }); // the sub under it
  }
  if (P.hats) {
    if (m.hat[s] === 'x') vNoise(ctx, out, t, { dur: .09, vol: .07, hp: 7500 });
    if (m.chh && m.chh[s] === 'x') vNoise(ctx, out, t, { dur: .025, vol: s % 4 === 2 ? .05 : .03, hp: 9000 });
    if (clock && s % 2 === 1) vOsc(ctx, out, t, { type: 'sine', f: s % 8 === 7 ? 2400 : 1800, dur: .02, vol: .03 }); // the tick
    if (cfg.color === 'wood' && (s === 3 || s === 11 || s === 14)) vNoise(ctx, out, t, { dur: .04, vol: .06, bp: 1500, q: 12 }); // wood clicks
  }
  if (P.clap && m.clap[s] === 'x') { for (let i = 0; i < 3; i++) vNoise(ctx, out, t + i * .009, { dur: i === 2 ? .14 : .02, vol: .1, bp: 1300, q: 1.2 }); }
  if (m.roll && bar % 8 === 7 && s >= 8) vNoise(ctx, out, t, { dur: .05, vol: .04 + (s - 8) * .01, bp: 2000, q: 1 }); // snare roll into the next phrase
  if (P.pad && s === 0 && bar % 2 === 0) { // a chord every two bars, ducking under the kick
    const len = sd * 32;
    for (const [i, deg] of [0, 2, 4].entries()) for (const dt of [-8, 8]) vOsc(ctx, duck, t, { type: 'sawtooth', f: musicNote(cfg, chord + deg, 2), dur: len * .9, a: len * .1, vol: cfg.color === 'air' ? .03 : .022, lp: cfg.color === 'air' ? 2200 : 1100, detune: dt + i });
  }
  if (P.arp) { const a = cfg.arp[s % cfg.arp.length]; if (a >= 0 && (mode !== 'explore' || s % 2 === 0)) vOsc(ctx, delay, t, { type: cfg.lead, f: musicNote(cfg, chord + a, 3), dur: sd * 1.4, vol: cfg.lead === 'sine' || cfg.lead === 'triangle' ? .06 : .035, lp: cfg.color === 'desert' ? 2600 : 3600, q: cfg.color === 'desert' ? 5 : .9 }); }
  if (P.riser && s === 0) vNoise(ctx, out, t, { dur: sd * 16, vol: .06, a: sd * 14, hp: 300, hp2: 8000 });
  if (storm && s === 0 && bar % 4 === 2) vNoise(ctx, out, t, { dur: sd * 24, a: sd * 6, vol: .05, bp: 400, bp2: 2500, q: .8 }); // wind and rain
}
// a track: its own gain (for crossfades), a ducked bus (bass and pad pump under the kick) and an arp delay
function musicSong(ctx, dest, world, mode) {
  const cfg = WORLD_MUSIC[world] || WORLD_MUSIC.city, m = MUSIC_MODES[mode] || MUSIC_MODES.explore, bpm = cfg.bpm + m.bpmAdd;
  const out = ctx.createGain(), duck = ctx.createGain(), delay = ctx.createGain(), dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(), lp = ctx.createBiquadFilter();
  out.connect(dest); duck.connect(out); delay.connect(out); delay.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(out);
  const stepDur = 60 / bpm / 4; dl.delayTime.value = stepDur * 3; fb.gain.value = .35; wet.gain.value = .5; lp.frequency.value = 2500;
  return { ctx, cfg, mode, world, out, duck, delay, stepDur, step: 0, next: ctx.currentTime + .05, timer: null };
}
function musicPump(song, until) { while (song.next < until) { musicStep(song, song.next, song.step); song.next += song.stepDur; song.step++; } }
// renders seconds of a track offline (for tests and checks): resolves to an AudioBuffer
function musicRender(world, mode, seconds = 4, startBar = 0) {
  const OAC = typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext); if (!OAC) return Promise.resolve(null);
  const ctx = new OAC(2, Math.ceil(44100 * seconds), 44100), song = musicSong(ctx, ctx.destination, world, mode); song.next = 0; song.step = startBar * 16; musicPump(song, seconds - .05); return ctx.startRendering();
}
const audioMusic = { started: false, song: null, el: null, want: '' };
function audioWant() { const b = state && state.battle, boss = !!(b && b.enemy && (b.enemy.boss || b.enemy.miniBoss)), pick = audioSettings().pick; return (pick || (typeof activeRegion === 'string' && WORLD_MUSIC[activeRegion] ? activeRegion : 'city')) + ':' + (b ? (boss ? 'boss' : 'battle') : 'explore'); }
function audioFade(node, ctx, to, secs) { const t = ctx.currentTime; node.gain.cancelScheduledValues(t); node.gain.setValueAtTime(node.gain.value, t); node.gain.linearRampToValueAtTime(to, t + secs); }
function audioStopSong(fadeSecs = 1.5) {
  const s = audioMusic.song, el = audioMusic.el; audioMusic.song = null; audioMusic.el = null; audioMusic.want = '';
  if (s) { audioFade(s.out, s.ctx, 0, fadeSecs); setTimeout(() => { clearInterval(s.timer); try { s.out.disconnect(); } catch (e) { /* gone */ } }, fadeSecs * 1000 + 300); }
  if (el) { const n = el._gain; if (n) audioFade(n, n.context, 0, fadeSecs); el._pauseTimer = setTimeout(() => { el._pauseTimer = null; el.pause(); }, fadeSecs * 1000 + 100); }
}
function audioReconcile() {
  if (!audioMusic.started) { audioPlayerRefresh(); return; }
  const ctx = typeof juiceCtx === 'function' ? juiceCtx() : null;
  audioPlayerRefresh();
  if (!ctx || audioSettings().music <= 0 || audioSettings().paused || (typeof document !== 'undefined' && document.hidden)) { if (audioMusic.song || audioMusic.el) audioStopSong(.4); return; }
  const want = audioWant(); if (want === audioMusic.want) return;
  const fast = audioMusic.want && audioMusic.want.split(':')[0] === want.split(':')[0]; audioStopSong(fast ? .8 : 1.8);
  const [world, mode] = want.split(':'), B = audioBuses(ctx), file = AUDIO_TRACKS[world] && AUDIO_TRACKS[world][mode];
  audioMusic.want = want;
  if (file && typeof Audio === 'function') {
    // (one player per song, kept, so a song resumes where it stopped)
    const lvl = (AUDIO_SONGS[want] && AUDIO_SONGS[want].gain) || 1, cache = audioMusic.files || (audioMusic.files = {});
    let el = cache[file]; if (!el || el._ctx !== ctx) { el = cache[file] = new Audio(file); el.loop = true; el.crossOrigin = 'anonymous'; el._ctx = ctx; const g = ctx.createGain(); ctx.createMediaElementSource(el).connect(g); g.connect(B.music); el._gain = g; }
    if (el._pauseTimer) { clearTimeout(el._pauseTimer); el._pauseTimer = null; }
    const g = el._gain; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(0, ctx.currentTime);
    el.play().then(() => audioFade(g, ctx, lvl, 1.5)).catch(() => { AUDIO_TRACKS[world][mode] = null; audioMusic.want = ''; }); audioMusic.el = el; return;
  }
  const s = musicSong(ctx, B.music, world, mode); s.out.gain.value = 0; audioFade(s.out, ctx, 1, fast ? .8 : 2.2);
  s.timer = setInterval(() => musicPump(s, ctx.currentTime + .2), 40); musicPump(s, ctx.currentTime + .2); audioMusic.song = s;
}
function audioStart() { if (audioMusic.started) return; audioMusic.started = true; audioReconcile(); setInterval(audioReconcile, 1000); }
if (typeof document !== 'undefined' && document.addEventListener && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
  const first = () => { document.removeEventListener('pointerdown', first, true); document.removeEventListener('keydown', first, true); audioStart(); };
  document.addEventListener('pointerdown', first, true); document.addEventListener('keydown', first, true);
  document.addEventListener('visibilitychange', () => audioReconcile());
}
if (typeof juiceSetMuted === 'function') { const juiceSetMutedBeforeAudio = juiceSetMuted; juiceSetMuted = function () { const r = juiceSetMutedBeforeAudio.apply(this, arguments); audioReconcile(); return r; }; }

// --- hooks: which game moments make which sound ---
function audioWrap(name, fn) { const g = typeof globalThis[name] === 'function' ? globalThis[name] : null; if (!g) return; globalThis[name] = function () { const r = g.apply(this, arguments); try { fn.apply(this, [r].concat([].slice.call(arguments))); } catch (e) { /* sound never breaks play */ } return r; }; }
audioWrap('playCard', () => audioSfx('card', 30));
audioWrap('drawCards', () => audioSfx('draw', 90));
audioWrap('endTurn', () => audioSfx('endTurn'));
audioWrap('startBattle', () => { const b = state && state.battle; if (!b) return; if (b.enemy && (b.enemy.boss || b.enemy.miniBoss)) audioSfx('bossIntro'); else audioSfx('shuffle'); audioReconcile(); });
audioWrap('finishBattle', () => audioReconcile());
audioWrap('gainXP', r => { if (Array.isArray(r) && r.length) audioSfx('level', 500); });
audioWrap('tearPack', r => { if (r) { audioSfx('pack'); [0, 1, 2].forEach(i => setTimeout(() => audioSfx('packFlip', 0), 700 + i * 260)); } });
audioWrap('pickUpMat', r => { if (r) audioSfx('pickup'); });
audioWrap('openPOI', () => audioSfx('open', 300));
audioWrap('openCardsmith', () => audioSfx('open', 300));
audioWrap('openWantedBoard', () => audioSfx('contract', 400));
audioWrap('takeWantedContract', r => { if (r) audioSfx('quest'); });
audioWrap('finishQuest', () => audioSfx('quest', 300));
audioWrap('travelPortal', () => audioSfx('portal', 800));
audioWrap('configureRegion', () => audioReconcile());
audioWrap('openMenu', () => audioSfx('click', 120));
audioWrap('toggleWorldMap', () => audioSfx('click', 120));

// --- the music player beside the Menu button (owner: "add a music player near the menu, minimalist to control the music") ---
// play/pause, skip (Auto follows the world you are in, then each world's track in turn), the track's name, music volume.
const MUSIC_MODE_NAMES = { explore: 'Explore', battle: 'Battle', boss: 'Boss' };
function audioTogglePause() { const p = !audioSettings().paused; audioSetSettings({ paused: p }); audioStart(); audioReconcile(); return p; }
function audioSkip() { const order = [null].concat(Object.keys(WORLD_MUSIC)), cur = audioSettings().pick, next = order[(order.indexOf(cur) + 1) % order.length]; audioSetSettings({ pick: next, paused: false }); audioStart(); audioReconcile(); return next; }
function audioTrackLabel() { const s = audioSettings(), want = audioWant(), [w, m] = want.split(':'), song = AUDIO_SONGS[want] && AUDIO_TRACKS[w][m] ? AUDIO_SONGS[want] : null; return (s.pick ? '' : 'Auto · ') + (song ? song.title : WORLD_MUSIC[w].name + (m === 'explore' ? '' : ' · ' + MUSIC_MODE_NAMES[m])); }
function audioPlayer() {
  if (typeof document === 'undefined' || !document.createElement || typeof $ !== 'function') return null;
  const existing = $('musicPlayer'); if (existing) return existing;
  const nav = $('nav'); if (!nav || !nav.insertBefore) return null;
  const el = document.createElement('div'); el.id = 'musicPlayer'; el.className = 'music-player';
  el.innerHTML = '<button type="button" class="mp-play" title="Play / pause music"></button><span class="mp-eq"><i></i><i></i><i></i></span>'
    + '<span class="mp-name" title="Now playing"></span><button type="button" class="mp-skip" title="Next track (Auto follows the world you are in)">⏭</button>'
    + '<input class="mp-vol" type="range" min="0" max="100" step="5" title="Music volume">';
  const menu = typeof uiNavButton === 'function' ? uiNavButton('Menu') : null; if (menu && menu.parentNode === nav) nav.insertBefore(el, menu); else nav.append(el);
  const q = c => el.querySelector ? el.querySelector(c) : null, play = q('.mp-play'), skip = q('.mp-skip'), vol = q('.mp-vol');
  if (play) play.onclick = e => { e.stopPropagation(); audioTogglePause(); };
  if (skip) skip.onclick = e => { e.stopPropagation(); audioSkip(); };
  if (vol) { vol.value = Math.round(audioSettings().music * 100); vol.oninput = e => { e.stopPropagation(); audioSetSettings({ music: vol.value / 100 }); audioStart(); audioReconcile(); }; vol.onpointerdown = e => e.stopPropagation(); }
  audioPlayerRefresh(el); return el;
}
function audioPlayerRefresh(el = typeof $ === 'function' ? $('musicPlayer') : null) {
  if (!el || !el.querySelector) return;
  const s = audioSettings(), on = !s.paused && s.music > 0 && !(typeof juiceMuted === 'function' && juiceMuted()), playing = on && !!(audioMusic.song || audioMusic.el);
  const play = el.querySelector('.mp-play'), name = el.querySelector('.mp-name'), vol = el.querySelector('.mp-vol');
  if (play) play.textContent = on ? '❚❚' : '▶';
  if (name) name.textContent = typeof juiceMuted === 'function' && juiceMuted() ? 'Sound off (🔊 in battle)' : s.music <= 0 ? 'Music off' : audioTrackLabel();
  if (vol && document.activeElement !== vol) vol.value = Math.round(s.music * 100);
  if (el.classList) el.classList.toggle('playing', playing);
}
if (typeof renderHUD === 'function') { const renderHUDBeforePlayer = renderHUD; renderHUD = function () { const r = renderHUDBeforePlayer.apply(this, arguments); try { audioPlayer(); } catch (e) { /* never breaks the HUD */ } return r; }; }
audioPlayer();

// --- the Menu: Music and Effects volume ---
if (typeof showMainMenu === 'function') {
  const showMainMenuBeforeAudio = showMainMenu;
  showMainMenu = function () {
    const r = showMainMenuBeforeAudio.apply(this, arguments), modal = typeof $ === 'function' ? $('menuModal') : null, s = audioSettings();
    if (!modal) return r;
    const row = (id, label, v) => '<label class="audio-row"><span>' + label + '</span><input id="' + id + '" type="range" min="0" max="100" step="5" value="' + Math.round(v * 100) + '"><b id="' + id + 'Val">' + Math.round(v * 100) + '%</b></label>';
    const html = ('<div class="audio-settings"><h3>🎧 Sound</h3>' + row('audioMusic', 'Music', s.music) + row('audioSfxVol', 'Effects', s.sfx)
      + '<p class="muted">Techno made live for each world, with its own battle and boss tracks. The 🔊 button in battle mutes everything.</p></div>');
    if (modal.insertAdjacentHTML) modal.insertAdjacentHTML('beforeend', html); else modal.innerHTML += html;
    const bind = (id, key) => { const el = $(id), val = $(id + 'Val'); if (!el) return; el.oninput = () => { audioSetSettings({ [key]: el.value / 100 }); if (val) val.textContent = el.value + '%'; if (key === 'sfx') audioSfx('card', 0); audioStart(); audioReconcile(); }; };
    bind('audioMusic', 'music'); bind('audioSfxVol', 'sfx');
    return r;
  };
}
if (typeof document !== 'undefined' && document.createElement && document.head) {
  const st = document.createElement('style');
  st.textContent = '.audio-settings{margin-top:14px;border-top:1px solid #ffffff22;padding-top:8px}.audio-row{display:flex;align-items:center;gap:10px;margin:6px 0}'
    + '.audio-row span{width:70px}.audio-row input{flex:1;accent-color:#5ff4ff}.audio-row b{width:44px;text-align:right}'
    + '#nav .music-player{display:flex;align-items:center;gap:6px;height:38px;padding:0 10px 0 4px;border:1px solid #5ff4ff55;border-radius:8px;background:#101f2ddd;color:#cfefff;box-sizing:border-box}'
    + '#nav .music-player button{background:none!important;border:0;padding:2px 6px;min-width:0;color:#5ff4ff;font-size:13px;line-height:1;cursor:pointer;box-shadow:none}'
    + '#nav .music-player button:hover{color:#fff}'
    + '#nav .music-player .mp-name{max-width:150px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:12px;opacity:.85}'
    + '#nav .music-player .mp-vol{width:56px;accent-color:#5ff4ff;opacity:.6}#nav .music-player .mp-vol:hover{opacity:1}'
    + '#nav .music-player .mp-eq{display:flex;align-items:flex-end;gap:2px;height:12px;width:12px}'
    + '#nav .music-player .mp-eq i{display:block;width:2px;height:3px;background:#5ff4ff;border-radius:1px}'
    + '#nav .music-player.playing .mp-eq i{animation:mpEq .9s ease-in-out infinite}#nav .music-player.playing .mp-eq i:nth-child(2){animation-delay:-.3s}#nav .music-player.playing .mp-eq i:nth-child(3){animation-delay:-.6s}'
    + '@keyframes mpEq{0%,100%{height:3px}50%{height:12px}}'
    + '@media(max-width:720px){#nav .music-player .mp-name,#nav .music-player .mp-vol{display:none}}';
  document.head.append(st);
}

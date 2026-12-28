'use strict';
// Round 896: the techno music and effects (assets/audio.js). The harness has no AudioContext, so a stand-in counts what the
// sequencer schedules; tests/audio-render.cjs renders the real sound in the browser.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  // a stand-in AudioContext that counts oscillator starts by frequency band
  const P = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = x => Object.assign({ connect() {}, disconnect() {}, gain: P(), frequency: P(), Q: P(), detune: P(), delayTime: P() }, x);
  const log = { osc: [], noise: 0 };
  const ctx = { currentTime: 0, sampleRate: 8000, destination: node(),
    createGain: () => node(), createBiquadFilter: () => node(), createDelay: () => node(), createWaveShaper: () => node(), createDynamicsCompressor: () => node({ threshold: P(), knee: P(), ratio: P(), attack: P(), release: P() }),
    createBuffer: (c, n) => ({ sampleRate: 8000, getChannelData: () => new Float32Array(n) }),
    createOscillator() { const f = P(); return node({ frequency: { ...f, setValueAtTime(v) { this.value = v; } }, start() { log.osc.push(this.frequency.value); }, stop() {} }); },
    createBufferSource: () => node({ start() { log.noise++; }, stop() {} }) };
  o.worlds = Object.keys(WORLD_MUSIC).sort(); o.modes = Object.keys(MUSIC_MODES).sort();
  o.patterns = Object.values(MUSIC_MODES).every(m => ['kick', 'bass', 'hat', 'clap'].every(k => m[k].length === 16) && (!m.chh || m.chh.length === 16));
  o.keys = Object.values(WORLD_MUSIC).every(c => SCALES[c.scale] && c.root > 30 && c.root < 70 && c.bpm >= 110 && c.bpm <= 135);
  o.bpms = new Set(Object.values(WORLD_MUSIC).map(c => c.bpm + ':' + c.scale)).size;
  // 32 bars of each mode in the city: kicks every beat, a sub under the bass, and the explore build/breakdown
  for (const m of ['explore', 'battle', 'boss']) { log.osc = []; log.noise = 0; const s = musicSong(ctx, ctx.destination, 'city', m); s.next = 0; musicPump(s, s.stepDur * 16 * 32 - 1e-6);
    o[m] = { kicks: log.osc.filter(f => f === 165).length, subs: log.osc.filter(f => f < 60 && f > 20).length, noise: log.noise }; }
  o.breakdown = [24, 25, 26, 27].every(b => !musicParts('explore', b).kick) && musicParts('explore', 28).kick && !musicParts('explore', 0).bass && musicParts('explore', 8).bass;
  // effects: every one schedules sound and none throws
  o.sfx = Object.keys(AUDIO_SFX).filter(k => { log.osc = []; log.noise = 0; AUDIO_SFX[k](ctx, node(), 0); return log.osc.length + log.noise === 0; });
  o.sfxCount = Object.keys(AUDIO_SFX).length;
  o.songs = Object.entries(AUDIO_SONGS).map(([k, v]) => [k, v.file, AUDIO_TRACKS[k.split(':')[0]][k.split(':')[1]] === v.file, !!v.title]);
  o.juice = ['hit', 'bigHit', 'hurt', 'block', 'heal', 'crash', 'phase', 'win', 'lose', 'level'].every(k => AUDIO_SFX[k]);
  // settings clamp and persist
  o.set = audioSetSettings({ music: 2, sfx: -1 }); o.get = audioSettings(); audioSetSettings({ music: .5, sfx: .8 });
  // the game picks the track
  newGame(); configureRegion('vespera'); o.want = [audioWant()]; state.battle = { enemy: {} }; o.want.push(audioWant()); state.battle = { enemy: { miniBoss: true } }; o.want.push(audioWant()); state.battle = null;
  // hooks never break play (no AudioContext here)
  showMainMenu(); o.menu = document.getElementById('menuModal').innerHTML.includes('audioMusic'); closeMenu && closeMenu();
  return JSON.stringify(o); })()`));
assert.deepStrictEqual(r.worlds, ['chronospire', 'city', 'elaris', 'sky', 'vespera', 'wilds'], 'a track for every world');
assert.deepStrictEqual(r.modes, ['battle', 'boss', 'explore'], 'explore, battle and boss');
assert(r.patterns && r.keys, 'patterns are 16 steps; keys and tempos are techno'); assert.strictEqual(r.bpms, 6, 'each world its own tempo or scale');
assert(r.explore.kicks >= 100 && r.explore.kicks < 128, 'explore: four on the floor, minus a breakdown: ' + r.explore.kicks);
assert.strictEqual(r.battle.kicks, 128, 'battle: a kick on every beat'); assert(r.boss.kicks > 128, 'boss: extra kicks');
assert(r.battle.subs > 300 && r.boss.subs > 300, 'rolling sub bass in battle and boss: ' + [r.battle.subs, r.boss.subs]);
assert(r.boss.noise > r.explore.noise, 'boss drums busier'); assert(r.breakdown, 'explore builds and breaks down');
assert.deepStrictEqual(r.sfx, [], 'every effect makes sound'); assert(r.sfxCount >= 24 && r.juice, 'the battle sounds and the new ones');
assert.deepStrictEqual([r.set.music, r.set.sfx, r.get.music, r.get.sfx], [1, 0, 1, 0], 'volumes clamp and are remembered');
assert.deepStrictEqual(r.want, ['vespera:explore', 'vespera:battle', 'vespera:boss'], 'the track follows the world and the fight');
assert(r.menu, 'the Menu has the volume sliders');
const fs = require('fs');
assert.strictEqual(r.songs.filter(x => x[0].endsWith(':explore')).length, 6, 'every world explores to one of the owner\'s songs');
for (const [k, file, wired, titled] of r.songs) { assert(fs.existsSync(require('path').join(__dirname, '..', file)), k + ': ' + file + ' exists'); assert(wired && titled, k + ': plays as its track, with a title'); }
console.log('audio ok');

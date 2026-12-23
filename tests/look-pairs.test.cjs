'use strict';
// Round 784: pieces that overlap. ChatGPT drew the boots under the old khaki trouser hem, so worn with the Cyber Pants a strip
// of khaki showed between them. A look with "clash" is left off while a clashing look is worn and no pair is drawn; a look with
// "for" and "with" (that piece drawn on the hero already wearing "with") replaces "for" and is drawn right after "with";
// radiant copies pair as their plain looks.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
// Round 848: the real pair (ChatGPT's cyber-pants-booted) is set aside while the made-up one is tested, then checked itself.
const r = JSON.parse(run(`(() => { newGame(); ensureGear(); const out = {};
  const real = HERO_WEAR_LOOKS['cyber-pants-booted'], realR = Object.getOwnPropertyDescriptor(HERO_WEAR_LOOKS, 'cyber-pants-booted~radiant');
  out.realPair = !!real && real.for === 'cyber-pants' && real.with === 'cyber-boots';
  delete HERO_WEAR_LOOKS['cyber-pants-booted']; delete HERO_WEAR_LOOKS['cyber-pants-booted~radiant'];
  state.relics.push('mossweavePants', 'boots', 'neonVisor', 'mossweavePantsRadiant');
  equipGear('pants', 'mossweavePants'); out.pantsAlone = heroWearLooks().join('+');
  equipGear('boots', 'boots'); out.clash = heroWearLooks().join('+');
  equipGear('helmet', 'neonVisor'); out.clashHelm = heroWearLooks().join('+');
  HERO_WEAR_LOOKS['test-pants-booted'] = { slot: 'pants', items: ['mossweavePants'], for: 'cyber-pants', with: 'cyber-boots', overlay: 'x.png', v: 1 };
  Object.defineProperty(HERO_WEAR_LOOKS, 'test-pants-booted~radiant', { enumerable: false, configurable: true, value: { slot: 'pants', items: [], overlay: 'x.png', v: 1 } });
  out.paired = heroWearLooks().join('+');
  if (GEAR.mossweavePantsRadiant) { equipGear('pants', 'mossweavePantsRadiant'); out.radiant = heroWearLooks().join('+'); }
  equipGear('boots', null); out.noBoots = heroWearLooks().join('+');
  delete HERO_WEAR_LOOKS['test-pants-booted']; delete HERO_WEAR_LOOKS['test-pants-booted~radiant'];
  HERO_WEAR_LOOKS['cyber-pants-booted'] = real; if (realR) Object.defineProperty(HERO_WEAR_LOOKS, 'cyber-pants-booted~radiant', realR);
  equipGear('pants', 'mossweavePants'); equipGear('boots', 'boots'); out.real = heroWearLooks().join('+');
  out.artOk = !Object.values(HERO_WEAR_ART).some(m => Object.values(m).includes('test-pants-booted'));
  return JSON.stringify(out); })()`));
assert.ok(r.realPair, 'cyber-pants-booted pairs the Cyber Pants with the Cyber Boots');
assert.strictEqual(r.real, 'cyber-boots+cyber-pants-booted+neon-helm', 'worn together, ChatGPT\'s booted pants are drawn over the boots');
assert.strictEqual(r.pantsAlone, 'cyber-pants', 'the pants alone');
assert.strictEqual(r.clash, 'cyber-boots', 'pants and boots with no pair drawn: the boots only (no khaki strip)');
assert.strictEqual(r.clashHelm, 'cyber-boots+neon-helm');
assert.strictEqual(r.paired, 'cyber-boots+test-pants-booted+neon-helm', 'the pair is drawn right after the boots');
if (r.radiant !== undefined) assert.strictEqual(r.radiant, 'cyber-boots+test-pants-booted~radiant+neon-helm', 'radiant pants pair too');
assert.ok(r.noBoots.startsWith('cyber-pants~radiant') || r.noBoots.startsWith('cyber-pants'), r.noBoots);
assert.ok(r.artOk);
console.log('PASS: overlapping pieces: clash leaves the pants off over the boots until a pair is drawn; a pair replaces them after the boots', JSON.stringify(r));

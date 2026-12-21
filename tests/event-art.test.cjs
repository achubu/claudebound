'use strict';
// Round 314: each event can have its own painting (assets/items/poi/events/<id>.webp); the rest keep event.webp.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const fs = require('fs');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { newGame(); const o = {};
  configureRegion('city'); o.terminal = poiArt({ type: 'event', event: 'terminal' }); o.medic = poiArt({ type: 'event', event: 'medic' }); o.vending = poiArt({ type: 'event', event: 'vending' }); o.courier = poiArt({ type: 'event', event: 'courier' }); o.spring = poiArt({ type: 'event', event: 'spring' }); o.ranger = poiArt({ type: 'event', event: 'ranger' }); o.seedpod = poiArt({ type: 'event', event: 'seedpod' }); o.vines = poiArt({ type: 'event', event: 'vines' }); o.updraft = poiArt({ type: 'event', event: 'updraft' }); o.aerie = poiArt({ type: 'event', event: 'aerie' }); o.chimes = poiArt({ type: 'event', event: 'chimes' }); o.starwell = poiArt({ type: 'event', event: 'starwell' }); o.shelter = poiArt({ type: 'event', event: 'shelter' }); o.conduit = poiArt({ type: 'event', event: 'conduit' }); o.scavenger = poiArt({ type: 'event', event: 'scavenger' }); o.prism = poiArt({ type: 'event', event: 'prism' }); o.clockmaker = poiArt({ type: 'event', event: 'clockmaker' }); o.paradoxPool = poiArt({ type: 'event', event: 'paradoxPool' }); o.sandglass = poiArt({ type: 'event', event: 'sandglass' }); o.echoes = poiArt({ type: 'event', event: 'echoes' }); o.arcade = poiArt({ type: 'event', event: 'arcade' }); o.racer = poiArt({ type: 'event', event: 'racer' }); o.billboard = poiArt({ type: 'event', event: 'billboard' }); o.toll = poiArt({ type: 'event', event: 'toll' }); o.noArt = poiArt({ type: 'event', event: 'noSuchEvent' }); o.lore = poiArt({ type: 'lore' });
  configureRegion('wilds'); o.wildsTerminal = poiArt({ type: 'event', event: 'terminal' });
  configureRegion('elaris'); o.solSpring = poiArt({ type: 'event', event: 'spring' });
  configureRegion('city'); return JSON.stringify(o); })()`));
assert.strictEqual(r.terminal, 'events/terminal', 'the Abandoned Terminal uses its own painting');
assert.strictEqual(r.wildsTerminal, 'events/terminal', 'event art follows the event, not the world');
assert.strictEqual(r.medic, 'events/medic', 'Round 315: the Street Medic uses its painting');
assert.strictEqual(r.vending, 'events/vending', 'Round 316: the Busted Vending Machine uses its painting');
assert.strictEqual(r.courier, 'events/courier', 'Round 317: the Lost Courier uses its painting');
assert.strictEqual(r.spring, 'events/spring', 'Round 318: the Moonlit Spring uses its painting');
assert.strictEqual(r.solSpring, 'solf-event-spring', 'Solaris borrows the forest events, with its own paintings (Round 821)');
assert.strictEqual(r.ranger, 'events/ranger', 'Round 319: the Wounded Ranger uses her painting');
assert.strictEqual(r.seedpod, 'events/seedpod', 'Round 320: the Glowing Seedpod uses its painting');
assert.strictEqual(r.vines, 'events/vines', 'Round 321: the Strangling Vines use their painting');
assert.strictEqual(r.updraft, 'events/updraft', 'Round 322: the Updraft Well uses its painting');
assert.strictEqual(r.aerie, 'events/aerie', 'Round 322: the Abandoned Aerie uses its painting');
assert.strictEqual(r.chimes, 'events/chimes', 'Round 323: the Singing Chimes use their painting');
assert.strictEqual(r.starwell, 'events/starwell', 'Round 324: the Starwell uses its painting');
assert.strictEqual(r.shelter, 'events/shelter', 'Round 325: the Storm Shelter uses its painting');
assert.strictEqual(r.conduit, 'events/conduit', 'Round 327: the Humming Conduit uses its painting');
assert.strictEqual(r.scavenger, 'events/scavenger', 'Round 328: the Glass Scavenger uses its painting');
assert.strictEqual(r.prism, 'events/prism', 'Round 329: the Echoing Prism uses its painting');
assert.strictEqual(r.clockmaker, 'events/clockmaker', 'Round 330: the Clockmaker\'s Bench uses its painting');
assert.strictEqual(r.paradoxPool, 'events/paradoxPool', 'Round 331: the Paradox Pool uses its painting');
assert.strictEqual(r.sandglass, 'events/sandglass', 'Round 332: the Giant Hourglass uses its painting');
assert.strictEqual(r.echoes, 'events/echoes', 'Round 333: the Echoing Corridor uses its painting');
assert.strictEqual(r.arcade, 'events/arcade', 'Round 336: the Arcade Cabinet uses its painting');
assert.strictEqual(r.racer, 'events/racer', 'Round 337: the Drone Racers use their painting');
assert.strictEqual(r.billboard, 'events/billboard', 'Round 338: the Glitched Billboard uses its painting');
assert.strictEqual(r.toll, 'events/toll', 'Round 339: the Gang Toll uses its painting');
assert.strictEqual(r.lore, 'terminal', 'the city lore terminal is unchanged');
const ids = JSON.parse(run('JSON.stringify(EVENT_ART)'));
const known = JSON.parse(run('JSON.stringify(Object.keys(EVENTS))'));
for (const id of ids) {
  assert(known.includes(id), id + ' is a real event');
  assert.strictEqual(fs.readFileSync('assets/items/poi/events/' + id + '.webp').toString('ascii', 0, 4), 'RIFF', id + ' is a WebP image');
}
assert.strictEqual(r.noArt, 'event', 'an event without a painting keeps the shared one');
console.log('event-art ok');
// Round 821: Solaris draws its own pictures for the four forest events it shares; Elaris keeps the forest's.
{ process.env.HARNESS_ONLY = '1'; const { run } = require('./expansion.test.cjs'); const fs = require('fs'), path = require('path');
  const got = run("const o = {}; for (const w of ['elaris', 'wilds']) { activeRegion = w; o[w] = ['spring','ranger','seedpod','vines'].map(e => poiArt({ type: 'event', event: e })); } activeRegion = 'city'; o");
  if (got.elaris.join() !== 'solf-event-spring,solf-event-ranger,solf-event-seedpod,solf-event-vines') throw new Error('Solaris event art ' + got.elaris);
  if (got.wilds.join() !== 'events/spring,events/ranger,events/seedpod,events/vines') throw new Error('Elaris event art ' + got.wilds);
  for (const n of got.elaris) if (!fs.existsSync(path.join(__dirname, '../assets/items/poi/' + n + '.webp'))) throw new Error('missing ' + n);
  console.log('PASS: Solaris has its own event pictures; Elaris keeps the forest ones.'); }
// Round 823: Solaris's vine event is a waist-high crate (54px, its own text); Elaris keeps its small satchel (34px).
{ process.env.HARNESS_ONLY = '1'; const { run } = require('./expansion.test.cjs');
  const got = run("const o2 = {}; for (const w of ['elaris', 'wilds']) { activeRegion = w; const p = { type: 'event', event: 'vines' }; o2[w] = [cityItemPx(p), EVENTS.vines.text(), EVENTS.vines.choices()[1].label]; } activeRegion = 'city'; o2");
  if (got.elaris[0] !== 54 || got.wilds[0] !== 34) throw new Error('vine event sizes ' + JSON.stringify(got));
  if (!/crate/.test(got.elaris[1]) || !/satchel/.test(got.wilds[1]) || /satchel/.test(got.elaris[2])) throw new Error('vine event text ' + JSON.stringify(got));
  console.log('PASS: Solaris vine crate 54px with its own text; Elaris satchel 34px.'); }

'use strict';
// Round 665: Patch, the Refuge's hacker, introduces Neon Aftermath, gives the first Hack cards and explains Hack.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {};
  newGame(); configureRegion('city'); state.mechGifts = {};
  const room = hackGuideRoom(); o.room = room; o.quiet = quietItemRooms(3); o.dist = regionDistance(room);
  o.alone = Object.keys(rooms).map(k => [k, roomObjects(k)]).filter(([k, l]) => l.some(x => x.src === 'guide')).map(([k, l]) => l.length);
  o.npcRooms = questNpcRooms(); o.objective = objective();
  const n = hackGuideItems(room)[0]; o.item = !!n; o.walk = !!n && walkable(room, n.x, n.y);
  const before = state.pool.length; openHackGuide(n); o.got = state.pool.slice(before).map(c => c.id); o.has = hackGuideHas();
  o.text = $('menuModal').innerHTML; closeMenu();
  const again = state.pool.length; openHackGuide(n); o.second = state.pool.length - again; o.text2 = $('menuModal').innerHTML; closeMenu();
  o.objective2 = objective();
  // talking to her by walking up to her
  newGame(); configureRegion('city'); state.mechGifts = {}; state.room = room; state.pos = { x: n.x, y: n.y + 30 }; checkWorldInteractions(); o.walked = hackGuideHas();
  return JSON.stringify(o); })()`));
assert(r.room && r.room === r.quiet[2], 'Patch stands in the third quiet room from the start (after the Wanted Board and the Vault)');
assert(r.dist <= 8, 'near the start (' + r.dist + ' rooms; interim, Round 857: the corridor is full, until objects are placed along the route)');
assert.deepStrictEqual(r.alone, [1], 'alone in her room, listed with every object');
assert(!r.npcRooms.includes(r.room), 'no quest giver shares her room');
assert(/Find Patch/.test(r.objective), 'the objective sends you to her first: ' + r.objective);
assert(r.item && r.walk, 'she stands on walkable ground');
assert.deepStrictEqual(r.got.sort(), ['ghostProtocol', 'packetSniff'], 'she gives Packet Sniff and Ghost Protocol');
assert(r.has, 'once');
assert(/Neon Aftermath/.test(r.text) && /Glitch/.test(r.text) && /crash/.test(r.text) && /Firewall/.test(r.text) && /collection/.test(r.text), 'she introduces the city and explains Hack');
assert.strictEqual((r.text.match(/class="guide-card"/g) || []).length, 2, 'Round 666: a small copy of each card she gives');
assert(/PACKET SNIFF|Packet Sniff/i.test(r.text) && /Ghost Protocol/i.test(r.text), 'the two cards are named on them');
assert(r.text.replace(/<[^>]+>/g, '').length < 900, 'a short talk (' + r.text.replace(/<[^>]+>/g, '').length + ' characters)');
assert.strictEqual(r.second, 0, 'a second talk gives nothing more');
assert(/Glitch/.test(r.text2), 'but explains Hack again');
assert(!/Find Patch/.test(r.objective2), 'the objective moves on');
assert(r.walked, 'walking up to her opens the talk');
console.log('PASS Patch: the city, the first Hack cards and how Hack works (room ' + r.room + ', ' + r.dist + ' rooms from the start)');
// her own picture is in place and drawn
{ const fs = require('fs'), path = require('path');
  assert(fs.existsSync(path.join(__dirname, '..', 'assets/characters/npcs/city/hacker.webp')), 'Patch has her own picture');
  assert(/npcs\/city\/hacker\.webp/.test(r.text), 'the talk shows it'); }

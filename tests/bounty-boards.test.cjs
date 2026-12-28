'use strict';
// Round 894 (owner: "only one per bounty board and have the board be near the target, there should be bounties in each world"):
// three rogues in every world, each with its own Wanted Board in a free room right next to its own room, holding one contract.
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const o = {}; Math.random = () => 0.99;
  newGame();
  for (const w of WORLD_ORDER) {
    configureRegion(w); state.region = w;
    const rogues = wantedRooms(), boards = bountyBoardRooms(), x = o[w] = {};
    x.rogues = rogues.length; x.boards = boards.filter(Boolean).length; x.list = wantedList().length;
    x.near = rogues.map((k, i) => bountyDistances(k, false)[boards[i]]);
    x.alone = boards.map(k => roomObjects(k).map(q => q.type).join('+'));
    x.items = boards.map((k, i) => { const it = bountyBoardItems(k); return it.length === 1 && it[0].index === i && it[0].world === w && walkable(k, it[0].x, it[0].y, 0); });
    x.start = boards.includes(regionStartRoom());
    // one contract per board
    openWantedBoard(w, 1); const html = document.getElementById('menuModal').innerHTML;
    x.oneRow = (html.match(/wanted-row/g) || []).length; x.names = wantedList().filter(q => html.includes(q.name)).map(q => q.id);
    x.before = rogues.map(k => roomSpawns(k).filter(s => wantedFor(s)).length);
    takeWantedContract(w, 1); x.marked = rogues.map(k => roomSpawns(k).filter(s => wantedFor(s)).length);
    x.questId = Object.keys(state.quests.taken).filter(id => id.startsWith(w + ':wanted:'));
  }
  // a fight outside the city: named, tougher, pays the world's scaled reward once
  configureRegion('vespera'); state.region = 'vespera';
  const k = wantedRooms()[1], s = roomSpawns(k).find(q => wantedFor(q)); state.room = k; state.playerLevel = enemyLevel(k);
  startBattle(s.uid); const b = state.battle; o.fightName = b.enemy.name; o.isWanted = b.wanted;
  const sh = state.shards; b.enemy.hp = 0; winBattle(); o.paid = state.shards - sh; o.caught = cityNights().caught.slice(); o.after = wantedFor(s);
  o.done = state.quests.done.includes('vespera:wanted:' + WANTED.vespera[1].id); state.battle = null;
  o.ids = new Set(Object.values(WANTED).flat().map(q => q.id)).size;
  return JSON.stringify(o); })()`));
for (const w of ['city', 'elaris', 'sky', 'wilds', 'vespera', 'chronospire']) {
  const x = r[w];
  assert.strictEqual(x.list, 3, w + ' has three rogues'); assert.strictEqual(x.rogues, 3, w + ': three rogue rooms'); assert.strictEqual(x.boards, 3, w + ': a board for each rogue');
  assert(x.near.every(d => d <= 1), w + ': every board stands next door to its rogue, or in its room: ' + x.near);
  assert(x.alone.every(t => t === 'wantedBoard'), w + ': each board alone in its room: ' + x.alone);
  assert(x.items.every(Boolean), w + ': each board stands where it can be reached, with its own rogue');
  assert(!x.start, w + ': no board in the first room');
  assert.strictEqual(x.oneRow, 1, w + ': a board shows one contract'); assert.deepStrictEqual(x.names, [x.names[0]], w + ': only its own rogue named: ' + x.names);
  assert.deepStrictEqual(x.before, [0, 0, 0], w + ': no rogue before its contract'); assert.deepStrictEqual(x.marked, [0, 1, 0], w + ': taking the contract brings out that rogue only');
  assert.strictEqual(x.questId.length, 1, w + ': the contract is a quest');
}
assert(/^☠ /.test(r.fightName) && r.isWanted, 'a rogue fights under its name in Vespera: ' + r.fightName);
assert(r.paid >= 120, 'Vespera\'s bounty pays three times the city\'s (40 x 3) on top of the fight: ' + r.paid); assert(r.after === null && r.done, 'brought in once, contract done');
assert.strictEqual(r.ids, 18, '18 rogues, no id twice');
console.log('bounty-boards ok');

'use strict';
// =====================================================================
// Round 613 (owner: "lets create NPC sprites that will be the new quest sources"; "implement what we have for now"; "no they
// should be seperate"; "rewards are seperate from NPCs, npcs only hold quests"): in a world with a drawn cast
// (assets/characters/npcs/<world>/, QUEST_NPC_WORLDS) its six quests come from six people who stand on their own, each alone in
// a quiet room near the start (no other object, boss or lock there, as Round 350's rule): a bounty hunter (hunt), a scout
// (first mini-boss), the world's leader (final boss), a veteran (elites), a tracker (one species) and a messenger (second
// mini-boss). They only hold quests. The shrines, campfires, caches and sealed doors keep their rewards and no longer give
// quests there. Worlds without a cast yet keep their quests on those objects.
// =====================================================================
const QUEST_NPC_ROLE = { hunt: 'bounty-hunter', mini: 'scout', boss: 'leader', elite: 'veteran', species: 'tracker', mini2: 'messenger' };
const QUEST_NPC_PX = 62; // on screen, about the hero's height
// Round 613 (owner: "they should each have a short story explaining why they need their quest completed"; "half funny half
// serious stories"): each person's story, told when you talk to them
const QUEST_NPC_WORLDS = {
  city: {
    names: { 'bounty-hunter': 'Bounty Hunter', scout: 'Scout', leader: 'Resistance Leader', veteran: 'Veteran', tracker: 'Tracker', messenger: 'Courier' },
    lines: {
      'bounty-hunter': 'Ten years I hunted the worst this grid ever made. Then the grid went dark, and now everything out there is the worst it ever made. My contracts don\'t pay in credits any more, they pay in sleep. Thin the streets out for me, and we both sleep tonight.',
      scout: 'I ran the rooftops for a living: messages, medicine, the odd stolen noodle cart. Last night something on the roofs ran me. It was big, it was patient, and it waved. Nobody waves. Bring it down before it learns my name.',
      leader: 'Everyone in the Refuge looks at me like I have a plan. I have a map, three good fighters and a kettle that works on Tuesdays. Whatever rules this dark is the plan. End it, and the city gets to have mornings again.',
      veteran: 'See this arm? Chrome. The original lost an argument with an elite enforcer, and so did my pride. The ones with the star don\'t fight like the rest: they learn you. Beat three of them and you\'ll understand why I flinch at bright lights.',
      tracker: 'My scanner pings the same breed over and over. They nest in the old transit lines, and every week the nests get bigger and the trains stay quieter. I\'m not cruel. I\'m just very, very outnumbered. Help me even the count.',
      messenger: 'I carry one parcel no one ever signs for. It\'s addressed to the second warden of this city, marked "urgent, final notice". I don\'t know what\'s inside. It ticks. Clear the warden out and I can finally mark it "delivered".' } },
  elaris: {
    names: { 'bounty-hunter': 'Desert Ranger', scout: 'Dune Runner', leader: 'Sun Priest', veteran: 'Veteran Guard', tracker: 'Beast Tracker', messenger: 'Caravan Runner' },
    lines: {
      'bounty-hunter': 'The temple pays me for every thief, raider and sand-beast I bring down. Business is too good. When a ranger runs out of wanted posters, the sands have gone wrong. Clear some of them out, and maybe I can retire to an oasis and argue with ducks.',
      scout: 'I mapped every dune between here and the old road. Then a dune moved. Dunes don\'t move like that; they don\'t have teeth either. Whatever guards that road ate my best map and my second-best sandal. Get them both back. The sandal is optional.',
      leader: 'For a thousand years the sun answered our prayers. Now something in the heart of Solaris prays louder, and the sun hesitates. I am old, my staff is heavy and my sermons are long. Bring it down, and I promise a short one.',
      veteran: 'I guarded the gate for thirty summers with this shield. Then the starred ones came: faster, meaner, and somehow always smug. Three of them broke my spear and my record. Beat three for me and I will tell everyone it was a team effort.',
      tracker: 'My falcon, Ashka, hunts one breed above all others. She is never wrong, she is never late, and she will not eat until they are dealt with. Neither, apparently, will I. Help us, before one of us starts on the other.',
      messenger: 'I carry a letter sealed in gold for the second guardian of the dunes: a peace offering from the old kings. Nobody knows if it is a peace offering. It is heavy and it hums. Defeat the guardian and I will read it to its remains, as is polite.' } },
  wilds: {
    names: { 'bounty-hunter': 'Forest Warden', scout: 'Elf Scout', leader: 'Druid Elder', veteran: 'Old Woodsman', tracker: 'Fox Tracker', messenger: 'Bird Messenger' },
    lines: {
      'bounty-hunter': 'The forest used to pay its own debts: a fox took a hen, a wolf took the fox, and everyone sulked politely. Now the beasts are wrong in the head and nobody\'s keeping count. Ten of them, and I\'ll carve your name on the warden\'s board. In a nice font.',
      scout: 'I can climb any tree in Elaris and hear a mouse change its mind at fifty paces. Yesterday something walked past me so quietly the birds forgot to sing. It has my horn now. Get it back, and bring the thing that took it down while you\'re there.',
      leader: 'I have tended these woods for three hundred winters. I have seen fires, floods and one very ambitious beaver. I have never seen the roots afraid. Something at the heart of Elaris is drinking the forest dry. End it, before the trees forget how to grow.',
      veteran: 'Forty years with this axe and I\'ve never lost to a tree. The starred ones, though, those I\'ve lost to twice, and my pride hasn\'t healed as well as my ribs. Beat three of them. Then tell me how, slowly, with drawings.',
      tracker: 'Ember here can smell one breed from a mile off, and lately she won\'t stop growling. They\'re eating the herbs I need for the village medicine, and the rabbits are getting cheeky about it. Hunt them down. Ember will supervise.',
      messenger: 'Pip carries the forest\'s messages and I carry Pip. We have one letter left: a summons for the second guardian, written by the druids, who are very formal about these things. Defeat it, so we can deliver it and finally take a holiday.' } },
  sky: {
    names: { 'bounty-hunter': 'Isle Marshal', scout: 'Glider Scout', leader: 'Sky Admiral', veteran: 'Deck Veteran', tracker: 'Cloud Tracker', messenger: 'Skyway Courier' },
    lines: {
      'bounty-hunter': 'Up here a wanted card used to mean a pickpocket on the glass deck. Now the cards fill themselves in, and the faces have too many teeth. Every isle that goes quiet is one more family packing to leave. Clear ten of them, and I\'ll stop printing new cards for a week.',
      scout: 'I fly the gaps between the isles: wind on the left, a very long fall on the right. Last week something rode the wind faster than me and tore a strip off my wing to keep. I\'d like the strip back. I\'d like the thing grounded more.',
      leader: 'I commanded a fleet once. Now I command a cane, a cape and a sky that won\'t stay where I put it. Something at the top of the isles is pulling them apart, one bridge at a time. Bring it down. I\'m too proud to lose the sky and too old to learn to fall.',
      veteran: 'Twenty years on the deck guard, and this shield has stopped everything thrown at it: bolts, storms, one very angry gull. The starred ones go through it like it\'s weather. Beat three of them. If you find out what they eat, tell me, so I can stop eating it.',
      tracker: 'This little one in the jar is the last of a breed that used to sing in the clouds. Now one other breed hunts them, out on every isle, and the clouds have gone very quiet. Thin them out for me. She\'s been watching the door, and she doesn\'t blink.',
      messenger: 'I carry the scrolls between the isles, and these boots carry me, mostly. This one is a recall order for the second guardian: polite, signed and three months late. It won\'t accept post. Beat it, so I can deliver this and finally walk somewhere.' } },
  chronospire: {
    names: { 'bounty-hunter': 'Clockwork Marshal', scout: 'Gear Apprentice', leader: 'Chronomancer', veteran: 'Brass Guard', tracker: 'Pendulum Engineer', messenger: 'Pneumatic Runner' },
    lines: {
      'bounty-hunter': 'My wanted cards tick. When they stop ticking, the outlaw is caught. Lately they tick faster, and the faces on them haven\'t been born yet. I don\'t know what that means and I don\'t like it. Take down ten of them, and let the cards rest.',
      scout: 'Cogsworth here is a wind-up bird; I built him myself, mostly from spare parts and spite. He flew past the first guardian\'s hall and came back running backwards. He hasn\'t been right since. Defeat it, so he can fly forwards again.',
      leader: 'I have kept the hours of this tower for longer than I care to count, and I have counted all of them. Something at its summit is eating time: whole afternoons, whole birthdays. End it, before the tower forgets what tomorrow was for.',
      veteran: 'This gear shield has turned every blade in the Spire. It turned the starred ones too, eventually, about an hour after they\'d already hit me. They fight a second ahead of you. Beat three of them, and teach me how to be early.',
      tracker: 'My pendulum swings toward wrong time, and lately it points at one breed so hard it nearly pulls my arm off. Each one I find has been here before, and will be again. Break their loop. I\'d like my arm to stay where it is.',
      messenger: 'Pneumatic post: in the tube, whoosh, delivered. Except this capsule, for the second guardian, keeps arriving before I send it. I\'ve delivered it nine times today and it\'s still in my hand. Defeat the guardian. I\'d like to go home before I left.' } },
  vespera: {
    names: { 'bounty-hunter': 'Harbour Hunter', scout: 'Lighthouse Lookout', leader: 'Storm Captain', veteran: 'Dock Guard', tracker: 'Tide Naturalist', messenger: 'Ferry Courier' },
    lines: {
      'bounty-hunter': 'This poster was dry when I nailed it up. Vespera has no dry. It also has no shortage of things that crawl out of the surf at night and take the fishing boats apart plank by plank. Ten of them, and the poster can finally come down. Soggy.',
      scout: 'I keep the lamp lit so the ships come home. Last night the storm lit it for me: green lightning, straight down the tower, and something big walked out of the flash. It took the north road. Stop it before it learns to climb.',
      leader: 'Thirty years I have read these storms like a chart. This one has no edges. Something at the heart of Vespera is calling the lightning, and the sea is listening. Bring it down, and I will sail again. Badly. I am out of practice.',
      veteran: 'This halberd catches lightning. That was a selling point, until the starred ones learned to throw it back. Three of them have sent me to the healer, and she has started charging double. Beat three for me, and save me a fortune.',
      tracker: 'The tide pools used to glow with a hundred kinds of life. Now one breed is eating its way through them all, and this jar holds one of the last of the old glowing ones. Thin them out. She keeps tapping the glass, and I have no answer for her.',
      messenger: 'The ferry runs in any weather, which is a lie we tell the tourists. This satchel holds a summons for the second guardian, and the ferry will not cross while it guards the strait. Defeat it, and I will deliver this, then lie down.' } },
};
function questNpcWorld(region = activeRegion) { return QUEST_NPC_WORLDS[region] || null; }
// their rooms (see Round 663 below): the quiet rooms after the ones Round 350 already gives the start-room objects (the city's Wanted
// Board and Afterlight Vault, another world's puzzle vault)
// Round 663 (owner: "when possible, the quest npc should be placed within 3 rooms of the quest objective"): a quest with a place to it
// (the first and second mini-bosses' rooms, the final boss's room, the rooms its species patrols) has its giver in the quiet room
// nearest that place, no more than QUEST_NPC_REACH rooms away and reachable from the start without passing a sealed door (so the
// final boss's giver stands on this side of its gate). The others (hunt, elite), and any with no quiet room that close, keep the
// quiet rooms nearest the start. Fixed for the journey (the quests' targets are the world's, not which are still standing).
const QUEST_NPC_REACH = 3, questNpcRoomCache = {};
function questNpcRooms() {
  if (!questNpcWorld() || typeof quietItemRooms !== 'function' || !state) return [];
  const ck = activeRegion + ':' + state.seed + ':' + Object.keys(rooms).length; if (questNpcRoomCache[ck]) return questNpcRoomCache[ck];
  const k = activeRegion === 'city' ? 3 /* (the Wanted Board, the Afterlight Vault and Patch, Round 665) */ : (typeof WORLD_RELAYS !== 'undefined' && WORLD_RELAYS[activeRegion] ? 1 : 0);
  const quiet = quietItemRooms(Object.keys(rooms).length).slice(k); if (quiet.length < QUEST_ORDER.length) return quiet.slice(0, QUEST_ORDER.length);
  const out = new Array(QUEST_ORDER.length).fill(null), used = new Set(), place = questNpcTargets();
  const exitsOf = key => Object.values(rooms[key].exits || {}).map(raw => ({ to: typeof raw === 'string' ? raw : raw && raw.to, locked: !!(raw && typeof raw === 'object' && raw.requires) })).filter(e => rooms[e.to]);
  const bfs = (from, open) => { const d = {}; let q = from.filter(x => rooms[x]); for (const x of q) d[x] = 0; for (let h = 0; h < q.length; h++) for (const e of exitsOf(q[h])) if ((!open || !e.locked) && !(e.to in d)) { d[e.to] = d[q[h]] + 1; q.push(e.to); } return d; };
  const start = Object.keys(rooms).find(isStartRoom), reach = bfs([start], true);
  for (let i = 0; i < QUEST_ORDER.length; i++) { const T = place[QUEST_ORDER[i]]; if (!T || !T.length) continue; const d = bfs(T, false);
    // (Round 857: with routed doors a boss's last rooms may all be taken; then the free quiet room nearest it, never one by the start)
    const pick = quiet.filter(r => !used.has(r) && r in reach && d[r] <= QUEST_NPC_REACH).sort((a, b) => d[a] - d[b] || quiet.indexOf(a) - quiet.indexOf(b))[0]
      || (typeof ROUTES !== 'undefined' && ROUTES[activeRegion] ? quiet.filter(r => !used.has(r) && r in reach && r in d).sort((a, b) => d[a] - d[b] || quiet.indexOf(a) - quiet.indexOf(b))[0] : null);
    if (pick) { out[i] = pick; used.add(pick); } }
  for (let i = 0; i < out.length; i++) if (!out[i]) { const r = quiet.find(x => !used.has(x)); out[i] = r; used.add(r); }
  return questNpcRoomCache[ck] = out;
}
// the rooms each quest is about, by kind (as quests.js picks its targets: the world's first and second mini-boss and its final boss,
// and the species its seed chose); hunt and elite count fights anywhere
function questNpcTargets() {
  const rk = t => Object.keys(rooms).filter(k => roomSpawns(k).some(s => s.type === t)), out = {};
  const B = typeof questBosses === 'function' ? questBosses() : { mini: [], boss: [] }, last = typeof WORLD_BOSS_ROOMS !== 'undefined' && WORLD_BOSS_ROOMS[activeRegion];
  if (B.mini[0]) out.mini = rk(B.mini[0]); if (B.mini[1]) out.mini2 = rk(B.mini[1]);
  out.boss = last && rooms[last[0]] ? [last[0]] : B.boss[0] ? rk(B.boss[0]) : [];
  if (typeof questSpeciesHere === 'function' && typeof enemyDropSpecies === 'function') { const here = questSpeciesHere(), sp = enemyDropSpecies(activeRegion).filter(t => here.has(t));
    if (sp.length) out.species = rk(sp[hashSeed(state.seed + activeRegion + ':species') % sp.length]); }
  return out;
}
const questNpcSpotCache = {};
// where one stands: open ground beside the streets that can be walked to, as every object (organicItemSpot, which the generated
// worlds hold to their rules: off the street, clear of every sprite and edge, reachable), away from the room's patrols
function questNpcSpot(key) {
  const spawns = roomSpawns(key).map(q => ({ x: q.x, y: q.y })), ok = q => q && walkable(key, q.x, q.y) && !(typeof cityItemOnStreet === 'function' && typeof genLive === 'function' && genLive() && cityItemOnStreet(key, q.x, q.y))
    && (typeof organicReachableAt !== 'function' || organicReachableAt(key, q));
  for (const gap of [110, 80, 50]) for (const [tx, ty] of [[560, 330], [240, 330], [560, 170], [240, 170], [640, 250], [160, 250], [400, 250]]) {
    const q = typeof organicItemSpot === 'function' ? organicItemSpot(key, tx, ty, spawns, gap) : null;
    if (ok(q) && spawns.every(a => Math.hypot(a.x - q.x, a.y - q.y) > gap)) return { x: q.x, y: q.y }; }
  return typeof relaySpot === 'function' ? relaySpot(key, 'npc', []) : { x: 400, y: 250 };
}
function questNpcItems(key = state && state.room) {
  const W = questNpcWorld(); if (!W || !state || !rooms[key]) return [];
  const i = questNpcRooms().indexOf(key); if (i < 0) return [];
  const kind = QUEST_ORDER[i], role = QUEST_NPC_ROLE[kind], ck = activeRegion + ':' + state.seed + ':' + key;
  let s = questNpcSpotCache[ck];
  if (!s) { s = questNpcSpot(key);
    // Round 631 (owner: a quest NPC drawn over a sprite): in a generated world, the same rule as every object (cityFixSpot): its
    // picture clear of every building, car, lamp, sign, piece of clutter, edge and object, and off the street
    let sure = true;
    if (typeof cityFixSpot === 'function' && typeof genLive === 'function' && genLive()) { const o = cityFixSpot(key, { x: s.x, y: s.y, type: 'npc', id: activeRegion + ':npc:' + key }); if (o) s = { x: o.x, y: o.y }; sure = !!(o && o.cityClear); }
    if (sure) questNpcSpotCache[ck] = s; } // (a spot not yet checked, as while a world is being set up, is worked out again next time)
  return [{ key, type: 'npc', kind, role, name: W.names[role], line: W.lines[role], id: activeRegion + ':npc:' + role, x: s.x, y: s.y }];
}
// the quests move to the people (questOffer reads questGivers by giver id)
if (typeof questGivers === 'function') { const questGiversBeforeNpc = questGivers;
  questGivers = function (region = activeRegion) { if (!questNpcWorld(region) || region !== activeRegion) return questGiversBeforeNpc.apply(this, arguments);
    const out = {}; for (const k of questNpcRooms()) for (const n of questNpcItems(k)) out[n.id] = n.kind; return out; }; }
function questGiverObjects() { if (!questNpcWorld()) return Object.values(worldPOIs()); return questNpcRooms().flatMap(k => questNpcItems(k)); }
// drawing: a person, never greyed out; on the Map screen too (its object pictures come from poiArt)
if (typeof poiArt === 'function') { const poiArtBeforeNpc = poiArt; poiArt = function (p) { return p && p.type === 'npc' ? '../../characters/npcs/' + activeRegion + '/' + p.role : poiArtBeforeNpc.apply(this, arguments); }; }
if (typeof poiDisplay === 'function') { const poiDisplayBeforeNpc = poiDisplay; poiDisplay = function (p) { return p && p.type === 'npc' ? { icon: '🗣', name: p.name } : poiDisplayBeforeNpc.apply(this, arguments); }; }
if (typeof poiUsed === 'function') { const poiUsedBeforeNpc = poiUsed; poiUsed = function (p) { return p && p.type === 'npc' ? false : poiUsedBeforeNpc.apply(this, arguments); }; }
if (typeof cityItemPx === 'function') { const cityItemPxBeforeNpc = cityItemPx; cityItemPx = function (p, kind) { return (kind || (p && p.type)) === 'npc' ? QUEST_NPC_PX : cityItemPxBeforeNpc.apply(this, arguments); }; }
const renderWorldBeforeNpc = renderWorld;
renderWorld = function () {
  const out = renderWorldBeforeNpc.apply(this, arguments);
  if (!state || state.battle || typeof document === 'undefined' || !document.createElement) return out;
  const world = $('world'); if (world && world.append) for (const n of questNpcItems()) world.append(poiNode(n));
  return out;
};
// talking to one
function openQuestNpc(n) {
  const q = typeof questOffer === 'function' ? questOffer(n) : null, id = activeRegion + ':' + n.kind;
  const taken = state.quests && state.quests.taken[id], done = state.quests && state.quests.done.includes(id);
  const status = q ? '<div class="quest-offer"><b>📜 Quest: ' + q.text + '</b><span>Reward: ' + questReward(q) + '</span></div>'
    : taken ? '<p class="muted">Your quest: ' + taken.text + ' (' + (taken.have || 0) + '/' + taken.need + ').</p>'
    : done ? '<p class="muted">"You did it. I won\'t forget."</p>' : '<p class="muted">"Nothing for you right now."</p>';
  const buttons = (q ? [{ id: 'npcQuest', label: '📜 Take quest', primary: true, onclick: () => { takeQuest(q); openQuestNpc(n); } }] : []).concat([{ id: 'npcBye', label: 'Goodbye', primary: !q, onclick: closeMenu }]);
  keys = {};
  openMenu('<div class="eyebrow">' + questWorldName().toUpperCase() + '</div><div class="npc-talk"><img src="assets/characters/npcs/' + activeRegion + '/' + n.role + '.webp" alt=""><div><h2>' + n.name + '</h2><p class="npc-line">' + n.line + '</p></div></div>'
    + status + '<div class="poi-actions">' + buttons.map(b => '<button id="' + b.id + '"' + (b.primary ? ' class="primary"' : '') + '>' + b.label + '</button>').join('') + '</div>');
  for (const b of buttons) { const el = $(b.id); if (el) el.onclick = b.onclick; }
}
if (typeof openPOI === 'function') { const openPOIBeforeNpc = openPOI; openPOI = function (p) { return p && p.type === 'npc' ? openQuestNpc(p) : openPOIBeforeNpc.apply(this, arguments); }; }
let questNpcArmed = null;
const checkWorldInteractionsBeforeNpc = checkWorldInteractions;
checkWorldInteractions = function () {
  checkWorldInteractionsBeforeNpc.apply(this, arguments);
  if (!state || state.battle || !$('menuOverlay').classList.contains('hidden')) return;
  const near = questNpcItems().find(n => nearObject(n, 'npc'));
  if (!near) { questNpcArmed = null; return; }
  if (questNpcArmed === near.id) return;
  if (typeof touchPassingBy === 'function' && touchPassingBy(near)) return; // only a tap on one opens it while passing (Round 184)
  questNpcArmed = near.id; openQuestNpc(near);
};
// a walkable pad round each (Round 275), for player movement only
if (typeof itemPadsFor === 'function') { const itemPadsForBeforeNpc = itemPadsFor;
  itemPadsFor = function (key) { const pads = itemPadsForBeforeNpc.apply(this, arguments);
    if (!pads.questNpcs) { for (const n of questNpcItems(key)) pads.push({ x: n.x, y: n.y, r: 40 + (typeof ITEM_PAD_EXTRA !== 'undefined' ? ITEM_PAD_EXTRA : 0) }); Object.defineProperty(pads, 'questNpcs', { value: true }); }
    return pads; }; }
if (typeof document !== 'undefined' && document.createElement && document.head) {
  const st = document.createElement('style');
  st.textContent = '#world#world#world .poi-node.poi-npc{width:' + QUEST_NPC_PX + 'px!important;height:' + QUEST_NPC_PX + 'px!important}'
    + '#world#world#world#world .poi-node.poi-npc .quest-mark{top:-22px!important}' // (Round 614, owner: "a few more pixels between the quest exclamation point and the npc"; other objects' marks sit at -16px)
    + '.npc-talk{display:flex;gap:14px;align-items:center;margin:6px 0 10px}.npc-talk{align-items:flex-start}.npc-talk img{height:140px;width:auto;flex:none}.npc-line{font-style:italic;color:#e8e2d0;line-height:1.45}';
  document.head.append(st);
}

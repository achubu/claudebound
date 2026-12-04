'use strict';
// =====================================================================
// Round 665 (owner: "add a quest NPC that introduces the character to neon city and also is the source of the first hack cards
// instead of getting them in battle, have the NPC explain how hack works"). Patch, the Afterlight Refuge's hacker, stands in the
// quiet room nearest the start after the Wanted Board and the Afterlight Vault (hackGuideRoom), with a quest mark until you have
// talked to her. The first talk tells you where you are and what to do, hands over Packet Sniff and Ghost Protocol (until Round
// 664 your first win gave them) and explains Hack; later talks repeat the explanation. Saves that already have the cards keep them.
// Her picture is the owner's (prompt: tools/art-refresh/quest-npc-prompts.md, "Patch"); HACK_GUIDE_STANDIN is only for a world
// without it.
// =====================================================================
const HACK_GUIDE = { role: 'hacker', name: 'Patch', title: 'Refuge Hacker' };
const HACK_GUIDE_STANDIN = 'scout'; // (the city cast's picture she borrows until her own, assets/characters/npcs/city/hacker.webp, is drawn)
const HACK_GUIDE_ART = true; // her own picture, assets/characters/npcs/city/hacker.webp (the owner's, keyed with tools/key_object.py)
function hackGuidePic() { return HACK_GUIDE_ART ? HACK_GUIDE.role : HACK_GUIDE_STANDIN; }
function hackGuideHas() { return !!(state && state.mechGifts && state.mechGifts.city); }
// her room: the third quiet room from the start (the first two hold the Wanted Board and the Afterlight Vault, Round 350)
function hackGuideRoom() { if (activeRegion !== 'city' || !state || typeof quietItemRooms !== 'function') return null; return quietItemRooms(3)[2] || null; }
const hackGuideSpotCache = {};
function hackGuideItems(key = state && state.room) {
  const room = hackGuideRoom(); if (!room || key !== room || !rooms[key]) return [];
  const ck = state.seed + ':' + key; let s = hackGuideSpotCache[ck];
  if (!s) { s = typeof questNpcSpot === 'function' ? questNpcSpot(key) : { x: 400, y: 250 }; let sure = true;
    if (typeof cityFixSpot === 'function' && typeof genLive === 'function' && genLive()) { const o = cityFixSpot(key, { x: s.x, y: s.y, type: 'npc', id: 'city:npc:' + HACK_GUIDE.role }); if (o) s = { x: o.x, y: o.y }; sure = !!(o && o.cityClear); }
    if (sure) hackGuideSpotCache[ck] = s; }
  return [{ key, type: 'npc', kind: 'guide', role: hackGuidePic(), name: HACK_GUIDE.name, id: 'city:npc:' + HACK_GUIDE.role, x: s.x, y: s.y }];
}
// what she says: the city first, then Hack
const HACK_GUIDE_HELLO = 'You\'re awake! Good. Half the Refuge bet you wouldn\'t be, and I need the credits. Welcome to Neon Aftermath: the city that '
  + 'switched off and forgot how to switch back on. The Afterlight Refuge is the last warm room in it. Out there the grid still runs, '
  + 'badly, and everything it ever built has gone feral. Wardens hold the districts, and the Thorn Warden holds the gate east. The '
  + 'people round the Refuge all want something done about it; the ones with a gold mark over them will tell you what.';
const HACK_GUIDE_GIFT = 'You fight with cards, so fight with these. Packet Sniff and Ghost Protocol: Hack cards. I wrote them myself, '
  + 'mostly at three in the morning, so don\'t read the comments. Everything out there runs on broken code, and broken code crashes.';
const HACK_GUIDE_AGAIN = 'Back for the lecture? I love the lecture. Nobody else lets me give it.';
function openHackGuide(n) {
  const m = typeof WORLD_MECHANICS === 'object' && WORLD_MECHANICS.city, first = !hackGuideHas();
  if (first && m) { state.mechGifts = state.mechGifts || {}; state.mechGifts.city = true;
    for (const id of m.gift) { const c = make(id); c.soulbound = false; state.pool.push(c); }
    state.tips = state.tips || {}; state.tips[m.key] = true; save(); }
  const cards = m ? m.gift.map(id => '<b>' + defs[id].name + '</b>').join(' and ') : '';
  const how = '<p class="npc-line">"Hack cards put <b>⌁ Glitch</b> on an enemy. Pile up enough and it <b>crashes</b>: it loses its next move. Each crash '
    + 'makes it a little more stubborn, so the next one takes one more Glitch. And watch for <b>🛡 Firewall</b>: it wipes the Glitch you\'ve built. Crash the '
    + 'big hitters right before they swing."</p>';
  keys = {};
  openMenu('<div class="eyebrow">NEON AFTERMATH · AFTERLIGHT REFUGE</div><div class="npc-talk"><img src="assets/characters/npcs/city/' + hackGuidePic() + '.webp" alt=""><div><h2>'
    + HACK_GUIDE.name + ' <small class="muted">' + HACK_GUIDE.title + '</small></h2><p class="npc-line">"' + (first ? HACK_GUIDE_HELLO : HACK_GUIDE_AGAIN) + '"</p>'
    + (first ? '<p class="npc-line">"' + HACK_GUIDE_GIFT + '"</p>' : '') + '</div></div>' + how
    + (m ? '<div class="menu-mech" style="--mc:' + m.color + '">' + mechanicGuideHTML(m) + '</div>' : '')
    + (first ? '<div class="quest-offer"><b>⌁ You got ' + cards + '.</b><span>They are in your collection: open <b>Deck</b> to add them.</span></div>' : '')
    + '<div class="poi-actions"><button id="guideOk" class="primary">' + (first ? 'Thanks, Patch' : 'Goodbye') + '</button></div>');
  const ok = $('guideOk'); if (ok) ok.onclick = () => { closeMenu(); renderWorld(); };
}
// talking to her: walking up, or tapping her (on the map or in the room)
if (typeof openQuestNpc === 'function') { const openQuestNpcBeforeGuide = openQuestNpc; openQuestNpc = function (n) { return n && n.kind === 'guide' ? openHackGuide(n) : openQuestNpcBeforeGuide.apply(this, arguments); }; }
let hackGuideArmed = null;
const checkWorldInteractionsBeforeGuide = checkWorldInteractions;
checkWorldInteractions = function () {
  checkWorldInteractionsBeforeGuide.apply(this, arguments);
  if (!state || state.battle || !$('menuOverlay').classList.contains('hidden')) return;
  const near = hackGuideItems().find(n => nearObject(n, 'npc'));
  if (!near) { hackGuideArmed = null; return; }
  if (hackGuideArmed === near.id) return;
  if (typeof touchPassingBy === 'function' && touchPassingBy(near)) return;
  hackGuideArmed = near.id; openHackGuide(near);
};
const renderWorldBeforeGuide = renderWorld;
renderWorld = function () {
  const out = renderWorldBeforeGuide.apply(this, arguments);
  if (!state || state.battle || typeof document === 'undefined' || !document.createElement) return out;
  const world = $('world'); if (world && world.append) for (const n of hackGuideItems()) { const node = poiNode(n);
    if (!hackGuideHas() && node.append && !node.querySelector('.quest-mark')) { const mk = document.createElement('span'); mk.className = 'quest-mark'; mk.innerHTML = typeof questMarkSVG === 'function' ? questMarkSVG() : '!'; node.append(mk); }
    world.append(node); }
  return out;
};
// a walkable pad round her (Round 275), as round the other quest people
if (typeof itemPadsFor === 'function') { const itemPadsForBeforeGuide = itemPadsFor;
  itemPadsFor = function (key) { const pads = itemPadsForBeforeGuide.apply(this, arguments);
    if (!pads.hackGuide) { for (const n of hackGuideItems(key)) pads.push({ x: n.x, y: n.y, r: 40 + (typeof ITEM_PAD_EXTRA !== 'undefined' ? ITEM_PAD_EXTRA : 0) }); Object.defineProperty(pads, 'hackGuide', { value: true }); }
    return pads; }; }
// the objective sends you to her first
const objectiveBeforeGuide = objective;
objective = function () {
  const room = !hackGuideHas() && hackGuideRoom();
  return room && rooms[room] ? 'Find Patch, the Refuge\'s hacker, in ' + rooms[room].name + ': she has your first Hack cards.' : objectiveBeforeGuide.apply(this, arguments);
};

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
// what she says: the city first, then Hack (Round 666, owner: "shorten patch's intro and show a small version of the two cards she gives
// you": a few short lines and the two cards at 60% size)
const HACK_GUIDE_HELLO = 'You\'re awake! Welcome to Neon Aftermath. The grid still runs out there, badly, and everything it built has gone feral. '
  + 'The Thorn Warden holds the gate east; folk with a gold mark have work for you.';
const HACK_GUIDE_GIFT = 'You fight with cards, so take these. I wrote them myself.';
const HACK_GUIDE_AGAIN = 'Back for the lecture? Nobody else lets me give it.';
function hackGuideCards(ids) {
  return '<div class="guide-cards">' + ids.map(id => '<div class="guide-card"><div class="card">' + cardHTML(make(id)) + '</div></div>').join('') + '</div>';
}
function openHackGuide(n) {
  const m = typeof WORLD_MECHANICS === 'object' && WORLD_MECHANICS.city, first = !hackGuideHas();
  if (first && m) { state.mechGifts = state.mechGifts || {}; state.mechGifts.city = true;
    for (const id of m.gift) { const c = make(id); c.soulbound = false; state.pool.push(c); }
    state.tips = state.tips || {}; state.tips[m.key] = true; save(); }
  const how = '<p class="npc-line">"Hack cards put <b>⌁ Glitch</b> on an enemy. Enough Glitch and it <b>crashes</b>, losing its next move; each crash '
    + 'takes one more. <b>🛡 Firewall</b> wipes it, so crash the big hitters right before they swing."</p>';
  keys = {};
  openMenu('<div class="eyebrow">NEON AFTERMATH · AFTERLIGHT REFUGE</div><div class="npc-talk"><img src="assets/characters/npcs/city/' + hackGuidePic() + '.webp" alt=""><div><h2>'
    + HACK_GUIDE.name + ' <small class="muted">' + HACK_GUIDE.title + '</small></h2><p class="npc-line">"' + (first ? HACK_GUIDE_HELLO + ' ' + HACK_GUIDE_GIFT : HACK_GUIDE_AGAIN) + '"</p>'
    + how + '</div></div>'
    + (m ? hackGuideCards(m.gift) : '')
    + (first ? '<p class="guide-note">They are in your <b>collection</b>: open <b>Deck</b> to add them.</p>' : '')
    + '<div class="poi-actions"><button id="guideOk" class="primary">' + (first ? 'Thanks, Patch' : 'Goodbye') + '</button></div>');
  const ok = $('guideOk'); if (ok) ok.onclick = () => { closeMenu(); renderWorld(); };
}
{ const st = typeof document !== 'undefined' && document.createElement && document.createElement('style');
  if (st && document.head) { st.textContent = '.guide-cards{display:flex;gap:12px;justify-content:center;margin:10px 0 4px}'
    + '.guide-card{flex:0 0 auto}.guide-card .card{zoom:.6;pointer-events:none}'
    + '.guide-note{text-align:center;margin:4px 0 8px;font-size:13px;color:#d8c9a0}';
    document.head.append(st); } }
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

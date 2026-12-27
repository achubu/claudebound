// Round 869 (owner): "Let's create card booster packs with booster pack art so it looks like you are opening a pack, these
// will be quest rewards for some quests, containing random cards from the world you're currently in and any previous ones";
// "clarify cards by power and rarity, the most powerful cards will need higher rarity scores and lower chance to get from
// booster packs".
//
// Power: cardPower(id) scores a card's level-0 numbers against its energy cost (CARD_POWER_WEIGHTS; Aether costs and
// Suspend delays count against it). A card's home world is the first world in WORLD_ORDER whose pack pool holds it, and its
// rarity is its power's rank among its home world's cards. Round 875 (owner): five rarities, "common, rare, super rare,
// ultimate rare, transcendent" (CARD_RARITY_SHARE: the weakest 40% common, then 28% rare, 18% super rare, 10% ultimate rare,
// the strongest 4% transcendent, at least one per world), so every world has its own commons and transcendents and later
// worlds' cards still hit harder. Counter cards (quest-planned) and boss gifts are super rare; any other card is common.
// The four rivets in each card's corners take its rarity's colour (.card.rarity-*).
//
// Packs: the hunt's partners, the elite and species quests (PACK_QUESTS), also pay one booster pack. A pack holds
// PACK_SIZE cards drawn from the pack pools of the world it was earned in and every world before it: each card rolls a
// rarity (PACK_ODDS), the last card at least rare, then a card of that rarity (the earning world's cards count twice).
// Counter cards never come from packs. An earned pack waits in state.packs and opens when the battle screen closes
// (packOpenNext): the pack shakes, its top tears off, the cards come out face down and turn over one by one. The cards
// join the collection the moment the pack is torn, so nothing is lost to a reload. Pack art per world is listed in
// PACK_ART (assets/items/packs/<world>.webp); a world without a picture gets the drawn foil wrapper.
const CARD_POWER_WEIGHTS = { damage: 1, block: 0.9, heal: 1.1, draw: 4, drawNext: 3, energy: 6, aether: 2, pitchAether: 1.2, poison: 1.6,
  burn: 1.5, heat: 2, hack: 2.5, stormcharge: 0.9, breach: 2, sear: 1.5, kindle: 1.5, bind: 1, cleanse: 3, siftDiscard: 1, accelerate: 6,
  discharge: 4, aetherCost: -1 };
// What a card's rules text adds that its numbers don't (read from rules(), so a new card with a known keyword is scored too).
const CARD_POWER_TEXT = [[/Exhaust\./, -2], [/Pierce/, 2], [/⛓ Chain/, 2], [/🌱 Grows/, 6], [/🪶 Tailwind/, 4], [/⤳ Follow-through/, 2.5],
  [/⚡ Amplify/, 3], [/Choose one/, 2], [/Disrupt/, 4], [/mirrored|reflect/, 6], [/strips all/, 3], [/Prevent the enemy's next affliction/, 2],
  [/⏳ Suspend/, 3], [/Ignores Barrier/, 1], [/Cleanse all/, 2], [/daze the enemy/, 2], [/double it|double an existing/, 2], [/Counter a charged/, 3]];
const CARD_POWER_FIXED = { bulwarkBash: 8 }; // (a card whose number is live in battle: its usual worth)
// A hand-set rarity wins over the score (owner's calls go here: { cardId: 'transcendent' }).
const CARD_RARITY_SET = {};
const CARD_RARITIES = ['common', 'rare', 'superRare', 'ultimateRare', 'transcendent'];
const RARITY_NAMES = { common: 'Common', rare: 'Rare', superRare: 'Super Rare', ultimateRare: 'Ultimate Rare', transcendent: 'Transcendent' };
const CARD_RARITY_SHARE = { common: 0.40, rare: 0.28, superRare: 0.18, ultimateRare: 0.10, transcendent: 0.04 };
const PACK_QUESTS = ['elite', 'species'], PACK_SIZE = 3;
const PACK_ODDS = { common: 0.55, rare: 0.27, superRare: 0.12, ultimateRare: 0.05, transcendent: 0.01 };
const PACK_ART = { city: 'assets/items/packs/city.webp', elaris: 'assets/items/packs/elaris.webp', sky: 'assets/items/packs/sky.webp', wilds: 'assets/items/packs/wilds.webp', vespera: 'assets/items/packs/vespera.webp', chronospire: 'assets/items/packs/chronospire.webp' };
const PACK_LOOK = {
  city: { name: 'Neon Aftermath', icon: '⌁', a: '#ff3fb4', b: '#21e6ff', c: '#1a0f2e' },
  elaris: { name: 'Solaris', icon: '☀', a: '#f6e7c1', b: '#2bd4c4', c: '#b8862f' },
  sky: { name: 'Sky Isles', icon: '🪶', a: '#e9f2ff', b: '#2f6bff', c: '#8fa6c8' },
  wilds: { name: 'Elaris', icon: '🌱', a: '#6fe08a', b: '#1fc9b5', c: '#173a2a' },
  vespera: { name: 'Vespera', icon: '⚡', a: '#8f7bff', b: '#3fd1ff', c: '#1b1840' },
  chronospire: { name: 'Chronospire', icon: '⏳', a: '#ffcf6a', b: '#c9822e', c: '#2a1c10' }
};

function cardPower(id) {
  if (Object.hasOwn(CARD_POWER_FIXED, id)) return CARD_POWER_FIXED[id] - 5 * ((defs[id] && stat(make(id)).cost) || 0);
  if (!defs[id]) return 0;
  const s = stat(make(id)); let v = 0;
  for (const [k, w] of Object.entries(CARD_POWER_WEIGHTS)) { const n = Number(s[k]) || 0; if (n) v += (k === 'damage' ? n * Math.max(1, Number(s.hits) || 1) : n) * w; }
  const text = typeof rules === 'function' ? String(rules(make(id))).replace(/<[^>]+>/g, '') : '';
  for (const [re, w] of CARD_POWER_TEXT) if (re.test(text)) v += w;
  return Math.round((v - 5 * (s.cost || 0)) * 10) / 10;
}
// Each world's pack pool: its loot and variety cards and its enemies' cards, no counter cards.
function packWorldPool(world) {
  const ids = new Set(typeof VARIETY_POOLS !== 'undefined' && VARIETY_POOLS[world] || []);
  if (typeof enemyDropSpecies === 'function') for (const sp of enemyDropSpecies(world)) { const c = enemyDropFor(sp); if (c) ids.add(c); }
  return [...ids].filter(id => defs[id] && !(typeof isCounterCard === 'function' && isCounterCard(id)));
}
let cardRarityCache = null;
function cardRarityTable() {
  if (cardRarityCache) return cardRarityCache;
  const home = {}, table = {};
  for (const w of WORLD_ORDER) for (const id of packWorldPool(w)) if (!home[id]) home[id] = w;
  for (const w of WORLD_ORDER) {
    const ids = Object.keys(home).filter(id => home[id] === w).sort((a, b) => cardPower(a) - cardPower(b) || (defs[a].cost || 0) - (defs[b].cost || 0) || (a < b ? -1 : 1));
    // from the top: each rarity takes its share of the strongest cards left (the top one at least one card)
    const n = ids.length, bands = []; let acc = 0;
    for (const k of CARD_RARITIES.slice(1).reverse()) { acc += k === 'transcendent' ? Math.max(1, Math.round(n * CARD_RARITY_SHARE[k])) : Math.round(n * CARD_RARITY_SHARE[k]); bands.push([acc, k]); }
    ids.forEach((id, i) => { const top = n - i, b = bands.find(([upTo]) => top <= upTo); table[id] = b ? b[1] : 'common'; });
  }
  cardRarityCache = { home, table }; return cardRarityCache;
}
function cardHomeWorld(id) { return cardRarityTable().home[id] || null; }
function cardRarity(id) {
  if (Object.hasOwn(CARD_RARITY_SET, id)) return CARD_RARITY_SET[id];
  const t = cardRarityTable().table[id]; if (t) return t;
  if (typeof isCounterCard === 'function' && isCounterCard(id)) return 'superRare';
  if (typeof DUEL_BOSSES !== 'undefined' && Object.values(DUEL_BOSSES).some(B => (B.gifts || []).includes(id))) return 'superRare';
  return 'common';
}

// --- packs ---
function packWorlds(world) { const i = WORLD_ORDER.indexOf(world); return i < 0 ? [WORLD_ORDER[0]] : WORLD_ORDER.slice(0, i + 1); }
function packRollRarity(r, floor = 'common') {
  let acc = 0, pick = 'transcendent';
  for (const k of CARD_RARITIES) { acc += PACK_ODDS[k]; if (r < acc) { pick = k; break; } }
  return CARD_RARITIES.indexOf(pick) < CARD_RARITIES.indexOf(floor) ? floor : pick;
}
// The card ids a pack earned in `world` holds (rand: a function giving 0..1).
function packContents(world, rand = Math.random) {
  const worlds = packWorlds(world), byR = Object.fromEntries(CARD_RARITIES.map(k => [k, []]));
  for (const w of worlds) for (const id of packWorldPool(w)) { if (cardHomeWorld(id) !== w) continue; const r = cardRarity(id); byR[r].push(id); if (w === world) byR[r].push(id); }
  const out = [];
  for (let i = 0; i < PACK_SIZE; i++) {
    let r = packRollRarity(rand(), i === PACK_SIZE - 1 ? 'rare' : 'common'), k = CARD_RARITIES.indexOf(r);
    while (k > 0 && !byR[CARD_RARITIES[k]].length) k--; // (a rarity with no card here falls to the next one down)
    const list = byR[CARD_RARITIES[k]]; if (!list.length) continue;
    out.push(list[Math.floor(rand() * list.length)]);
  }
  return out;
}
function earnPack(world) {
  state.packs = state.packs || []; state.packNext = (state.packNext || 0) + 1;
  state.packs.push({ uid: 'pack-' + state.packNext, world }); save();
}
// Tear the next pack: its cards join the collection now.
function tearPack() {
  if (!state.packs || !state.packs.length) return null;
  const p = state.packs.shift(), cards = packContents(p.world).map(id => { const c = make(id); c.soulbound = false; state.pool.push(c); return c; });
  save(); return { pack: p, cards };
}

// Quests: the elite and species quests also pay a pack.
if (typeof finishQuest === 'function') {
  const finishQuestBeforePacks = finishQuest;
  finishQuest = function (q, b) {
    const r = finishQuestBeforePacks.apply(this, arguments);
    if (q && PACK_QUESTS.includes(q.kind)) {
      earnPack(q.world || activeRegion);
      const line = '🎴 Booster pack earned (' + PACK_SIZE + ' cards). It opens when you leave this screen.';
      if (b && Array.isArray(b.special)) b.special.push(line); else { toast('🎴 Booster pack earned!'); if (!state.battle) setTimeout(packOpenNext, 50); }
    }
    return r;
  };
}
if (typeof questReward === 'function') {
  const questRewardBeforePacks = questReward;
  questReward = function (q) { const t = questRewardBeforePacks.apply(this, arguments); return q && PACK_QUESTS.includes(q.kind) && !q.rewardText ? t + ' and a 🎴 booster pack' : t; };
}
if (typeof finishBattle === 'function') {
  const finishBattleBeforePacks = finishBattle;
  finishBattle = function () { const r = finishBattleBeforePacks.apply(this, arguments); if (state && state.packs && state.packs.length && !state.battle) setTimeout(packOpenNext, 50); return r; };
}

// Rarity on the card face.
if (typeof cardElement === 'function') {
  const cardElementBeforeRarity = cardElement;
  cardElement = function (c) {
    const w = cardElementBeforeRarity.apply(this, arguments), b = w && w.querySelector && w.querySelector('.card'), id = c && (owned(c.uid) || c).id;
    if (b && id) { const r = cardRarity(id); b.classList.add('rarity-' + r); b.dataset.rarity = r; b.title = RARITY_NAMES[r]; }
    return w;
  };
}

// --- the opening ---
function packArtHTML(world) {
  const L = PACK_LOOK[world] || PACK_LOOK.city;
  const pic = PACK_ART[world], words = '<span class="pack-world">' + L.name + '</span><span class="pack-count">BOOSTER · ' + PACK_SIZE + ' CARDS</span>';
  if (pic) return ''; // (owner, Round 872: the picture as drawn, no crimps or lettering; it is set on the pack itself)
  return '<span class="pack-foil"></span><span class="pack-logo">AETHERCEDE</span><span class="pack-emblem">' + L.icon + '</span>' + words;
}
function packOpenNext() {
  if (typeof document === 'undefined' || !document.createElement || !state || !state.packs || !state.packs.length || state.battle) return;
  if (document.getElementById('packOverlay')) return;
  const p = state.packs[0], L = PACK_LOOK[p.world] || PACK_LOOK.city, o = document.createElement('div');
  o.id = 'packOverlay'; o.className = 'pack-overlay';
  o.style.setProperty('--pa', L.a); o.style.setProperty('--pb', L.b); o.style.setProperty('--pc', L.c);
  o.innerHTML = '<div class="pack-stage"><div class="pack-title">🎴 Booster pack · ' + L.name + '</div>'
    + (PACK_ART[p.world] ? '<button class="pack pack-drawn" style="--pic:url(' + PACK_ART[p.world] + ')" aria-label="Open the booster pack"><span class="pack-top"></span><span class="pack-body"></span></button>'
      : '<button class="pack" aria-label="Open the booster pack"><span class="pack-top"></span><span class="pack-body">' + packArtHTML(p.world) + '</span></button>')
    + '<div class="pack-hint">Tap the pack to tear it open</div><div class="pack-cards"></div><div class="pack-actions"></div></div>';
  document.body.append(o);
  const packEl = o.querySelector('.pack'), row = o.querySelector('.pack-cards'), act = o.querySelector('.pack-actions'), hint = o.querySelector('.pack-hint');
  let opened = false;
  const open = () => {
    if (opened) return; opened = true; const got = tearPack(); if (!got) { o.remove(); return; }
    if (typeof juiceSound === 'function') juiceSound('win');
    packEl.classList.add('shake'); hint.textContent = '';
    setTimeout(() => packEl.classList.add('torn'), 450);
    setTimeout(() => {
      packEl.classList.add('gone');
      got.cards.forEach((c, i) => {
        const slot = document.createElement('div'), r = cardRarity(c.id); slot.className = 'pack-slot rarity-' + r; slot.style.animationDelay = (i * 0.09) + 's';
        const face = cardElement(c, () => {}); face.classList.add('pack-face');
        slot.innerHTML = '<div class="pack-back"><span>' + L.icon + '</span></div>'; slot.append(face);
        const tag = document.createElement('div'); tag.className = 'pack-rarity'; tag.textContent = RARITY_NAMES[r]; slot.append(tag);
        slot.onclick = () => slot.classList.add('flipped'); row.append(slot);
        setTimeout(() => slot.classList.add('flipped'), 700 + i * 380);
      });
      const more = state.packs.length, btn = document.createElement('button'); btn.className = 'primary';
      btn.textContent = more ? 'Open the next pack (' + more + ')' : 'Continue';
      btn.onclick = () => { o.remove(); if (more) packOpenNext(); else if (typeof renderWorld === 'function') renderWorld(); };
      act.append(btn); setTimeout(() => btn.focus(), 50);
    }, 900);
  };
  packEl.onclick = open; setTimeout(() => packEl.focus(), 50);
}
// A pack earned before a reload waits for the next look at the world.
if (typeof document !== 'undefined' && document.addEventListener) setTimeout(() => { try { packOpenNext(); } catch (e) {} }, 1500);

if (typeof document !== 'undefined' && document.createElement && document.head) {
  const st = document.createElement('style');
  const rivet = c => ['9px 9px', 'calc(100% - 9px) 9px', '9px calc(100% - 9px)', 'calc(100% - 9px) calc(100% - 9px)'].map(p => 'radial-gradient(circle 3px at ' + p + ',#fff,' + c + ' 60%,transparent 72%)').join(',');
  // colours: common grey, rare blue, super rare violet, ultimate rare gold, transcendent white with a shifting prism glow
  const RC = { common: '#a9b3bf', rare: '#4a9dff', superRare: '#b46bff', ultimateRare: '#ffb02e', transcendent: '#f4f8ff' };
  st.textContent = Object.entries(RC).map(([k, c]) => '.card.rarity-' + k + '::after{background:' + rivet(c) + '}').join('')
    + '.card.rarity-rare{border-color:#4a9dff}.card.rarity-superRare{border-color:#b46bff;box-shadow:0 0 0 1px #b46bff66}'
    + '.card.rarity-ultimateRare{border-color:#ffb02e;box-shadow:0 0 0 1px #ffb02e88,0 0 14px #ffb02e55}'
    + '.card.rarity-transcendent{border-color:#f4f8ff;animation:rarityPrism 4s linear infinite}'
    + '@keyframes rarityPrism{0%{box-shadow:0 0 0 1px #fff,0 0 16px #5cf6ff99}33%{box-shadow:0 0 0 1px #fff,0 0 16px #ffe45c99}66%{box-shadow:0 0 0 1px #fff,0 0 16px #ff7ad999}100%{box-shadow:0 0 0 1px #fff,0 0 16px #5cf6ff99}}'
    + '.pack-overlay{position:fixed;inset:0;z-index:9000;background:radial-gradient(ellipse at center,#141a2bf2,#05070cf8);display:flex;align-items:center;justify-content:center;font-family:inherit}'
    + '.pack-stage{display:flex;flex-direction:column;align-items:center;gap:14px;width:min(96vw,980px)}'
    + '.pack-title{color:#e8eefc;font-size:18px;letter-spacing:.06em}.pack-hint{color:#9fb0cc;font-size:14px;min-height:18px}'
    + '.pack{position:relative;width:210px;height:320px;border:0;padding:0;background:none;cursor:pointer;filter:drop-shadow(0 10px 28px #000a)}'
    + '.pack:hover{transform:translateY(-4px) rotate(-1deg)}.pack-body,.pack-top{position:absolute;left:0;right:0;overflow:hidden;background:linear-gradient(135deg,var(--pc),var(--pa) 38%,var(--pb) 62%,var(--pc));}'
    + '.pack-top{top:0;height:34px;border-radius:6px 6px 0 0;clip-path:polygon(0 30%,5% 0,10% 30%,15% 0,20% 30%,25% 0,30% 30%,35% 0,40% 30%,45% 0,50% 30%,55% 0,60% 30%,65% 0,70% 30%,75% 0,80% 30%,85% 0,90% 30%,95% 0,100% 30%,100% 100%,0 100%);transition:transform .45s ease-in,opacity .45s}'
    + '.pack-body{top:32px;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border-radius:0 0 6px 6px;clip-path:polygon(0 0,100% 0,100% 94%,95% 100%,90% 94%,85% 100%,80% 94%,75% 100%,70% 94%,65% 100%,60% 94%,55% 100%,50% 94%,45% 100%,40% 94%,35% 100%,30% 94%,25% 100%,20% 94%,15% 100%,10% 94%,5% 100%,0 94%)}'
    + '.pack-foil{position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,#ffffff55 45%,transparent 60%);background-size:250% 100%;animation:packSheen 2.6s linear infinite;mix-blend-mode:screen}'
    + '@keyframes packSheen{from{background-position:120% 0}to{background-position:-120% 0}}'
    + '.pack.pack-drawn,.pack.pack-drawn:hover,.pack.pack-drawn:focus{background:transparent!important;border:0!important;box-shadow:none!important;outline:none}'
    + '.pack-drawn .pack-top,.pack-drawn .pack-body{clip-path:none;background:var(--pic) no-repeat;background-size:210px 318px}'
    + '.pack-drawn .pack-top{height:32px;background-position:0 0;border-radius:4px 4px 0 0}.pack-drawn .pack-body{top:32px;height:286px;bottom:auto;background-position:0 -32px;border-radius:0 0 4px 4px}'
    + '.pack-logo{position:relative;font-weight:800;letter-spacing:.18em;font-size:15px;color:#fff;text-shadow:0 0 8px var(--pb),0 2px 0 #0008}'
    + '.pack-emblem{position:relative;width:96px;height:96px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:52px;background:radial-gradient(circle,#ffffff40,#0000 70%);box-shadow:0 0 0 3px #ffffffaa,0 0 24px var(--pb) inset,0 0 18px var(--pb)}'
    + '.pack-world{position:relative;font-size:19px;font-weight:700;color:#fff;text-shadow:0 2px 4px #000a}.pack-count{position:relative;font-size:11px;letter-spacing:.14em;color:#ffffffd0;background:#0006;padding:3px 8px;border-radius:10px}'
    + '.pack.shake{animation:packShake .45s ease-in-out}@keyframes packShake{0%,100%{transform:rotate(0)}20%{transform:rotate(-4deg)}40%{transform:rotate(4deg)}60%{transform:rotate(-3deg)}80%{transform:rotate(2deg)}}'
    + '.pack.torn .pack-top{transform:translate(70px,-90px) rotate(28deg);opacity:0}.pack.gone{transition:transform .35s,opacity .35s;transform:translateY(40px) scale(.9);opacity:0;pointer-events:none;position:absolute}'
    + '.pack-cards{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;min-height:0;max-height:78vh;overflow:auto}'
    + '.pack-slot{position:relative;width:174px;height:296px;margin-top:24px;perspective:900px;animation:packOut .45s cubic-bezier(.2,.9,.3,1.2) both;cursor:pointer}'
    + '@keyframes packOut{from{transform:translateY(120px) scale(.6);opacity:0}to{transform:none;opacity:1}}'
    + '.pack-back,.pack-face{position:absolute;inset:0;backface-visibility:hidden;transition:transform .5s ease}'
    + '.pack-back{border-radius:10px;background:linear-gradient(135deg,var(--pc),var(--pa),var(--pb));box-shadow:0 0 0 3px #ffffffcc inset,0 6px 16px #0009;display:flex;align-items:center;justify-content:center;font-size:44px}'
    + '.pack-face{transform:rotateY(180deg)}.pack-face .card{margin:0}'
    + '.pack-slot.flipped .pack-back{transform:rotateY(-180deg)}.pack-slot.flipped .pack-face{transform:rotateY(0)}'
    + '.pack-rarity{position:absolute;left:0;right:0;top:-22px;font-weight:700;text-align:center;font-size:12px;letter-spacing:.1em;opacity:0;transition:opacity .3s .3s}'
    + '.pack-slot.flipped .pack-rarity{opacity:1}.pack-slot.rarity-common .pack-rarity{color:#c3ccd8}.pack-slot.rarity-rare .pack-rarity{color:#6fb2ff}'
    + '.pack-slot.rarity-superRare .pack-rarity{color:#c993ff}.pack-slot.rarity-ultimateRare .pack-rarity{color:#ffc04d;text-shadow:0 0 8px #ffb02e}'
    + '.pack-slot.rarity-transcendent .pack-rarity{color:#fff;text-shadow:0 0 6px #5cf6ff,0 0 12px #ff7ad9}'
    + '.pack-slot.rarity-ultimateRare.flipped::before,.pack-slot.rarity-transcendent.flipped::before{content:"";position:absolute;inset:-18px;border-radius:20px;background:radial-gradient(circle,#ffb02e88,#0000 70%);animation:packBurst 1.2s ease-out both;pointer-events:none}'
    + '.pack-slot.rarity-transcendent.flipped::before{inset:-30px;background:conic-gradient(from 0deg,#5cf6ff99,#ffe45c99,#ff7ad999,#5cf6ff99);filter:blur(10px);animation:packBurst 1.6s ease-out both}'
    + '@keyframes packBurst{from{transform:scale(.4);opacity:1}to{transform:scale(1.4);opacity:0}}'
    + '.pack-actions{margin-top:8px;min-height:40px}@media (max-width:700px){.pack-slot{transform:scale(.62);margin:-40px -30px -50px}}';
  document.head.append(st);
}

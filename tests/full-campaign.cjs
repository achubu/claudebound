// Round 826: the whole game played in a real browser, as shipped, all six worlds in order, to study level progression.
// Not part of the shipped suite.
//   python3 -m http.server 8123 &   then   SEED=<n> node tests/full-campaign.cjs
// Builds on tests/world1-campaign.cjs: a new journey, the tutorial's first six cards, then in each world every quest is
// taken on arrival and every patrol, elite, mini-boss and the final boss is fought once, in order of level (final boss
// last), with the Difficulty lab's bot. HP carries over; a potion below half HP; an unused campfire when still hurt;
// talent points follow one of the lab's plans; the deck is rebuilt from the newest cards; the best gear is worn.
// A lost fight is retried (up to RETRIES times), as a player would. Then the final boss's portal to the next world.
// Reports, per world: the player's level on arrival and leaving against the world's enemy levels, the level gap at each
// fight, XP by source (battles, bounties, quests) and how much XP the level-gap rule took away.
// On arrival in a world (and after each boss) the bot walks up to every object (chests, pickups, Patch, quest NPCs; not
// campfires, the merchant, the Cardsmith or portals); NO_EXPLORE=1 skips that. WORLDS=<n> stops after n worlds;
// VERBOSE=1 prints every fight; PRE='<js>' runs in the page before play (a rule to try); START=<world> plays every world before it with health refilled each turn (a clean clear, cards still used) and plays from it (START=all: every world; Round 831: the kit such a player has on arriving in and leaving each world, kitIn/kitOut, is what the Difficulty lab plays with, SIM_KIT); PLAN=<lab plan>; OUT=<json>. A whole run takes about 20 minutes.
// Since Round 829 it spends its Shards on card upgrades before each fight (SPEND=0: not). Since Round 832 it saves for
// Soulbinding a level-2+ card (SOULBIND=0: not), spends Upgrade Crystals on Soulbound cards, and on a defeat gives up its three
// cheapest cards when they are worth less than an average random card (CHOOSE=0: always the random card). The bot is weaker than a person (no merchant, first card offered), so read its losses with care; its XP
// and level numbers are what this is for.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SEED = +(process.env.SEED || 77), RETRIES = +(process.env.RETRIES || 3), PLAN = process.env.PLAN || 'Old·Hybrid';
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto((process.env.BASE || 'http://localhost:8123') + '/index.html'); await page.waitForFunction(() => typeof startBattle === 'function');
  await page.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '../assets/sim/bot.js'), 'utf8') });
  await page.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '../assets/sim/lab.js'), 'utf8') });
  await page.evaluate(({ seed, plan, NOEX, NOSPEND, NOCHOOSE, NOSB, START }) => {
    globalThis.__C = { plan: SIM_BUILDS[plan], noExplore: NOEX, noSpend: NOSPEND, noChoose: NOCHOOSE, noSoulbind: NOSB, start: START, worlds: [], fights: [], odd: [], questXP: 0 };
    const fq = finishQuest; finishQuest = function (q) { __C.questXP += q.xp || 0; __C.questDone = (__C.questDone || 0) + 1; return fq.apply(this, arguments); };
    newGame(); state.seed = seed; if (typeof cityGenEnsure === 'function') cityGenEnsure(); configureRegion('city'); state.region = 'city';
    tutorialFinish(state.pool.slice(0, TUTORIAL_PICK)); closeMenu();
  }, { seed: SEED, plan: PLAN, NOEX: !!process.env.NO_EXPLORE, NOSPEND: process.env.SPEND === '0', NOCHOOSE: process.env.CHOOSE === '0', NOSB: process.env.SOULBIND === '0', START: process.env.START || null });
  if (process.env.PRE) await page.evaluate(code => (0, eval)(code), process.env.PRE); // (Round 843) try a rule change without editing the game, e.g. PRE='PAIR.world.sky = [0.6, 0.7]'
  if (process.env.XP_GAP) await page.evaluate(m => { XP_GAP_MULT.length = 0; XP_GAP_MULT.push(...m); }, JSON.parse(process.env.XP_GAP)); // try another gap rule

  page.setDefaultTimeout(0);
  await page.evaluate(() => {
    const C = __C;
    C.cardValue = c => { // a reasonable player's pick: this world's mechanic cards and the lab's deck for the world, then raw value per energy, then card level
      const d = stat(c), w = activeRegion, m = typeof WORLD_MECHANICS === 'object' && WORLD_MECHANICS[w];
      const raw = ((d.damage || 0) * (d.hits || 1) + (d.block || 0) + (d.heal || 0) * .6 + ((d.burn || 0) + (d.poison || 0)) * 2) / Math.max(1, d.cost || 0);
      return raw + (m && m.cards.includes(c.id) ? 6 : 0) + ((SIM_DECKS[w] || []).includes(c.id) ? 4 : 0) + (d.counter ? 3 : 0) + c.level * 1.5;
    };
    C.rebuildDeck = () => {
      state.deck = []; for (const c of [...state.pool].sort((a, b) => C.cardValue(b) - C.cardValue(a))) { if (state.deck.length >= maxDeckSize()) break; if (copiesInDeck(c.id) < maxCopies()) state.deck.push(c.uid); } };
    // Round 832 (owner: "players can lose 3 cards to keep their best cards, they have the option to make any card soulbound for 500
    // shards"): what a card is worth keeping, in Shards put into it (upgrades, Soulbinding); a spare copy waiting in the collection
    // makes it cheap to lose.
    C.worth = c => [0, 36, 96, 186][c.level || 0] + (state.pool.some(x => x.uid !== c.uid && x.id === c.id && !state.deck.includes(x.uid) && (x.level || 0) >= (c.level || 0)) ? 0 : 5) + (state.pool.length - state.deck.length < 3 ? 40 : 0); // few spare cards left: every card counts
    C.lossChoice = () => { // the random card is hidden: gamble on the deck's average, or give up the three cheapest
      const b = state.battle, L = b && b.lossChoice; if (!L || L.done) return;
      if (C.noChoose) { lossKeepRandom(); return; }
      const cards = L.cands.map(u => u === L.removed.uid ? L.removed : state.pool.find(c => c.uid === u)).filter(Boolean);
      const w = cards.map(c => [c, C.worth(c)]).sort((a, b) => a[1] - b[1]), avg = w.reduce((a, x) => a + x[1], 0) / w.length, three = w.slice(0, 3);
      if (three.reduce((a, x) => a + x[1], 0) < avg) { lossChooseCards(three.map(x => x[0].uid)); C.W.chose3 = (C.W.chose3 || 0) + 1; } else lossKeepRandom(); };
    C.soulbind = () => { // save for Soulbinding once a card is worth protecting (level 2+), then bind it; Upgrade Crystals level Soulbound cards
      if (C.noSoulbind) return false;
      for (const c of state.pool.filter(c => c.soulbound && c.level < 3 && (c.uses || 0) >= masteryUses(c))) { if (materials() < 1) break; if (upgradeCopy(c)) C.W.crystalUps = (C.W.crystalUps || 0) + 1; }
      const keep = active().filter(c => !c.soulbound && !(defs[c.id] && defs[c.id].soulbound) && (c.level || 0) >= 2).sort((a, b) => (b.level - a.level) || C.cardValue(b) - C.cardValue(a))[0];
      if (!keep) return false;
      if (state.shards >= SOULBIND_COST && soulbindCard(keep)) { C.W.soulbound = (C.W.soulbound || 0) + 1; return false; }
      return true; }; // saving
    C.spend = () => { // Round 829: Shards go on card upgrades at the Cardsmith (36/60/90 a level), best deck card at the lowest level first, as a player would; SPEND=0 turns it off
      if (C.noSpend || typeof cardsmithUpgrade !== 'function') return;
      const saving = C.soulbind();
      for (let n = 0; n < 40; n++) { const c = active().filter(c => !c.soulbound && !(defs[c.id] && defs[c.id].soulbound) && c.level < (saving ? 1 : 3) && upgradePrice(c) <= state.shards).sort((a, b) => a.level - b.level || C.cardValue(b) - C.cardValue(a))[0];
        if (!c || !cardsmithUpgrade(c)) break; C.W.upgrades = (C.W.upgrades || 0) + 1; } };
    C.slotCrystals = () => { // Round 831: the Aetherlink's sockets filled as a player would: one ability (Disrupt, else Foresight; Veto before a boss duel), then the best stat crystals
      if (!state.device || typeof deviceSlots !== 'function') return; const n = deviceSlots(), all = state.device.crystals || [], R = { epic: 3, rare: 2, uncommon: 1 }, T = { assault: 3, aegis: 2, capacity: 1 };
      const ab = t => all.find(c => c.type === t), pick = [], f = C.list && C.list[C.cur]; const want = f && f.boss ? ['veto', 'disrupt', 'foresight'] : ['disrupt', 'foresight'];
      for (const t of want) { const c = ab(t); if (c) { pick.push(c); break; } }
      for (const c of all.filter(c => CRYSTALS[c.type] && !CRYSTALS[c.type].ability).sort((a, b) => (R[b.rarity] || 1) - (R[a.rarity] || 1) || (T[b.type] || 0) - (T[a.type] || 0))) pick.push(c);
      state.device.slots = [0, 1, 2, 3, 4].map(i => i < n && pick[i] ? pick[i].uid : null); };
    C.kit = () => ({ level: state.playerLevel, cardLevel: +(active().reduce((a, c) => a + (c.level || 0), 0) / Math.max(1, active().length)).toFixed(2),
      crystals: (state.device && state.device.crystals || []).map(c => c.type + ':' + (c.rarity || 'uncommon')), slotted: typeof slottedCrystals === 'function' ? slottedCrystals().map(c => c.type) : [],
      gear: Object.values(state.gear || {}).filter(Boolean), shards: state.shards, upgrades: (C.W && C.W.upgrades) || 0 });
    C.explore = (only) => { // walk up to every object (not campfires, merchants, the Cardsmith or portals), as an explorer would; menus are closed unanswered
      const skip = ['campfire', 'merchant', 'cardsmith', 'portal']; let n = 0;
      for (const k of only ? [only] : Object.keys(rooms)) for (const o of roomObjects(k)) { if (skip.includes(o.type)) continue;
        state.room = k; state.pos = { x: o.x, y: o.y + 30 }; try { checkWorldInteractions(); n++; } catch (e) { } try { closeMenu(); } catch (e) { } state.battle = null; }
      return n; };
    C.wearBest = () => { if (typeof ensureGear !== 'function') return; ensureGear(); for (const slot of GEAR_SLOTS) { const best = (state.relics || []).filter(g => GEAR[g] && GEAR[g].slot === slot).sort((a, b) => (GEAR[b].value || 0) - (GEAR[a].value || 0))[0]; if (best) state.gear[slot] = best; } syncTalentVitals(false); };
    C.setup = () => {
      const world = activeRegion, odd = C.odd;
      const W = C.W = { world, name: WORLD_NAMES[world] || world, arriveLv: state.playerLevel, arriveXp: state.xp, fights: 0, won: 0, lost: 0, retries: 0, battleXP: 0, bountyXP: 0, fullXP: 0, quests0: C.questXP, abandoned: [] };
      W.kitIn = C.kit();
      try { for (const n of (typeof questGiverObjects === 'function' ? questGiverObjects() : [])) { const q = questOffer(n); if (q) takeQuest(q); } } catch (e) { odd.push(world + ' quests: ' + e.message); }
      if (!C.noExplore) W.explored = C.explore();
      W.questsTaken = Object.keys(state.quests && state.quests.taken || {}).length;
      const fights = [];
      for (const k of Object.keys(rooms)) for (const s of roomSpawns(k)) fights.push({ room: k, uid: s.uid, type: s.type, boss: !!s.boss, elite: !!s.elite, mini: !!(enemies[s.type] && enemies[s.type].miniBoss), level: enemyLevel(k) });
      const finalLv = Math.max(...fights.filter(f => f.boss && !f.mini).map(f => f.level));
      for (const f of fights) f.final = f.boss && !f.mini && f.level === finalLv;
      fights.sort((a, b) => (a.final - b.final) || (a.level - b.level) || (a.boss - b.boss));
      W.enemyLv = [Math.min(...fights.map(f => f.level)), Math.max(...fights.map(f => f.level))];
      W.nFights = fights.length; W.nElite = fights.filter(f => f.elite).length; W.nMini = fights.filter(f => f.mini).length;
      C.list = fights; return fights.length;
    };
    C.fight = (i, RETRIES) => {
      const f = C.list[i], world = activeRegion, W = C.W, odd = C.odd;
      if (f.final) C.finalRoom = f.room;
      for (let attempt = 0; attempt <= RETRIES; attempt++) {
        C.cur = i; C.rebuildDeck(); C.wearBest(); C.spend(); C.slotCrystals();
        if (state.deck.length < MIN_DECK) odd.push(world + ': deck of ' + state.deck.length + ' before ' + f.type);
        if (state.hp < state.maxHp * .5 && state.potions > 0) usePotion();
        if (state.hp < state.maxHp * .5) { const fire = Object.values(worldPOIs()).find(p => p.type === 'campfire' && !poiUsed(p)); if (fire) { state.hp = Math.min(state.maxHp, state.hp + Math.ceil(state.maxHp * .35)); state.poi.used.push(fire.id); } }
        try { allocate(C.plan); } catch (e) { }
        state.room = f.room; state.cooldowns = {}; if (state.bossBackAt) state.bossBackAt = {};
        const hpBefore = state.hp, lvBefore = state.playerLevel;
        try { startBattle(f.uid); } catch (e) { odd.push(world + ' startBattle ' + f.type + ': ' + e.message); return null; }
        const b = state.battle; if (!b) { odd.push(world + ': no battle for ' + f.type + ' in ' + f.room); return null; }
        let t = 0;
        const early = C.start === 'all' || (C.start && WORLD_ORDER.indexOf(world) < WORLD_ORDER.indexOf(C.start)); // START: earlier worlds played with health refilled every turn, so every fight is won and cards still gain their uses
        while (state.battle === b && b.phase === 'fight' && t++ < 150) { if (early) state.hp = state.maxHp; botTurn(); if (!isFinite(state.hp) || !isFinite(b.enemy.hp)) { odd.push('NaN in ' + b.enemy.name); break; } }
        if (early && state.battle === b && b.phase === 'fight') { b.enemy.hp = 0; winBattle(); }
        const res = b.phase === 'reward' ? 'won' : b.phase === 'lost' ? 'lost' : 'stuck';
        const elv = b.enemy.level || f.level, base = b.enemy.boss ? XP_BASE.boss : b.enemy.elite ? XP_BASE.elite : XP_BASE.regular;
        const rec = { world, name: b.enemy.name, type: f.type, elite: f.elite, mini: f.mini, boss: f.boss, final: f.final, elv, plv: lvBefore, gap: lvBefore - elv, res, attempt, turns: t, hpBefore, hpAfter: state.hp, maxHp: state.maxHp, xp: b.xpGain || 0, bounty: b.bountyXP || 0, pair: !!b.pair };
        C.fights.push(rec); W.fights++;
        if (res === 'won') { W.won++; W.battleXP += b.xpGain || 0; W.bountyXP += b.bountyXP || 0; W.fullXP += Math.round(base * (b.pair && typeof PAIR !== 'undefined' ? PAIR.xp : 1)); for (const c of (b.offers || []).slice(0, 1)) state.pool.push(c); }
        else if (res === 'lost') W.lost++;
        if (res === 'lost') C.lossChoice();
        try { finishBattle(); } catch (e) { odd.push(world + ' finishBattle: ' + e.message); state.battle = null; }
        if (state.battle) state.battle = null;
        try { closeMenu(); } catch (e) { }
        if (res === 'won') { if (f.boss && !C.noExplore) C.explore(f.room); return rec; }
        if (res === 'stuck') { (W.stalemates = W.stalemates || []).push(b.enemy.name + ' Lv' + elv + ' (you Lv' + lvBefore + ')'); return rec; }
        if (attempt === RETRIES) { W.abandoned.push(b.enemy.name + ' Lv' + elv); return rec; }
        W.retries++;
      }
    };
    C.leave = () => {
      const W = C.W, world = activeRegion, odd = C.odd;
      W.leaveLv = state.playerLevel; W.leaveXp = state.xp; W.questXP = C.questXP - W.quests0;
      W.hp = state.hp + '/' + state.maxHp; W.deck = state.deck.length + '/' + maxDeckSize(); W.pool = state.pool.length; W.gear = Object.values(state.gear || {}).filter(Boolean).length; W.cardLevels = [0, 1, 2, 3].map(l => active().filter(c => c.level === l).length); W.crystals = typeof materials === 'function' ? materials() : 0; W.shards = state.shards; W.upgrades = W.upgrades || 0; W.soulboundCards = state.pool.filter(c => c.soulbound).length; W.kitOut = C.kit();
      C.worlds.push(W);
      const next = WORLD_ORDER[WORLD_ORDER.indexOf(world) + 1]; if (!next) return null;
      if (C.finalRoom) { state.room = C.finalRoom; state.pos = { x: 400, y: 300 }; }
      const tgt = portalTarget();
      if (tgt && tgt.region === next) travelPortal(); else { odd.push(world + ': no portal to ' + next); state.region = next; configureRegion(next); state.room = regionStartRoom(next); state.visited = state.regionVisits[next] = state.regionVisits[next] || [state.room]; }
      try { closeMenu(); } catch (e) { }
      C.finalRoom = null; return activeRegion;
    };
  });
  for (;;) {
    const n = await page.evaluate(() => __C.setup());
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const rec = await page.evaluate(([i, R]) => __C.fight(i, R), [i, RETRIES]);
      if (process.env.VERBOSE && rec) console.log(' ', rec.world, rec.name.padEnd(24), 'Lv', rec.elv, 'you', rec.plv, rec.res, 'try', rec.attempt, 'turns', rec.turns, 'hp', rec.hpBefore + '->' + rec.hpAfter + '/' + rec.maxHp, '+' + rec.xp);
    }
    const next = await page.evaluate(() => __C.leave());
    const w = await page.evaluate(() => __C.worlds[__C.worlds.length - 1]);
    console.log(w.name.padEnd(15), 'enemy Lv', w.enemyLv.join('-'), '| you', w.arriveLv, '->', w.leaveLv, '| fights', w.fights, 'lost', w.lost, 'gave up', w.abandoned.length, '| XP battle', w.battleXP, 'bounty', w.bountyXP, 'quest', w.questXP, '| gap-penalty took', w.fullXP - w.battleXP, '| stalemates', (w.stalemates || []).length, '| deck', w.deck, 'pool', w.pool, 'gear', w.gear, 'card levels 0-3', (w.cardLevels || []).join('/'), 'crystals', w.crystals, 'upgrades', w.upgrades, 'shards left', w.shards, 'soulbound', w.soulboundCards, '(bound', (w.soulbound || 0) + ', crystal ups', (w.crystalUps || 0) + ', chose 3 cards', (w.chose3 || 0) + ')', '|', ((Date.now() - t0) / 1000 | 0) + 's');
    console.log('  kit in ', JSON.stringify(w.kitIn)); console.log('  kit out', JSON.stringify(w.kitOut));
    if (!next || (process.env.WORLDS && +process.env.WORLDS <= await page.evaluate(() => __C.worlds.length))) break;
  }
  const out = await page.evaluate(() => __C); out.errors = errors; out.seed = SEED; out.plan = PLAN;
  fs.writeFileSync(process.env.OUT || '/tmp/full-campaign.json', JSON.stringify(out, null, 1));
  for (const o of out.odd) console.log('ODD', o); for (const e of [...new Set(errors)].slice(0, 20)) console.log('ERROR', e);
  await browser.close();
})();

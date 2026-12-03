// Round 640: a world 1 journey played in a real browser, as the game is shipped (side deck locked, tempers, traits and
// boss twists on). Not part of the shipped suite.
//   python3 -m http.server 8123 &   then   SEED=<n> node tests/world1-campaign.cjs
// It starts a journey, picks the first six cards the tutorial offers, then fights every patrol, mini-boss and the
// Thorn Warden in order of level, with the Difficulty lab's bot (assets/sim/bot.js). HP carries over; a potion is
// drunk below half HP; talent points follow one of the lab's talent plans; new cards fill free deck slots. It reports each fight,
// losses, page errors and anything odd (NaN, a fight that never ends, an enemy that never hurts).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SEED = +(process.env.SEED || 77);
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('http://localhost:8123/index.html'); await page.waitForFunction(() => typeof startBattle === 'function');
  await page.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '../assets/sim/bot.js'), 'utf8') });
  await page.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '../assets/sim/lab.js'), 'utf8') });
  const out = await page.evaluate(seed => {
    // Round 643: a whole talent plan from the lab (SIM_SPILL alone is only a plan's tail: it never takes a branch's first talent, so it spent nothing)
    const PLAN = SIM_BUILDS['Old·Hybrid'];
    newGame(); state.seed = seed; if (typeof cityGenEnsure === 'function') cityGenEnsure(); configureRegion('city'); state.region = 'city';
    tutorialFinish(state.pool.slice(0, TUTORIAL_PICK)); closeMenu();
    const fights = [];
    for (const k of Object.keys(rooms)) for (const s of roomSpawns(k)) fights.push({ room: k, uid: s.uid, type: s.type, boss: !!s.boss, level: enemyLevel(k) });
    const isFinal = f => f.type === SIDE_UNLOCK_BOSS;
    fights.sort((a, b) => (isFinal(a) - isFinal(b)) || (a.level - b.level) || (a.boss - b.boss));
    const log = [], odd = [], perType = {}; let rests = 0; const fires = Object.values(worldPOIs()).filter(p => p.type === 'campfire').length;
    for (const f of fights) {
      // a player tops the deck up from the collection (a loss destroys a card) and rests at an unused campfire when hurt
      for (const c of state.pool) { if (state.deck.length >= maxDeckSize()) break; if (!state.deck.includes(c.uid)) addCopyToDeck(c); }
      if (state.deck.length < MIN_DECK) odd.push('deck of ' + state.deck.length + ' before ' + f.type + ' (pool ' + state.pool.length + ')');
      if (state.hp < state.maxHp * .5 && state.potions > 0) usePotion();
      if (state.hp < state.maxHp * .5) { const fire = Object.values(worldPOIs()).find(p => p.type === 'campfire' && !poiUsed(p)); if (fire) { state.hp = Math.min(state.maxHp, state.hp + Math.ceil(state.maxHp * .35)); state.poi.used.push(fire.id); rests++; } }
      try { allocate(PLAN); } catch (e) { odd.push('allocate: ' + e.message); }
      state.room = f.room; const hpBefore = state.hp;
      try { startBattle(f.uid); } catch (e) { odd.push('startBattle ' + f.type + ': ' + e.message); continue; }
      const b = state.battle; if (!b) { odd.push('no battle for ' + f.type + ' in ' + f.room); continue; }
      const name = b.enemy.name, enemyHp = b.enemy.hp, traits = (b.enemy.trait && (b.enemy.trait.name || b.enemy.trait)) || '';
      let dealt = 0, lastHp = state.hp, t = 0;
      while (state.battle === b && b.phase === 'fight' && t++ < 60) { botTurn(); if (state.hp < lastHp) dealt += lastHp - state.hp; lastHp = state.hp; if (!isFinite(state.hp) || !isFinite(b.enemy.hp)) { odd.push('NaN in ' + name); break; } }
      const res = b.phase === 'reward' ? 'won' : b.phase === 'lost' ? 'lost' : 'stuck';
      if (res === 'stuck') odd.push(name + ' still going after 60 turns (enemy ' + b.enemy.hp + '/' + enemyHp + ')');
      log.push({ name, type: f.type, room: f.room, lv: f.level, boss: f.boss, res, turns: t, hpBefore, hpAfter: state.hp, maxHp: state.maxHp, enemyHp, playerLv: state.playerLevel, lost: b.lost || null, traits, deck: b.draw.length + b.hand.length + b.discard.length });
      const p = perType[name] ||= { n: 0, won: 0, turns: 0, hurt: 0 }; p.n++; if (res === 'won') p.won++; p.turns += t; p.hurt += res === 'won' ? Math.max(0, hpBefore - state.hp) : hpBefore;
      if (res === 'won') { for (const c of (b.offers || []).slice(0, 1)) { state.pool.push(c); if (state.deck.length < maxDeckSize()) addCopyToDeck(c); } }
      try { finishBattle(); } catch (e) { odd.push('finishBattle: ' + e.message); state.battle = null; }
    }
    return { fights: log, odd, perType, end: { level: state.playerLevel, hp: state.hp, maxHp: state.maxHp, deck: state.deck.length, pool: state.pool.length, bosses: state.bosses, side: sideUnlocked(), wins: state.wins, rests, fires, potionsLeft: state.potions } };
  }, SEED);
  out.errors = errors;
  fs.writeFileSync(process.env.OUT || '/tmp/world1-campaign.json', JSON.stringify(out, null, 1));
  const lost = out.fights.filter(f => f.res !== 'won');
  console.log('seed', SEED, 'fights', out.fights.length, 'lost', lost.length, 'errors', errors.length, 'odd', out.odd.length);
  for (const [n, p] of Object.entries(out.perType)) console.log(n.padEnd(22), 'fights', p.n, 'won', p.won, 'avg turns', (p.turns / p.n).toFixed(1), 'avg HP lost', (p.hurt / p.n).toFixed(1));
  for (const f of lost) console.log('LOST', f.name, 'lv', f.lv, 'player lv', f.playerLv, 'hp in', f.hpBefore + '/' + f.maxHp, 'card lost:', f.lost);
  console.log('end', JSON.stringify(out.end)); for (const o of out.odd) console.log('ODD', o); for (const e of [...new Set(errors)]) console.log('ERROR', e);
  await browser.close();
})();

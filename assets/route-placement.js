// Round 860: objects placed along a routed world's roads (see world-routes.js, routePlayOrder). Loads after hack-guide.js, the
// last of the systems it re-places (city-nights, world-relays, quest-npcs, boss-doors, hack-guide).
if (typeof cityBreakerRooms === 'function') {
  const cityBreakerRoomsBeforeRoutes = cityBreakerRooms, cache = {};
  cityBreakerRooms = function () {
    if (activeRegion !== 'city' || !state || !routeOf()) return cityBreakerRoomsBeforeRoutes.apply(this, arguments);
    const ck = state.seed; if (cache[ck]) return cache[ck];
    const smith = typeof cardsmithRoom === 'function' ? cardsmithRoom() : null;
    return cache[ck] = routeOnePerBand(Object.keys(rooms).filter(k => poiEligibleBeforeNights(k) && k !== smith), 'breakers');
  };
}
if (typeof worldRelayRooms === 'function') {
  const worldRelayRoomsBeforeRoutes = worldRelayRooms, cache = {};
  worldRelayRooms = function () {
    if (!state || !routeOf() || !WORLD_RELAYS[activeRegion] || activeRegion === 'chronospire') return worldRelayRoomsBeforeRoutes.apply(this, arguments); // (the Chronospire's breakers stand where its map planned them)
    const ck = activeRegion + ':' + state.seed; if (cache[ck]) return cache[ck];
    const smith = typeof cardsmithRoom === 'function' ? cardsmithRoom() : null;
    return cache[ck] = routeOnePerBand(Object.keys(rooms).filter(k => poiEligibleBeforeRelays(k) && k !== smith && !isStartRoom(k)), 'relays');
  };
}
// The "quiet item rooms" (free rooms for the start's objects, then the quest givers), in play order. Their first entries keep
// their old meaning: the city's [Wanted Board, Afterlight Vault, Patch], another world's [puzzle vault].
if (typeof quietItemRooms === 'function') {
  const quietItemRoomsBeforeRoutes = quietItemRooms, cache = {};
  quietItemRooms = function (n) {
    const P = routeOf(); if (!P || !state || !rooms) return quietItemRoomsBeforeRoutes.apply(this, arguments);
    const ck = activeRegion + ':' + state.seed;
    if (!cache[ck]) {
      const free = quietItemRoomsBeforeRoutes(Object.keys(rooms).length).filter(k => !routeReserved(k) && !P.targets.includes(k)).sort((a, b) => routeIndex(a) - routeIndex(b));
      const switches = activeRegion === 'city' ? cityBreakerRooms() : typeof worldRelayRooms === 'function' ? worldRelayRooms() : [];
      const lastSw = Math.max(-1, ...switches.map(k => routeIndex(k)));
      // (not within 3 rooms of a boss, where that boss's quest giver stands, when another free room after the last switch is left)
      const dT = {}, q = P.targets.filter(k => rooms[k]); for (const x of q) dT[x] = 0;
      for (let h = 0; h < q.length; h++) for (const raw of Object.values(rooms[q[h]].exits || {})) { const t = typeof raw === 'string' ? raw : raw && raw.to; if (rooms[t] && !(t in dT)) { dT[t] = dT[q[h]] + 1; q.push(t); } }
      const vault = P.chrono ? free.find(k => routeIndex(k) > lastSw) || free[free.length - 1] /* (its givers stand before the sealed wings) */ : free.find(k => routeIndex(k) > lastSw && !(dT[k] <= 3)) || free.filter(k => !(dT[k] <= 3)).pop() || free.find(k => routeIndex(k) > lastSw) || free[free.length - 1];
      const rest = free.filter(k => k !== vault);
      cache[ck] = activeRegion === 'city' ? [rest[0], vault, P.corridor[1], ...rest.slice(1)]
        : WORLD_RELAYS[activeRegion] ? [vault, ...rest] : free;
    }
    return cache[ck].slice(0, n);
  };
}
if (typeof hackGuideRoom === 'function') {
  const hackGuideRoomBeforeRoutes = hackGuideRoom;
  hackGuideRoom = function () { const P = routeOf(); return activeRegion === 'city' && P && state ? P.corridor[1] : hackGuideRoomBeforeRoutes.apply(this, arguments); };
}
if (typeof questNpcRooms === 'function') {
  const questNpcRoomsBeforeRoutes = questNpcRooms, cache = {};
  questNpcRooms = function () {
    const P = routeOf(); if (!P || !state || typeof questNpcWorld !== 'function' || !questNpcWorld()) return questNpcRoomsBeforeRoutes.apply(this, arguments);
    const ck = activeRegion + ':' + state.seed; if (cache[ck]) return cache[ck];
    const skip = activeRegion === 'city' ? 3 : WORLD_RELAYS[activeRegion] ? 1 : 0, quiet = quietItemRooms(Object.keys(rooms).length).slice(skip);
    // the hunt quest (the first) at the hub, unless the hub already holds an object (Solaris's hub is one of its event rooms): then the first free room after it
    const hubBusy = (typeof poiAt === 'function' && poiAt(P.hub)) || (typeof isQuietRoom === 'function' && isQuietRoom(P.hub)) || roomSpawns(P.hub).some(s => s.boss);
    const hunt = hubBusy ? quiet.slice().sort((a, b) => routeIndex(a) - routeIndex(b))[0] : P.hub;
    const T = questNpcTargets(), used = new Set([hunt]), out = QUEST_ORDER.map(q => q === 'hunt' ? hunt : null);
    // reachable from the start without a sealed door (so a giver never stands behind the gate it is about); Round 865 (owner: "Sure"):
    // in the Chronospire, through its wing doors too, so each wing's quests are given in that wing (never inside a boss room)
    const wingDoor = raw => P.chrono && raw && typeof raw === 'object' && /^chrono:breaker[12]$|^route:/.test(raw.requires || '');
    const reach = new Set([P.start]), q = [P.start];
    for (let h = 0; h < q.length; h++) for (const raw of Object.values(rooms[q[h]].exits || {})) { const t = typeof raw === 'string' ? raw : raw && raw.to; if (rooms[t] && !reach.has(t) && (!(raw && typeof raw === 'object' && raw.requires) || wingDoor(raw))) { reach.add(t); q.push(t); } }
    const firstOf = list => (list || []).filter(k => rooms[k]).sort((a, b) => routeIndex(a) - routeIndex(b))[0];
    const jobs = QUEST_ORDER.map((kind, i) => ({ kind, i, at: kind === 'elite' ? P.targets[0] : firstOf(T[kind]) })).filter(j => j.kind !== 'hunt')
      .sort((a, b) => routeIndex(a.at) - routeIndex(b.at) || a.i - b.i);
    const near = from => { const d = {}, q = from.filter(k => rooms[k]); for (const x of q) d[x] = 0; for (let h = 0; h < q.length; h++) for (const raw of Object.values(rooms[q[h]].exits || {})) { const t = typeof raw === 'string' ? raw : raw && raw.to; if (rooms[t] && !(t in d)) { d[t] = d[q[h]] + 1; q.push(t); } } return d; };
    for (const j of jobs) {
      // before its target in play order: within QUEST_NPC_REACH rooms of it (Round 663) and in its band if one is free, the earliest such
      const lim = j.at ? routeIndex(j.at) : 1e9, b = j.at ? routeBandOf(j.at) : null, d = j.kind === 'elite' ? {} : near(T[j.kind] || []), ok = r => !used.has(r) && reach.has(r) && routeIndex(r) < lim;
      const first = f => quiet.filter(r => ok(r) && f(r)).sort((x, y) => routeIndex(x) - routeIndex(y))[0], close = r => d[r] <= QUEST_NPC_REACH;
      const pick = first(r => close(r) && routeBandOf(r) === b) || first(close)
        || quiet.filter(r => !used.has(r) && reach.has(r) && close(r)).sort((x, y) => d[x] - d[y] || routeIndex(x) - routeIndex(y))[0] /* (Round 663's 3 rooms before 'ahead') */ || first(r => routeBandOf(r) === b)
        || quiet.filter(ok).sort((x, y) => routeIndex(y) - routeIndex(x))[0] || quiet.filter(r => !used.has(r) && reach.has(r)).sort((x, y) => routeIndex(x) - routeIndex(y))[0];
      if (pick) { out[j.i] = pick; used.add(pick); }
    }
    return cache[ck] = out;
  };
}

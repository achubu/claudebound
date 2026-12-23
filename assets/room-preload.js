'use strict';
// =====================================================================
// Round 192: no flash of old art when you enter a room.
// The room's ground canvas is first drawn with the old district/forest art; the room's own
// painting replaces it once its image has loaded. On a first visit that showed the old art
// for a moment. Now, while the painting is still loading the room shows its world's plain
// ground colour, and the paintings of the rooms next to you are loaded ahead of time so
// they are usually ready before you walk in.
// =====================================================================
const ROOM_LOADING_COLOR = { city: '#0b1422', elaris: '#e9b45a', sky: '#1c2a3e', wilds: '#2f5a34', vespera: '#1a2550', chronospire: '#3a2814' };
function blankWhileLoading(canvas) {
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  if (canvas.style) canvas.style.filter = 'none';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none';
  ctx.fillStyle = ROOM_LOADING_COLOR[activeRegion] || '#0b1422'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}
for (const name of ['paintSolaris', 'paintTileWorld', 'paintNeonWorld']) {
  if (typeof window === 'undefined' || typeof window.eval !== 'function') break;
  const before = window.eval('typeof ' + name + ' === "function" ? ' + name + ' : null');
  if (!before) continue;
  window.__roomPaintWrap = function (canvas) { const ok = before.apply(this, arguments); if (ok === false && canvas && canvas.pendingImage) blankWhileLoading(canvas); return ok; };
  window.eval(name + ' = window.__roomPaintWrap');
}

// The image a room will paint with (the same cached Image objects the painters use).
function roomPaintingImage(key) {
  try {
    if (activeRegion === 'elaris' && !(typeof genLive === 'function' && genLive('elaris')) && typeof SOLARIS_PLAN === 'object' && SOLARIS_PLAN[key]) return solarisTile(SOLARIS_PLAN[key][0]);
    const d = typeof TILE_WORLD_DATA === 'object' && TILE_REGIONS[activeRegion] && TILE_WORLD_DATA[activeRegion];
    if (typeof genLive === 'function' && genLive() && typeof cityGenPlan === 'function') return genWith(genTheme(), () => chronoArtImage('floor')); // Round 387 // Round 377: the generated world's textures
    if (d && d.plan[key]) {
      const src = tileWorldArtSrc(activeRegion, d.plan[key][0]);
      if (!tileWorldImages[src]) { const img = new Image(); img.src = src; tileWorldImages[src] = img; }
      return tileWorldImages[src];
    }
    if (activeRegion === 'city' && typeof neonWorldCell === 'function' && neonWorldCell(key)) {
      const [cx, cy] = neonWorldCell(key);
      return neonRoomArt(key) ? neonRoomImage(key) : neonWorldTile(cx, cy);
    }
  } catch (e) { /* a room without a painting */ }
  return null;
}
function preloadNeighbourPaintings(key) {
  const r = rooms && rooms[key]; if (!r || typeof Image === 'undefined') return [];
  const out = [];
  for (const raw of Object.values(r.exits || {})) {
    const to = typeof raw === 'string' ? raw : raw && raw.to;
    if (to && rooms[to]) { const img = roomPaintingImage(to); if (img) out.push(img); }
  }
  return out;
}
const renderWorldBeforePreload = renderWorld;
renderWorld = function () {
  const r = renderWorldBeforePreload.apply(this, arguments);
  if (state && state.room) preloadNeighbourPaintings(state.room);
  return r;
};

// =====================================================================
// Round 850 (owner: "we already take a long time to load between rooms"; "I often find myself looking at a blank
// screen before the graphics load"). A generated world's room is painted only once every picture its world uses is in
// (235 in the city, 3-6 MB), and those were first asked for when you walked into the world, so the first room stood
// blank while they came; and each room took 0.3-2 s to paint as you walked in.
//   1. A world's pictures are fetched ahead of time: the world you are in (or, on the title screen, the one your save is
//      in), then the next world in WORLD_ORDER and the one before it, at low priority, one world after the other.
//   2. While the hero stands still (not in a battle), the rooms next to him are painted ahead, one per idle moment, into
//      the painter's cache (chronoPainted), so walking in shows a finished room.
// =====================================================================
const genPrefetched = {};
// Ask for every picture a generated world's rooms are painted with; true once they are all in (or failed).
function genPrefetchWorld(region, low) {
  if (typeof GEN_REGIONS !== 'object' || !GEN_REGIONS[region] || typeof chronoPaintNames !== 'function' || typeof genLive !== 'function' || !genLive(region)) return true;
  const theme = GEN_REGIONS[region].theme; if (genPrefetched[theme]) return true; let ready = true;
  genWith(theme, () => { for (const n of chronoPaintNames(null, null)) { const img = chronoArtImage(n, low); if (!((img.complete && img.naturalWidth) || img.chronoFailed)) ready = false; } });
  genPrefetched[theme] = ready; return ready;
}
// The worlds to fetch, nearest first.
function genPrefetchOrder(region) {
  const order = typeof WORLD_ORDER !== 'undefined' ? WORLD_ORDER : [], i = order.indexOf(region);
  return [region, order[i + 1], order[i - 1]].filter(Boolean);
}
// Fetch the next world in the order whose pictures aren't all in (one at a time, so the nearest comes first).
function genPrefetchStep(region) {
  for (const [i, w] of genPrefetchOrder(region).entries()) if (!genPrefetchWorld(w, i > 0)) return w;
  return null;
}
// The rooms next to the hero, painted ahead. Paints at most one room; true if it painted one.
function paintRoomAhead() {
  if (typeof state === 'undefined' || !state || state.battle || !state.room || typeof paintChronoRoom !== 'function' || typeof genLive !== 'function' || !genLive()) return false;
  const r = rooms && rooms[state.room]; if (!r) return false;
  const theme = genTheme(), region = activeRegion;
  if (!genPrefetchWorld(region, false)) return false; // its pictures first
  const seed = chronoSeed();
  for (const raw of Object.values(r.exits || {})) {
    const to = typeof raw === 'string' ? raw : raw && raw.to; if (!to || !rooms[to]) continue;
    if (region === 'city' && typeof genWorldCell === 'function' && !genWorldCell(to)) continue;
    if (chronoPainted.has(theme + ':' + seed + '#' + to)) continue;
    if (region !== 'city' && typeof cityGenEnsure === 'function') cityGenEnsure();
    const c = document.createElement('canvas');
    return genWith(theme, () => paintChronoRoom(c, to)) !== false;
  }
  return false;
}
if (typeof setInterval === 'function' && typeof document !== 'undefined' && typeof document.createElement === 'function') {
  let lastPos = '', stillFor = 0;
  const idle = typeof requestIdleCallback === 'function' ? f => requestIdleCallback(f, { timeout: 1000 }) : f => setTimeout(f, 0);
  // on the title screen: the world the save is in (or the city)
  setTimeout(() => { let w = 'city'; try { const s = JSON.parse(localStorage.getItem(typeof SAVE_KEY !== 'undefined' ? SAVE_KEY : '') || 'null'); if (s && s.region) w = s.region; } catch (e) { /* no save */ }
    try { if (!(typeof state !== 'undefined' && state)) genPrefetchWorld(w, false); } catch (e) { /* before the generator is ready */ } }, 300);
  setInterval(() => {
    try {
      if (document.hidden || typeof state === 'undefined' || !state) return;
      const pos = state.room + ':' + (state.pos ? Math.round(state.pos.x) + ',' + Math.round(state.pos.y) : '');
      stillFor = pos === lastPos ? stillFor + 1 : 0; lastPos = pos;
      genPrefetchStep(activeRegion); // (only creates the downloads; cheap once they are made)
      if (stillFor >= 2 && !state.battle) idle(() => { try { paintRoomAhead(); } catch (e) { /* drawn when walked into */ } });
    } catch (e) { /* never in the way of play */ }
  }, 400);
}

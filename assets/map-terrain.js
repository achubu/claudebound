'use strict';
// =====================================================================
// Round 82: the exploration map is drawn from the rooms themselves.
// Every explored room's actual ground art (procedural street blocks, the
// roundabout paintings, joined-district paintings, jungle clearings…) is laid
// edge to edge on the map grid, so the explored part of a world reads as one
// continuous giant city or jungle. Unexplored rooms stay dark (fog of war).
// The room labels shrink to small tags floating over their tile.
// =====================================================================
const MAP_TILE_W = 400, MAP_TILE_H = 250; // cached art per room (16:10, half of the 800x500 room)
const MAP_MAX_PIXELS = 16e6; // stay under mobile Safari's canvas size limit
const mapTileCache = {};
const mapImageCache = {};
function whenImageLoads(img, fn) { if (fn && img.addEventListener) img.addEventListener('load', fn, { once: true }); }
function mapImage(src, onReady) {
  let img = mapImageCache[src];
  if (!img) { img = new Image(); img.src = src; mapImageCache[src] = img; }
  if (!(img.complete && img.naturalWidth)) whenImageLoads(img, onReady);
  return img;
}
// Paint one ordinary room's ground into a tile canvas. Returns null while some
// of its art is still loading (onReady fires when it can be drawn).
function mapRoomTile(key, onReady) {
  const ck = activeRegion + ':' + key; if (mapTileCache[ck]) return mapTileCache[ck];
  const holder = document.createElement('div');
  try { NeonCity.render(holder, key, rooms[key]); } catch (e) { return null; }
  const tile = document.createElement('canvas'); tile.width = MAP_TILE_W; tile.height = MAP_TILE_H;
  const ctx = tile.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.fillStyle = '#0b1218'; ctx.fillRect(0, 0, MAP_TILE_W, MAP_TILE_H);
  let complete = true;
  for (const node of Array.from(holder.children || [])) {
    if (node.tagName === 'CANVAS' && /city-ground/.test(node.className)) {
      ctx.filter = (node.style && node.style.filter) || 'none'; ctx.drawImage(node, 0, 0, MAP_TILE_W, MAP_TILE_H); ctx.filter = 'none';
    } else if (/diag-ground/.test(node.className || '')) {
      const m = /url\(["']?([^"')]+)/.exec(node.style.backgroundImage || ''); if (!m) continue;
      const img = mapImage(m[1], onReady);
      if (img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, MAP_TILE_W, MAP_TILE_H); else complete = false;
    }
  }
  // A painted city block whose image is still loading (Round 87).
  const pend = holder.querySelector && holder.querySelector('canvas[data-pending]');
  if (pend) { complete = false; const img = pend.pendingImage || (typeof cityBlockTile === 'function' && usesCityPainting(key) ? cityBlockImage(cityBlockTile(key).art.src) : null); if (img) whenImageLoads(img, onReady); }
  if (complete) mapTileCache[ck] = tile;
  return tile;
}
// Round 102: Neon Aftermath's map is drawn from its traced streets rather than
// its paintings (separately painted rooms don't line up as one picture): the
// walkable ground as rounded neon streets on dark ground. Rooms meet cleanly
// because the walk mask is one continuous world.
const MAP_PATH_STYLE = { ground: '#070f18', block: 'rgba(56,214,255,.045)', glow: 'rgba(56,214,255,.16)', edge: '#4fe0ff', street: '#123545' };
// Round 105: streets are trimmed back from every room edge, and each real exit gets one
// connector that both rooms draw to the same meeting point, so the map always lines up.
// Street stubs that reach an edge with no exit (or no partner across it) are cut.
const MAP_SEAM_DEPTH = 32, MAP_MIN_PATCH = 120; // patches smaller than this (8px cells) are cut from the map
const mapPatchCache = {};
function mapPatches(cx, cy) {
  // Connected street patches of one room's trimmed street cells: label per cell and size per label.
  const ck = activeRegion + ':' + cx + ',' + cy; if (mapPatchCache[ck]) return mapPatchCache[ck]; // Round 343: per world
  const C = 8, D = MAP_SEAM_DEPTH, cols = 100, rows = 63, lab = new Int32Array(cols * rows), size = [0];
  const ok = (i, j) => { const x = i * C + 4, y = j * C + 4; return x > D - 4 && x < 800 - D + 4 && y > D - 4 && y < 500 - D + 4 && neonWorldWalk(cx * 800 + x, cy * 500 + y); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (lab[j * cols + i] || !ok(i, j)) continue;
    const id = size.length, q = [[i, j]]; lab[j * cols + i] = id; let n = 0;
    while (q.length) { const [a, b] = q.pop(); n++; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = a + da, v = b + db; if (u >= 0 && v >= 0 && u < cols && v < rows && !lab[v * cols + u] && ok(u, v)) { lab[v * cols + u] = id; q.push([u, v]); } } }
    size.push(n);
  }
  return mapPatchCache[ck] = { lab, size, at: (x, y) => { const id = lab[Math.min(rows - 1, Math.floor(y / C)) * cols + Math.min(cols - 1, Math.floor(x / C))]; return id ? size[id] : 0; } };
}
function mapEdgeRuns(cx, cy, dir) {
  // Street runs along a line MAP_SEAM_DEPTH px inside the given edge, as [start, end] along it.
  const D = MAP_SEAM_DEPTH, horiz = dir === 'e' || dir === 'w', len = horiz ? 500 : 800, runs = [];
  let st = null;
  for (let t = 2; t <= len; t += 4) {
    const lx = horiz ? (dir === 'w' ? D + 4 : 800 - D - 4) : t, ly = horiz ? t : (dir === 'n' ? D + 4 : 500 - D - 4);
    const open = t < len - 1 && mapPatches(cx, cy).at(lx, ly) >= MAP_MIN_PATCH;
    if (open && st === null) st = t;
    if (!open && st !== null) { if (t - st >= 12) runs.push([st, t]); st = null; }
  }
  return runs;
}
const mapSeamCache = {};
function mapSeam(key, dir) {
  // Connectors across one side of a room: [{own, other, meet, width}] in positions along that edge.
  const r = rooms[key], raw = r && r.exits[dir], to = raw && (typeof raw === 'string' ? raw : raw.to);
  if (!to || !rooms[to] || !rooms[to].world) return [];
  const opp = { n: 's', s: 'n', e: 'w', w: 'e' }[dir], first = dir === 'e' || dir === 's';
  const ck = activeRegion + ':' + (first ? key + dir : to + opp); // Round 343: per world
  if (!(ck in mapSeamCache)) {
    // Computed once per shared edge, from the west/north room's side, so both rooms agree.
    const [A, B, dA] = first ? [key, to, dir] : [to, key, opp], [ax, ay] = rooms[A].world, [bx, by] = rooms[B].world;
    const ra = mapEdgeRuns(ax, ay, dA), rb = mapEdgeRuns(bx, by, { n: 's', s: 'n', e: 'w', w: 'e' }[dA]);
    const mid = q => (q[0] + q[1]) / 2, pairs = [];
    for (const p of ra) for (const q of rb) pairs.push([Math.abs(mid(p) - mid(q)), p, q]);
    pairs.sort((x, y) => x[0] - y[0]);
    const used = new Set(), out = [];
    for (const [d, p, q] of pairs) {
      if (used.has(p) || used.has(q)) continue;
      if (out.length && d > 70) continue; // further crossings only where the streets really meet
      used.add(p); used.add(q);
      out.push({ a: mid(p), b: mid(q), meet: Math.round((mid(p) + mid(q)) / 2), width: Math.max(20, Math.min(56, p[1] - p[0], q[1] - q[0])) });
    }
    mapSeamCache[ck] = out;
  }
  return mapSeamCache[ck].map(c => ({ own: first ? c.a : c.b, meet: c.meet, width: c.width }));
}
// Round 276: a diagonal road on the map: [nearest street, door] in room pixels.
function mapDiagAnchor(key, d) {
  const r = rooms[key]; if (!r || !r.world) return null;
  const [cx, cy] = r.world, patch = mapPatches(cx, cy), door = [Math.max(0, Math.min(800, d.x)), Math.max(0, Math.min(500, d.y))];
  let best = null, bd = Infinity;
  for (let y = 4; y < 500; y += 8) for (let x = 4; x < 800; x += 8) { if (patch.at(x, y) < MAP_MIN_PATCH) continue; const dd = Math.hypot(x - door[0], y - door[1]); if (dd < bd) { bd = dd; best = [x, y]; } }
  return best && bd < 300 ? [best, door] : [door, door];
}
// Round 343 (owner): every world's map shows only the main roads, as clean vector paths that mimic each room's
// road shapes and line up exactly between rooms. From every exit crossing (mapSeam's shared meeting point on the
// edge, snapped to a 40px grid) a straight road runs in, with at most one 45° jog, to the room's hub. Courtyards, footpaths and plazas are left out. The roads are built as SVG path data
// (mapRoadSvg) and drawn with Path2D, all at one width, so a road leaving one room enters the next one seamlessly.
const MAP_ROAD_W = 64, MAP_ROAD_GRID = 40; // owner: thick roads
const mapRoadCache = {};
// A crossing's spot on the shared edge, snapped to a 40px grid. Both rooms use mapSeam's shared meeting point, so they
// snap it the same way and the road lines up exactly across the edge.
function mapRoadSnap(v, len) { return Math.max(MAP_ROAD_GRID, Math.min(len - MAP_ROAD_GRID, Math.round(v / MAP_ROAD_GRID) * MAP_ROAD_GRID)); }
const mapRoadRawCache = {};
function mapRoadRaw(key) {
  const r = rooms[key]; if (!r || !r.world || typeof neonWorldWalk !== 'function') return null;
  const rk = activeRegion + ':' + key; if (mapRoadRawCache[rk]) return mapRoadRawCache[rk];
  const [cx, cy] = r.world, patch = mapPatches(cx, cy), W = 800, H = 500, D = MAP_SEAM_DEPTH, G = MAP_ROAD_GRID;
  const exits = [];
  for (const dir of ['n', 's', 'e', 'w']) {
    const seen = new Set();
    for (const c of mapSeam(key, dir)) {
      const vert = dir === 'n' || dir === 's', m = mapRoadSnap(c.meet, vert ? W : H);
      if (seen.has(m)) continue; seen.add(m);
      // How far the street runs straight in from this edge (used for a dead end's length).
      let depth = D + 4; const len = vert ? H : W;
      for (; depth < len - D - 4; depth += 8) { const x = vert ? c.own : dir === 'w' ? depth : W - depth, y = vert ? (dir === 'n' ? depth : H - depth) : c.own; if (patch.at(x, y) < MAP_MIN_PATCH) break; }
      exits.push({ dir, vert, m, depth });
    }
  }
  if (!exits.length) return mapRoadRawCache[rk] = { exits, hub: [W / 2, H / 2] };
  // The hub: where the room's straight roads meet. Vertical roads set its x, horizontal ones its y; a room whose roads
  // all run one way meets them halfway (a dead end stops where its street stops).
  const V = exits.filter(e => e.vert), Hz = exits.filter(e => !e.vert), snapG = v => Math.round(v / G) * G, mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  let hx = V.length ? snapG(mean(V.map(e => e.m))) : null, hy = Hz.length ? snapG(mean(Hz.map(e => e.m))) : null;
  if (hy === null) hy = V.length === 1 ? (V[0].dir === 'n' ? Math.min(H - G, snapG(V[0].depth)) : Math.max(G, snapG(H - V[0].depth))) : H / 2;
  if (hx === null) hx = Hz.length === 1 ? (Hz[0].dir === 'w' ? Math.min(W - G, snapG(Hz[0].depth)) : Math.max(G, snapG(W - Hz[0].depth))) : W / 2;
  return mapRoadRawCache[rk] = { exits, hub: [hx, hy] };
}
// Round 355 (owner: "adjust the map roads so they never have these slight misalignments ... draw the roads so they are
// straight even if you need to move the road up or down"): rooms joined east-west share one hub height and rooms joined
// north-south share one hub column (the snapped median of their own hubs), and an edge with a single crossing is crossed
// on that line, so a road running through several rooms is one straight line with no jog at the seams.
const mapRoadAlignCache = {};
function mapRoadAlign() {
  if (mapRoadAlignCache[activeRegion]) return mapRoadAlignCache[activeRegion];
  const keys = Object.keys(rooms).filter(k => rooms[k] && rooms[k].world), parent = {};
  const find = (a) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  const groups = (axis) => {
    for (const k of keys) parent[k] = k;
    for (const k of keys) for (const d of axis === 'y' ? ['e'] : ['s']) {
      if (mapSeam(k, d).length !== 1) continue;
      const raw = rooms[k].exits[d], to = typeof raw === 'string' ? raw : raw && raw.to; if (to && parent[to] !== undefined) parent[find(k)] = find(to);
    }
    const members = {}; for (const k of keys) (members[find(k)] = members[find(k)] || []).push(k);
    const out = {};
    for (const list of Object.values(members)) {
      const vals = list.map(k => mapRoadRaw(k).hub[axis === 'y' ? 1 : 0]).sort((a, b) => a - b), med = vals[Math.floor(vals.length / 2)];
      for (const k of list) out[k] = med;
    }
    return out;
  };
  return mapRoadAlignCache[activeRegion] = { y: groups('y'), x: groups('x') };
}
function mapRoadNet(key) {
  const r = rooms[key]; if (!r || !r.world || typeof neonWorldWalk !== 'function') return null;
  const rk0 = activeRegion + ':' + key + ((activeRegion === 'city' || (typeof genLive === 'function' && genLive())) && typeof chronoSeed === 'function' ? ':' + chronoSeed() : ''); if (mapRoadCache[rk0]) return mapRoadCache[rk0];
  // Round 446: the generated city's map roads come from its own street plan (each door's road runs straight to the room's
  // crossing), not from tracing the ground that can be walked on: since Round 415 that is every sidewalk and yard, so the
  // trace found several "roads" per edge and drew jogs.
  if (typeof genLive === 'function' && genLive() && typeof cityGenPlan === 'function' && typeof chronoDoorCell === 'function') { const p = cityGenPlan(key); if (p) { const hub = [p.hub[0], p.hub[1] + 22], paths = [];
      for (const d of ['n', 's', 'e', 'w']) { if (!r.exits[d]) continue; const c = genWith(genTheme(), () => chronoDoorCell(chronoSeed(), key, d)) * 50 + 50, vert = d === 'n' || d === 's';
        const start = d === 'n' ? [c, -4] : d === 's' ? [c, 504] : d === 'w' ? [-4, c] : [804, c], pts = [start];
        if (vert ? c !== hub[0] : c !== hub[1]) pts.push(vert ? [c, hub[1]] : [hub[0], c]); // (a door off the crossing's line: a square corner; the grid keeps them on it)
        pts.push(hub); paths.push(pts); }
      return mapRoadCache[rk0] = { hub, paths }; } }
  const rk = activeRegion + ':' + key; if (mapRoadCache[rk]) return mapRoadCache[rk];
  const W = 800, H = 500, G = MAP_ROAD_GRID, base = mapRoadRaw(key); if (!base) return null;
  if (!base.exits.length) return mapRoadCache[rk] = { hub: base.hub, paths: [] };
  const al = mapRoadAlign(), hx = al.x[key] !== undefined ? al.x[key] : base.hub[0], hy = al.y[key] !== undefined ? al.y[key] : base.hub[1];
  // An edge with one crossing is crossed on the hub's own line (its neighbour shares that line), so the road is straight.
  const perEdge = {}; for (const e of base.exits) perEdge[e.dir] = (perEdge[e.dir] || 0) + 1;
  const exits = base.exits.map(e => perEdge[e.dir] === 1 ? { ...e, m: e.vert ? hx : hy } : e);
  const hub = [hx, hy];
  // Each road: straight in from the edge; if it must shift across to the hub's line, one 45° jog just inside the
  // edge; then straight on to the hub. Only straight lines and 45° angles.
  const paths = exits.map(e => {
    const sign = e.dir === 'n' || e.dir === 'w' ? 1 : -1, edge = e.dir === 'n' || e.dir === 'w' ? -4 : (e.vert ? H : W) + 4;
    const hubAlong = e.vert ? hx : hy, hubDepth = e.vert ? hy : hx, shift = hubAlong - e.m, P = (along, d) => e.vert ? [along, d] : [d, along];
    const pts = [P(e.m, edge)];
    if (shift) {
      const j0 = e.dir === 'n' || e.dir === 'w' ? G : (e.vert ? H : W) - G, j1 = j0 + sign * Math.abs(shift);
      if (sign * (hubDepth - j1) >= 0) { pts.push(P(e.m, j0), P(hubAlong, j1)); }
      else { pts.push(P(e.m, hubDepth)); } // too close to fit a jog: a square corner at the hub
    }
    pts.push(P(hubAlong, hubDepth));
    return pts;
  });
  return mapRoadCache[rk] = { hub, paths };
}
// The room's roads as drawable polylines: a room with just two roads (a straight run or a corner) is one continuous
// road through its hub, so the turn is rounded rather than notched.
function mapRoadLines(net, extra) {
  let lines = net.paths.slice();
  if (lines.length === 2) lines = [lines[0].concat(lines[1].slice(0, -1).reverse())];
  return lines.concat(extra || []).filter(p => p.length > 1);
}
// SVG path data for a room's roads, in room pixels: straight segments, each turn rounded (radius up to MAP_ROAD_R).
const MAP_ROAD_R = 56;
function mapRoadSvg(key, extra) {
  const net = mapRoadNet(key); if (!net) return '';
  const f = n => Math.round(n * 10) / 10;
  return mapRoadLines(net, extra).map(p => {
    let d = 'M' + f(p[0][0]) + ' ' + f(p[0][1]);
    for (let i = 1; i < p.length - 1; i++) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i], [cx, cy] = p[i + 1];
      const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by); if (!l1 || !l2) continue;
      const r = Math.min(MAP_ROAD_R, l1 / 2, l2 / 2);
      d += ' L' + f(bx - (bx - ax) / l1 * r) + ' ' + f(by - (by - ay) / l1 * r) + ' Q' + f(bx) + ' ' + f(by) + ' ' + f(bx + (cx - bx) / l2 * r) + ' ' + f(by + (cy - by) / l2 * r);
    }
    return d + ' L' + f(p[p.length - 1][0]) + ' ' + f(p[p.length - 1][1]);
  }).join(' ');
}
// Round 343 (owner): the room's interactable objects, each with its own painting, for small icons on the map.
function mapRoomObjects(key) {
  const out = [], add = (x, y, src, used, glyph) => { if (typeof x === 'number' && typeof y === 'number') out.push({ x, y, src, used: !!used, glyph }); };
  const poiSrc = p => { const art = typeof poiArt === 'function' ? poiArt(p) : null; return art ? 'assets/items/poi/' + art + '.webp' : null; };
  const glyph = p => { try { const d = poiDisplay(p); return d && d.icon; } catch (e) { return '◆'; } };
  const used = p => { try { return p.type !== 'merchant' && typeof poiUsed === 'function' && poiUsed(p); } catch (e) { return false; } };
  const p = typeof poiAt === 'function' ? poiAt(key) : null; if (p) add(p.x, p.y, poiSrc(p), used(p), glyph(p));
  const shop = typeof merchantRoom === 'function' ? merchantRoom() : null; if (shop && shop.key === key) add(shop.x, shop.y, poiSrc(shop), false, '🛒');
  if (typeof cardsmithRoom === 'function' && cardsmithRoom() === key && typeof cardsmithSpot === 'function') { const c = cardsmithSpot(key), cp = { type: 'cardsmith', key }; if (c) add(c.x, c.y, poiSrc(cp), false, '⚒'); }
  if (typeof cityNightsItems === 'function') for (const it of cityNightsItems(key)) add(it.x, it.y, poiSrc(it), used(it), glyph(it));
  if (typeof worldRelayItems === 'function') for (const it of worldRelayItems(key)) add(it.x, it.y, poiSrc(it), used(it), glyph(it)); // Round 345
  if (typeof questNpcItems === 'function') for (const it of questNpcItems(key)) add(it.x, it.y, poiSrc(it), false, glyph(it)); // Round 613: quest NPCs
  const chest = typeof chestFor === 'function' ? chestFor(key) : null;
  if (chest && !(state.chests || []).includes(chest.id)) {
    const art = typeof WORLD_CHEST_ART !== 'undefined' && WORLD_CHEST_ART[activeRegion];
    add(chest.x, chest.y, art ? 'assets/items/poi/' + art + '.webp' : 'assets/items/loot-chest.png', false, '▣');
  }
  const q = rooms[key] && rooms[key].relic;
  if (q && q[0] !== 'material' && !(typeof hasRelic === 'function' && hasRelic(q[0]))) add(q[3], q[4], typeof GEAR !== 'undefined' && GEAR[q[0]] && typeof gearArtPath === 'function' ? gearArtPath(q[0]) : null, false, q[2]);
  return out;
}
// Where an object goes on the schematic map: projected onto the nearest straight road, then set just past the kerb
// on the same side of the road as it stands in the room (so it keeps its place relative to the roads).
const MAP_ICON = 112;
function mapObjectSpot(net, o) {
  let best = null;
  for (const pts of net.paths) for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy; if (!L2) continue;
    const t = Math.max(0, Math.min(1, ((o.x - ax) * dx + (o.y - ay) * dy) / L2)), px = ax + dx * t, py = ay + dy * t, d = Math.hypot(o.x - px, o.y - py);
    if (!best || d < best.d) { const L = Math.sqrt(L2); let nx = -dy / L, ny = dx / L; if ((o.x - px) * nx + (o.y - py) * ny < 0) { nx = -nx; ny = -ny; } best = { d, px, py, nx, ny }; }
  }
  if (!best) return [o.x, o.y];
  const off = MAP_ROAD_W / 2 + 10 + MAP_ICON / 2;
  return [Math.max(MAP_ICON / 2, Math.min(800 - MAP_ICON / 2, best.px + best.nx * off)), Math.max(MAP_ICON / 2, Math.min(500 - MAP_ICON / 2, best.py + best.ny * off))];
}
const MAP_ROAD_STYLE = { shadow: 'rgba(0,0,0,.35)', kerb: '#cfe6ee', asphalt: '#36424f', dash: 'rgba(255,255,255,.9)' };
function mapRoadTile(key, onReady) {
  // Round 383: the generated Chronospire's map shows each room's real roads.
  if (activeRegion === 'chronospire' && typeof chronoMapTile === 'function' && !(typeof genLive === 'function' && genLive())) { const t = chronoMapTile(key, onReady); if (t) return t; }
  if (typeof genLive === 'function' && genLive() && typeof cityGenPlan === 'function') { cityGenEnsure(); const t = genWith(genTheme(), () => chronoMapTile(key, onReady)); if (t) return t; } // Round 387
  const r = rooms[key], net = mapRoadNet(key); if (!net) return null;
  const objs = mapRoomObjects(key), sig = objs.map(o => (o.src || o.glyph) + (o.used ? '·u' : '')).join('|');
  const ck = 'roads:' + activeRegion + ':' + key + ':' + sig; if (mapTileCache[ck]) return mapTileCache[ck];
  const W = 800, H = 500, tile = document.createElement('canvas'); tile.width = W; tile.height = H;
  const ctx = tile.getContext('2d'); if (!ctx) return null;
  ctx.fillStyle = MAP_PATH_STYLE.ground; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = MAP_PATH_STYLE.block;
  for (let y = 0; y < H; y += 40) for (let x = (y / 40) % 2 ? 20 : 0; x < W; x += 40) ctx.fillRect(x + 6, y + 6, 28, 28);
  const extra = [], diag = typeof worldDiagTable === 'function' ? worldDiagTable()[key] : null;
  // Round 345: diagonal walkways are drawn once, hub to hub, over the whole map by drawMapTerrain (not per room tile).
  const svg = mapRoadSvg(key, extra), lines = mapRoadLines(net, extra);
  const stroke = (style, width, dash, cap) => {
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = cap || 'square'; ctx.lineJoin = 'round';
    if (ctx.setLineDash) ctx.setLineDash(dash || []);
    if (typeof Path2D === 'function') ctx.stroke(new Path2D(svg));
    else for (const pts of lines) { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.stroke(); }
  };
  // Round 343 (owner's example): dark asphalt roads with a pale kerb on each side and a white dashed centre line.
  stroke(MAP_ROAD_STYLE.shadow, MAP_ROAD_W + 26); stroke(MAP_ROAD_STYLE.kerb, MAP_ROAD_W + 14); stroke(MAP_ROAD_STYLE.asphalt, MAP_ROAD_W);
  stroke(MAP_ROAD_STYLE.dash, 4, [18, 16], 'butt');
  if (ctx.setLineDash) ctx.setLineDash([]);
  // Small paintings of the room's objects beside the roads (dimmed once used).
  let complete = true; const placed = [];
  for (const o of objs) {
    let [x, y] = mapObjectSpot(net, o);
    for (const q of placed) if (Math.hypot(q[0] - x, q[1] - y) < MAP_ICON) x = Math.min(W - MAP_ICON / 2, x + MAP_ICON); // nudge apart
    placed.push([x, y]);
    ctx.globalAlpha = o.used ? 0.45 : 1;
    const img = o.src && typeof Image !== 'undefined' ? mapImage(o.src, onReady) : null;
    if (img && img.complete && img.naturalWidth) {
      const k = MAP_ICON / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      ctx.fillStyle = 'rgba(5,10,16,.55)'; ctx.beginPath(); if (ctx.ellipse) ctx.ellipse(x, y + h / 2 - 4, w * 0.42, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
    } else {
      if (img) complete = false;
      ctx.fillStyle = '#16222e'; ctx.strokeStyle = MAP_ROAD_STYLE.kerb; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, MAP_ICON / 2 - 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (o.glyph) { ctx.fillStyle = '#eaf6ff'; ctx.font = '700 30px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.glyph, x, y + 1); }
    }
    ctx.globalAlpha = 1;
  }
  if (complete) mapTileCache[ck] = tile;
  return tile;
}
function mapPathTile(key, onReady) {
  const r = rooms[key]; if ((activeRegion !== 'city' && activeRegion !== 'elaris' && !TILE_REGIONS[activeRegion]) || !r || !r.world || typeof neonWorldWalk !== 'function') return null;
  return mapRoadTile(key, onReady); // Round 343: every world's map shows its main roads as vector paths
  const ck = 'paths:' + activeRegion + ':' + key; if (mapTileCache[ck]) return mapTileCache[ck];
  const W = 800, H = 500, C = 8, D = MAP_SEAM_DEPTH, [cx, cy] = r.world, tile = document.createElement('canvas'); tile.width = W; tile.height = H;
  const ctx = tile.getContext('2d'); if (!ctx) return null;
  ctx.fillStyle = MAP_PATH_STYLE.ground; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = MAP_PATH_STYLE.block; // faint city blocks between the streets
  for (let y = 0; y < H; y += 40) for (let x = (y / 40) % 2 ? 20 : 0; x < W; x += 40) ctx.fillRect(x + 6, y + 6, 28, 28);
  const walk = (x, y) => neonWorldWalk(cx * 800 + x, cy * 500 + y);
  // Street cells, trimmed back from all four edges.
  const cells = [];
  const patch = mapPatches(cx, cy);
  for (let y = C / 2; y < H; y += C) for (let x = C / 2; x < W; x += C) if (patch.at(x, y) >= MAP_MIN_PATCH) cells.push(x, y);
  const inner = [];
  for (let i = 0; i < cells.length; i += 2) { const x = cells[i], y = cells[i + 1]; if ([[-C, 0], [C, 0], [0, -C], [0, C], [-C, -C], [C, C], [-C, C], [C, -C]].every(([dx, dy]) => walk(x + dx, y + dy))) inner.push(x, y); }
  // One connector per crossing, from the trimmed street to the shared meeting point on the edge.
  const links = [];
  for (const dir of ['n', 's', 'e', 'w']) for (const c of mapSeam(key, dir)) {
    const pt = (depth, along) => dir === 'w' ? [depth, along] : dir === 'e' ? [W - depth, along] : dir === 'n' ? [along, depth] : [along, H - depth];
    links.push({ width: c.width, pts: [pt(D + 4, c.own), pt(D - 6, c.own), pt(10, c.meet), pt(-4, c.meet)] });
  }
  // Round 276: a diagonal road's door gets a connector from the nearest street (the edge trim cuts it off);
  // drawMapTerrain then joins the two doors across the cut room.
  const diag = typeof worldDiagTable === 'function' ? worldDiagTable()[key] : null;
  if (diag) for (const [dir, d] of Object.entries(diag)) { const a = mapDiagAnchor(key, d); if (a && rooms[d.to] && r.exits[dir]) links.push({ width: 30, pts: a }); }
  const dabs = (style, rad, list) => { ctx.fillStyle = style; ctx.beginPath(); for (let i = 0; i < list.length; i += 2) { ctx.moveTo(list[i] + rad, list[i + 1]); ctx.arc(list[i], list[i + 1], rad, 0, Math.PI * 2); } ctx.fill(); };
  const strokes = (style, extra) => { ctx.strokeStyle = style; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (const l of links) { ctx.lineWidth = Math.max(2, l.width + extra); ctx.beginPath(); ctx.moveTo(...l.pts[0]); for (const p of l.pts.slice(1)) ctx.lineTo(...p); ctx.stroke(); } };
  // Neon outline: a soft glow, a bright rim, then the dark street surface inset from it.
  dabs(MAP_PATH_STYLE.glow, C * 1.5, cells); strokes(MAP_PATH_STYLE.glow, 2 * C);
  dabs(MAP_PATH_STYLE.edge, C * 0.95, cells); strokes(MAP_PATH_STYLE.edge, 0);
  dabs(MAP_PATH_STYLE.street, C * 0.95, inner); strokes(MAP_PATH_STYLE.street, -2 * C);
  return mapTileCache[ck] = tile;
}
// A joined district's single painting, spanning all of its cells.
function mapAreaTile(area, onReady) {
  const ck = activeRegion + ':' + area.cells.join('|'); if (mapTileCache[ck]) return mapTileCache[ck];
  let texture = areaPaintings[area.art];
  if (!texture) { texture = new Image(); areaPaintings[area.art] = texture; texture.src = 'assets/environment/areas/' + area.art + '.webp'; }
  if (!(texture.complete && texture.naturalWidth)) { whenImageLoads(texture, onReady); return null; }
  const canvas = document.createElement('canvas'); canvas.width = area.width; canvas.height = area.height;
  paintJoinedArea(canvas, area, texture);
  return mapTileCache[ck] = canvas;
}
function mapBounds() {
  // Same framing as showMap: explored rooms plus one ring, clamped to the world.
  const keys = Object.keys(rooms), vis = keys.filter(k => state.visited.includes(k)), b = vis.length ? vis : [state.room];
  const X = k => Number(k.split(',')[0]), Y = k => Number(k.split(',')[1]);
  return {
    minX: Math.max(Math.min(...b.map(X)) - 1, Math.min(...keys.map(X))), maxX: Math.min(Math.max(...b.map(X)) + 1, Math.max(...keys.map(X))),
    minY: Math.max(Math.min(...b.map(Y)) - 1, Math.min(...keys.map(Y))), maxY: Math.min(Math.max(...b.map(Y)) + 1, Math.max(...keys.map(Y))),
  };
}
// Per-world look for the frontier of the explored area and the fog beyond it.
const MAP_THEME = {
  city: { fog: '#05080d', grid: 'rgba(80,170,230,.07)', rim: '#38d6ff', barrier: ['#ff5a6e', '#2a0f16'] },
  elaris: { fog: '#040a06', grid: 'rgba(120,220,140,.05)', rim: '#9dff8a', barrier: ['#7a4b26', '#2b1a0c'] },
  vespera: { fog: '#06060d', grid: 'rgba(160,140,255,.06)', rim: '#b9a2ff', barrier: ['#ffcf5a', '#2a2208'] },
  chronospire: { fog: '#0a0705', grid: 'rgba(255,200,120,.06)', rim: '#ffcc66', barrier: ['#ffcc66', '#2a1d08'] },
};
const MAP_SIDES = { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] };
// A smooth curve through the points (midpoint quadratic smoothing).
function mapCurve(c, pts, move = true) {
  if (move) c.moveTo(...pts[0]); else c.lineTo(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  c.lineTo(...pts[pts.length - 1]);
}
// tileW is the on-screen device-pixel width of one room, so the terrain is
// drawn 1:1 with the screen (sharp at any zoom) and always at exactly 16:10.
function drawMapTerrain(canvasEl, tileW, bounds) {
  const { minX, maxX, minY, maxY } = bounds || mapBounds(), cols = maxX - minX + 1.8, rows = maxY - minY + 1.8;
  let TW = Math.round(tileW || MAP_TILE_W * 0.64);
  TW = Math.max(64, Math.min(TW, Math.floor(Math.sqrt(MAP_MAX_PIXELS / (cols * rows * 0.625)))));
  const TH = TW * 0.625, k = TW / 256; // k scales the hand-tuned edge sizes
  const W = Math.round(cols * TW), H = Math.round(rows * TH), theme = MAP_THEME[activeRegion] || MAP_THEME.city;
  canvasEl.width = W; canvasEl.height = H;
  const ctx = canvasEl.getContext('2d'); if (!ctx) return;
  // Round 536: tiles that finish loading ask for a redraw; a burst of them (a whole world's tiles arriving at once) is one
  // redraw on the next frame, not one full redraw per tile
  const redraw = () => { if (canvasEl.mapRedrawQueued) return; canvasEl.mapRedrawQueued = true;
    const go = () => { canvasEl.mapRedrawQueued = false; if (canvasEl.isConnected) drawMapTerrain(canvasEl, tileW, bounds); };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(go); else setTimeout(go, 16); };
  const at = (x, y) => [(x - minX + 0.4) * TW, (y - minY + 0.4) * TH];
  // Round 536: only the rooms in the window (and one beyond, for the seams): the minimap shows 3x3 rooms, and it used to
  // build every explored room's tile in the world (all 51 in God Mode), which stalled the first frame in a new world
  const inView = k => { const [x, y] = k.split(',').map(Number); return x >= minX - 1 && x <= maxX + 1 && y >= minY - 1 && y <= maxY + 1; };
  const explored = new Set(Object.keys(rooms).filter(k => state.visited.includes(k) && inView(k)));
  const K = (x, y) => x + ',' + y, XY = k => k.split(',').map(Number);
  const sameArea = (a, b) => { const A = joinedArea(a); return A.cells.length > 1 && A.cells.includes(b); };
  // Each explored cell's art (a whole room tile, or its slice of a district painting).
  const source = {};
  for (const key of explored) {
    const area = joinedArea(key);
    if (area.art && area.cells.length > 1) {
      const tile = mapAreaTile(area, redraw); if (!tile) continue;
      const [kx, ky] = XY(key); source[key] = { img: tile, sx: (kx - area.left) * tile.width / (area.width / 800), sy: (ky - area.top) * tile.height / (area.height / 500), sw: tile.width / (area.width / 800), sh: tile.height / (area.height / 500) };
    } else { const tile = mapPathTile(key, redraw) || mapRoomTile(key, redraw); if (tile) source[key] = { img: tile, sx: 0, sy: 0, sw: tile.width, sh: tile.height }; }
  }
  // 1) Fog beyond the frontier: dark ground with a faint survey grid.
  ctx.fillStyle = theme.fog; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = theme.grid; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += TW / 4) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += TH / 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // 2) The explored land is built on its own layer so its edges can be shaped.
  const land = document.createElement('canvas'); land.width = W; land.height = H;
  const L = land.getContext('2d'); if (!L) return;
  for (const [key, s] of Object.entries(source)) { const [x, y] = at(...XY(key)); L.drawImage(s.img, s.sx, s.sy, s.sw, s.sh, x, y, TW, TH); }
  // 3) Seams: where two explored rooms touch, each one's edge is mirrored a
  //    short way into its neighbour and faded out, so the two pictures
  //    cross-fade instead of meeting at a hard line. Mirroring keeps every road
  //    exactly where it is, so streets run straight through the join.
  const O = Math.round(26 * k), strip = document.createElement('canvas'), S = strip.getContext('2d');
  for (const [key, s] of Object.entries(source)) { if (rooms[key] && rooms[key].world) continue; // Round 91: the painted world is already continuous
    const [kx, ky] = XY(key), [x, y] = at(kx, ky), fx = s.sw / TW, fy = s.sh / TH;
    for (const [side, [dx, dy]] of Object.entries(MAP_SIDES)) {
      const n = K(kx + dx, ky + dy); if (!source[n] || sameArea(key, n)) continue;
      const horiz = dx !== 0; strip.width = horiz ? O : TW; strip.height = horiz ? TH : O;
      S.clearRect(0, 0, strip.width, strip.height); S.save();
      // Source edge band of the tile, flipped across the shared edge.
      if (horiz) { S.translate(O, 0); S.scale(-1, 1); S.drawImage(s.img, s.sx + (dx > 0 ? s.sw - O * fx : 0), s.sy, O * fx, s.sh, 0, 0, O, TH); }
      else { S.translate(0, O); S.scale(1, -1); S.drawImage(s.img, s.sx, s.sy + (dy > 0 ? s.sh - O * fy : 0), s.sw, O * fy, 0, 0, TW, O); }
      S.restore();
      S.globalCompositeOperation = 'destination-in';
      const g = horiz ? S.createLinearGradient(dx > 0 ? 0 : O, 0, dx > 0 ? O : 0, 0) : S.createLinearGradient(0, dy > 0 ? 0 : O, 0, dy > 0 ? O : 0);
      g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); S.fillStyle = g; S.fillRect(0, 0, strip.width, strip.height);
      S.globalCompositeOperation = 'source-over';
      L.drawImage(strip, dx > 0 ? x + TW : dx < 0 ? x - O : x, dy > 0 ? y + TH : dy < 0 ? y - O : y);
    }
  }
  // 4) Closed roads: two explored rooms side by side with no exit between them
  //    get a barricade where their roads would meet, so a continuous-looking
  //    street never lies about a connection.
  for (const key of Object.keys(source)) { if (rooms[key] && rooms[key].world) continue; // Round 91: the painted world is already continuous
    const [kx, ky] = XY(key), [x, y] = at(kx, ky), ex = rooms[key].exits;
    for (const side of ['e', 's']) {
      const [dx, dy] = MAP_SIDES[side], n = K(kx + dx, ky + dy);
      if (!source[n] || sameArea(key, n)) continue;
      const linked = Object.values(ex).some(e => (typeof e === 'string' ? e : e.to) === n); if (linked) continue;
      L.save(); L.translate(side === 'e' ? x + TW : x + TW / 2, side === 'e' ? y + TH / 2 : y + TH); if (side === 'e') L.rotate(Math.PI / 2);
      const bw = TW * 0.2, bh = 7 * k; L.fillStyle = theme.barrier[1]; L.fillRect(-bw / 2 - 2, -bh / 2 - 2, bw + 4, bh + 4);
      for (let i = 0; i < 6; i++) { L.fillStyle = i % 2 ? theme.barrier[1] : theme.barrier[0]; L.fillRect(-bw / 2 + i * bw / 6, -bh / 2, bw / 6, bh); }
      L.restore();
    }
  }
  // 5) Frontier: every edge that faces unexplored ground is torn into a
  //    ragged, seeded line; the band inside it is dimmed and blurred in step 6.
  // Each frontier edge ends exactly where its neighbouring edge begins (a fixed
  // inset at the ends, jitter only in between), so the frontier is one unbroken shape
  // that turns cleanly around outer and inner corners.
  const F = 64 * k, D0 = 11 * k, fades = [], has = (x, y) => !!source[K(x, y)];
  L.globalCompositeOperation = 'destination-out';
  for (const key of Object.keys(source)) {
    const [kx, ky] = XY(key), [x, y] = at(kx, ky), rand = seeded(hashSeed(activeRegion + key + 'frontier'));
    for (const [side, [dx, dy]] of Object.entries(MAP_SIDES)) {
      if (has(kx + dx, ky + dy)) continue;
      const horiz = dx !== 0; // a vertical edge (east/west side) when horiz
      // Along-edge axis: neighbours before/after this tile on the same frontier.
      const [ax, ay] = horiz ? [0, 1] : [1, 0], base = horiz ? y : x, span = horiz ? TH : TW;
      const endOffset = sgn => {
        const nx = kx + ax * sgn, ny = ky + ay * sgn;
        if (!has(nx, ny)) return sgn < 0 ? D0 : span - D0;             // outer corner
        if (!has(nx + dx, ny + dy)) return sgn < 0 ? 0 : span;          // frontier continues straight
        return sgn < 0 ? -D0 : span + D0;                               // inner corner
      };
      const s0 = endOffset(-1), s1 = endOffset(1), steps = 9, pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, along = base + s0 + (s1 - s0) * t;
        const d = i === 0 || i === steps ? D0 : (6 + rand() * 12 + Math.sin(t * Math.PI * 3 + rand()) * 3) * k;
        pts.push(horiz ? [dx > 0 ? x + TW - d : x + d, along] : [along, dy > 0 ? y + TH - d : y + d]);
      }
      const edge = horiz ? (dx > 0 ? x + TW : x) : (dy > 0 ? y + TH : y), a0 = Math.min(base, base + s0), a1 = Math.max(base + span, base + s1); // outer corners erase all the way to the tile corner
      // Erase beyond the ragged line…
      L.beginPath(); mapCurve(L, pts);
      if (horiz) { L.lineTo(edge, a1); L.lineTo(edge, a0); } else { L.lineTo(a1, edge); L.lineTo(a0, edge); }
      L.closePath(); L.fillStyle = '#000'; L.fill();
      // The band just inside it fades later, on the sharp layer only.
      fades.push({ horiz, dx, dy, x, y, edge, a0, a1 });
    }
  }
  L.globalCompositeOperation = 'source-over';
  // 6) Soft, dim frontier (no outline): a blurred, darkened copy of the land
  //    sits underneath, and the sharp land fades out over it near the edges,
  //    so explored ground melts into the fog. The blur is a down-and-up scale,
  //    which works in every browser.
  const small = document.createElement('canvas'), q = Math.max(4, Math.round(8 * k)); small.width = Math.max(1, Math.round(W / q)); small.height = Math.max(1, Math.round(H / q));
  const SM = small.getContext('2d'); SM.imageSmoothingEnabled = true; SM.drawImage(land, 0, 0, small.width, small.height);
  SM.globalCompositeOperation = 'source-atop'; SM.fillStyle = 'rgba(0,0,0,.5)'; SM.fillRect(0, 0, small.width, small.height);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(small, 0, 0, W, H); ctx.restore();
  L.globalCompositeOperation = 'destination-out';
  for (const f of fades) {
    const { horiz, dx, dy, x, y, edge, a0, a1 } = f, sign = horiz ? -dx : -dy, far = edge + sign * F;
    const g = horiz ? L.createLinearGradient(edge, 0, far, 0) : L.createLinearGradient(0, edge, 0, far);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.35, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g;
    const lo = Math.min(edge, far), hi = Math.max(edge, far);
    if (horiz) L.fillRect(lo, a0, hi - lo, a1 - a0); else L.fillRect(a0, lo, a1 - a0, hi - lo);
  }
  L.globalCompositeOperation = 'source-over';
  ctx.drawImage(land, 0, 0);
  // Round 276: a diagonal road crosses a cut room, which the frontier above fades out. Draw it again on top,
  // in the street style, from one room's street through both doors to the other's street. The doors need
  // not line up: the line simply joins them.
  if (typeof worldDiagTable === 'function') {
    const sxr = TW / 800, syr = TH / 500, done = new Set();
    for (const [key, t] of Object.entries(worldDiagTable())) for (const [dir, d] of Object.entries(t)) {
      if (!source[key] || !source[d.to] || !rooms[key] || !rooms[key].exits[dir]) continue;
      const id = [key, d.to].sort().join('|'); if (done.has(id)) continue; done.add(id);
      const back = worldDiagTable()[d.to] && Object.values(worldDiagTable()[d.to]).find(e => e.to === key);
      // Round 343/345: a diagonal walkway is one straight asphalt road between the two rooms' hubs.
      const na = mapRoadNet(key), nb = mapRoadNet(d.to); if (!na || !nb || !back) continue;
      const door = q => [Math.max(0, Math.min(800, q.x)), Math.max(0, Math.min(500, q.y))];
      const P = (k2, q) => { const [x0, y0] = at(...XY(k2)); return [x0 + q[0] * sxr, y0 + q[1] * syr]; };
      const pts = [P(key, na.hub), P(d.to, nb.hub)]; // one straight road hub to hub across the cut corner (no kink at the doors)
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [style, w, dash] of [[MAP_ROAD_STYLE.shadow, MAP_ROAD_W + 26], [MAP_ROAD_STYLE.kerb, MAP_ROAD_W + 14], [MAP_ROAD_STYLE.asphalt, MAP_ROAD_W], [MAP_ROAD_STYLE.dash, 4, [18, 16]]]) {
        ctx.strokeStyle = style; ctx.lineWidth = Math.max(1, w * sxr); if (ctx.setLineDash) ctx.setLineDash(dash ? dash.map(v => v * sxr) : []);
        ctx.beginPath(); ctx.moveTo(...pts[0]); for (const q of pts.slice(1)) ctx.lineTo(...q); ctx.stroke();
      }
      if (ctx.setLineDash) ctx.setLineDash([]);
      ctx.restore();
    }
  }
  // Where you are.
  const [hx, hy] = at(...XY(state.room));
  ctx.save(); ctx.strokeStyle = '#ffd27acc'; ctx.lineWidth = 5 * k; ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 18 * k;
  ctx.strokeRect(hx + 3 * k, hy + 3 * k, TW - 6 * k, TH - 6 * k); ctx.restore();
}
// --- Zoom ---
// The map keeps its own zoom between openings. Zooming resizes the map
// (labels stay readable at their normal size) and redraws the terrain at the
// new on-screen resolution so it stays sharp.
let mapZoom = 1;
try { mapZoom = Number(localStorage.getItem('aethercede-map-zoom')) || 1; } catch (e) { mapZoom = 1; }
const MAP_ZOOM_MIN = 0.3, MAP_ZOOM_MAX = 3;
function applyMapZoom(map, scroller, zoom, focus) {
  zoom = Math.max(MAP_ZOOM_MIN, Math.min(MAP_ZOOM_MAX, zoom));
  const baseW = Number(map.dataset.baseW), baseH = Number(map.dataset.baseH);
  // Keep the point under the cursor (or the centre) where it is.
  const fx = focus ? focus.x : scroller.clientWidth / 2, fy = focus ? focus.y : scroller.clientHeight / 2;
  const relX = (scroller.scrollLeft + fx) / (map.offsetWidth || 1), relY = (scroller.scrollTop + fy) / (map.offsetHeight || 1);
  mapZoom = zoom; try { localStorage.setItem('aethercede-map-zoom', String(zoom)); } catch (e) { /* private mode */ }
  map.style.width = Math.round(baseW * zoom) + 'px'; map.style.height = Math.round(baseH * zoom) + 'px';
  // Round 276: below 60% the room labels shrink with the map, so a phone (which fits the map at ~30%) shows the
  // same picture as a desktop instead of a wall of overlapping labels.
  map.style.setProperty('--map-label-scale', String(Math.min(1, zoom / 0.6)));
  scroller.scrollLeft = relX * map.offsetWidth - fx; scroller.scrollTop = relY * map.offsetHeight - fy;
  const label = document.querySelector('.map-zoom-level'); if (label) label.textContent = Math.round(zoom * 100) + '%';
  clearTimeout(applyMapZoom.timer);
  applyMapZoom.timer = setTimeout(() => { const t = map.querySelector('.map-terrain'); if (t) drawMapTerrain(t, mapTileScreenWidth(map)); }, 140);
}
function mapTileScreenWidth(map) {
  const { minX, maxX } = mapBounds(), dpr = (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1;
  return (map.offsetWidth || Number(map.dataset.baseW) * mapZoom) / (maxX - minX + 1.8) * dpr;
}
const showMapBeforeTerrain = showMap;
showMap = function () {
  showMapBeforeTerrain();
  const map = document.querySelector && document.querySelector('.map-canvas'); if (!map || !state) return;
  const scroller = map.parentElement;
  map.classList.add('map-city');
  // Base size = the 16:10 grid the map was laid out on (never stretched to fill).
  map.dataset.baseW = parseFloat(map.style.width) || 0; map.dataset.baseH = parseFloat(map.style.height) || 0;
  const terrain = document.createElement('canvas'); terrain.className = 'map-terrain'; terrain.setAttribute('aria-hidden', 'true');
  map.prepend(terrain);
  // Zoom controls just above the map.
  if (scroller && scroller.before) {
    const bar = document.createElement('div'); bar.className = 'map-zoom';
    bar.innerHTML = '<button type="button" class="map-zoom-out" aria-label="Zoom out">−</button><span class="map-zoom-level">100%</span><button type="button" class="map-zoom-in" aria-label="Zoom in">+</button><button type="button" class="map-zoom-reset">Fit</button><small>Scroll or pinch to zoom · drag to move</small>';
    scroller.before(bar);
    bar.querySelector('.map-zoom-in').onclick = () => applyMapZoom(map, scroller, mapZoom * 1.25);
    bar.querySelector('.map-zoom-out').onclick = () => applyMapZoom(map, scroller, mapZoom / 1.25);
    bar.querySelector('.map-zoom-reset').onclick = () => {
      const fit = Math.min(scroller.clientWidth / Number(map.dataset.baseW), scroller.clientHeight / Number(map.dataset.baseH));
      applyMapZoom(map, scroller, fit);
    };
    if (scroller.addEventListener) {
      // Round 640 (owner: "zoom in and out on the map using the scroll wheel"): the wheel zooms around the cursor (it used
      // to need Ctrl); trackpad pinches arrive the same way. Shift + wheel and a sideways trackpad swipe still scroll, and
      // dragging with the mouse moves the map.
      scroller.addEventListener('wheel', e => {
        if (e.shiftKey || (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY))) return; e.preventDefault();
        const r = scroller.getBoundingClientRect();
        applyMapZoom(map, scroller, mapZoom * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.004), { x: e.clientX - r.left, y: e.clientY - r.top });
      }, { passive: false });
      let drag = null; // (mouse only: touch screens pan natively; capture starts only once it moves, so taps still click)
      scroller.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, l: scroller.scrollLeft, t: scroller.scrollTop, moved: false }; });
      scroller.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        if (!drag.moved) { drag.moved = true; scroller.classList.add('map-dragging'); try { scroller.setPointerCapture(e.pointerId); } catch (er) { /* fine */ } }
        scroller.scrollLeft = drag.l - dx; scroller.scrollTop = drag.t - dy; });
      const endDrag = () => { if (drag && drag.moved) { scroller.classList.remove('map-dragging'); const stop = ev => { ev.stopPropagation(); ev.preventDefault(); }; scroller.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => scroller.removeEventListener('click', stop, { capture: true }), 0); } drag = null; };
      scroller.addEventListener('pointerup', endDrag); scroller.addEventListener('pointercancel', endDrag);
      // Two-finger pinch on touch screens.
      let pinch = null;
      const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
      scroller.addEventListener('touchstart', e => { if (e.touches.length === 2) pinch = { d: dist(e.touches), z: mapZoom }; }, { passive: true });
      scroller.addEventListener('touchmove', e => {
        if (!pinch || e.touches.length !== 2) return; e.preventDefault();
        const r = scroller.getBoundingClientRect(), cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left, cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;
        applyMapZoom(map, scroller, pinch.z * dist(e.touches) / pinch.d, { x: cx, y: cy });
      }, { passive: false });
      scroller.addEventListener('touchend', () => { pinch = null; });
    }
  }
  map.style.width = Math.round(Number(map.dataset.baseW) * mapZoom) + 'px'; map.style.height = Math.round(Number(map.dataset.baseH) * mapZoom) + 'px';
  const label = document.querySelector('.map-zoom-level'); if (label) label.textContent = Math.round(mapZoom * 100) + '%';
  drawMapTerrain(terrain, mapTileScreenWidth(map));
  const here = map.querySelector('.current-room'); if (here && here.scrollIntoView) here.scrollIntoView({ block: 'center', inline: 'center' });
};
// Round 124: the minimap draws the same terrain as the large map (street art,
// fog, ragged frontier, gold frame on your room), framed on the rooms around you.
// It is redrawn only when the room or the explored set changes.
let minimapTerrain = null, minimapTerrainKey = '';
function minimapBounds() {
  const keys = Object.keys(rooms), X = k => Number(k.split(',')[0]), Y = k => Number(k.split(',')[1]), [cx, cy] = state.room.split(',').map(Number);
  const lo = (v, all) => Math.max(v - 1, Math.min(...all)), hi = (v, all) => Math.min(v + 1, Math.max(...all));
  return { minX: lo(cx, keys.map(X)), maxX: hi(cx, keys.map(X)), minY: lo(cy, keys.map(Y)), maxY: hi(cy, keys.map(Y)) };
}
if (typeof renderMinimap === 'function') {
  const renderMinimapBeforeTerrain = renderMinimap;
  renderMinimap = function () {
    renderMinimapBeforeTerrain();
    const box = typeof $ === 'function' && $('minimap'), grid = box && box.querySelector && box.querySelector('.minimap-grid');
    if (!grid || !grid.replaceWith || !state || !rooms[state.room]) return;
    const b = minimapBounds(), key = [activeRegion, state.room, state.visited.length, b.minX, b.maxX, b.minY, b.maxY].join('|');
    if (!minimapTerrain || minimapTerrainKey !== key) {
      const c = document.createElement('canvas'); c.className = 'minimap-terrain'; c.setAttribute('aria-hidden', 'true');
      const dpr = (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1;
      try { drawMapTerrain(c, 190 / (b.maxX - b.minX + 1.8) * dpr * 1.5, b); } catch (e) { return; }
      minimapTerrain = c; minimapTerrainKey = key;
    }
    grid.replaceWith(minimapTerrain);
    const legend = box.querySelector('.mini-legend'); if (legend) legend.textContent = 'Gold frame: you are here';
  };
}
const mapTerrainStyles = document.createElement('style');
mapTerrainStyles.textContent = '.map-canvas.map-city{background:#070b10;min-width:0;flex:none}'
  + '.map-dragging{cursor:grabbing!important;user-select:none}.map-dragging *{cursor:grabbing!important}' + '.map-zoom{display:flex;align-items:center;gap:6px;margin:0 0 6px}.map-zoom button{min-width:32px;padding:3px 10px}.map-zoom .map-zoom-level{min-width:46px;text-align:center;font:12px system-ui;color:#bfe6ff}.map-zoom small{opacity:.6;margin-left:6px}'
  + '.minimap-terrain{display:block;width:190px;height:auto;border-radius:4px}@media(max-width:720px){.minimap-terrain{width:140px}}'
  + '.map-terrain{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;image-rendering:auto}'
  + '.map-city .map-links{z-index:1}'
  + '.map-city .panel{scale:var(--map-label-scale,1);transform-origin:50% 50%}'
  + '.map-city .panel{z-index:2;width:auto!important;height:auto!important;min-width:0;min-height:0;padding:5px 9px 4px;text-align:center;background:rgba(7,13,20,.4);border-color:#5d86a066;border-radius:8px;box-shadow:0 2px 10px #000a;backdrop-filter:blur(2px)}'
  + '.map-city .panel b{display:block;font-size:11px;white-space:nowrap}'
  + '.map-city .panel small{font-size:9px}'
  // Roads are visible in the art now, so the connection lines become thin dotted guides.
  + '.map-city .map-link{vector-effect:non-scaling-stroke;stroke-width:2.5px;stroke-dasharray:2px 6px;opacity:.3;stroke:#bfe6ff}'
  + '.map-city .map-link.locked{stroke:#ff8a9a;stroke-dasharray:2px 4px}'
  + '.map-city .map-link.map-stub{opacity:.3;stroke:#bfe6ff}';
document.head.append(mapTerrainStyles);

// =====================================================================
// Round 540 (owner: "make sure the room text is not over the road, have it above a road in all rooms"): after the Map
// screen is drawn (and after each zoom, since the labels keep their size while the map scales), each room's label moves to
// the nearest spot near the room's crossing where its whole box is off the road and a road runs just below it. Roads are
// the room's floor in the generated worlds (the shapes their map tiles draw) and the map's road paths elsewhere.
// =====================================================================
function mapLabelRoad(key) {
  let p = null;
  try { if (activeRegion === 'chronospire' && typeof chronoPlan === 'function' && !(typeof genLive === 'function' && genLive())) p = chronoPlan(key); else if (typeof genLive === 'function' && genLive() && typeof cityGenPlan === 'function') p = cityGenPlan(key); } catch (e) { p = null; }
  if (p && p.floor && typeof FG_CELL !== 'undefined') return { hub: p.hub ? [p.hub[0], p.hub[1]] : [400, 250], at: (x, y) => x >= 0 && y >= 0 && x < 800 && y < 500 && !!p.floor[Math.floor(y / FG_CELL) * FG_COLS + Math.floor(x / FG_CELL)] };
  const net = typeof mapRoadNet === 'function' ? mapRoadNet(key) : null; if (!net || !net.paths || !net.paths.length) return null;
  const half = MAP_ROAD_W / 2 + 4, segs = []; for (const pts of net.paths) for (let i = 1; i < pts.length; i++) segs.push([pts[i - 1], pts[i]]);
  const near = (x, y) => segs.some(([[ax, ay], [bx, by]]) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0; return Math.hypot(x - ax - dx * t, y - ay - dy * t) < half; });
  return { hub: net.hub || [400, 250], at: (x, y) => x >= 0 && y >= 0 && x < 800 && y < 500 && near(x, y) };
}
// The label's centre in room pixels (800x500), for a label w x h room pixels: off the road, a road within 18px below it,
// inside the room, as near as can be to a point just above the room's crossing. null when no such spot exists.
function mapLabelSpot(key, w, h) {
  const road = mapLabelRoad(key); if (!road) return null;
  const [hx, hy] = road.hub, want = [hx, hy - 30 - h / 2];
  const off = (cx, cy) => { for (let y = cy - h / 2; y <= cy + h / 2 + 0.1; y += Math.max(3, h / 4)) for (let x = cx - w / 2; x <= cx + w / 2 + 0.1; x += Math.max(4, w / 8)) if (road.at(x, y)) return false; return true; };
  const above = (cx, cy) => { for (let g = 3; g <= 18; g += 3) for (const dx of [-w / 4, 0, w / 4]) if (road.at(cx + dx, cy + h / 2 + g)) return true; return false; };
  let best = null, bd = Infinity;
  for (let cy = Math.ceil(h / 2) + 2; cy <= 498 - h / 2; cy += 4) for (let cx = Math.ceil(w / 2) + 2; cx <= 798 - w / 2; cx += 6) {
    const d = Math.hypot(cx - want[0], (cy - want[1]) * 1.5); if (d >= bd) continue;
    if (off(cx, cy) && above(cx, cy)) { bd = d; best = [cx, cy]; } }
  if (best) return best;
  // (a room whose roads only run north-south has no road to stand above inside it: beside one, off it)
  const beside = (cx, cy) => { for (let g = 3; g <= 18; g += 3) for (const [x, y] of [[cx - w / 2 - g, cy], [cx + w / 2 + g, cy], [cx, cy - h / 2 - g]]) if (road.at(x, y)) return true; return false; };
  for (let cy = Math.ceil(h / 2) + 2; cy <= 498 - h / 2; cy += 4) for (let cx = Math.ceil(w / 2) + 2; cx <= 798 - w / 2; cx += 6) {
    const d = Math.hypot(cx - want[0], (cy - want[1]) * 1.5); if (d >= bd) continue;
    if (off(cx, cy) && beside(cx, cy)) { bd = d; best = [cx, cy]; } }
  return best;
}
function placeMapLabels() {
  const modal = typeof document !== 'undefined' && document.getElementById && document.getElementById('menuModal'); if (!modal || !state) return;
  const panels = [...modal.querySelectorAll('.panel[data-cells]')]; if (!panels.length) return;
  const { minX, maxX, minY, maxY } = mapBounds(), sx = 100 / (maxX - minX + 1.8), sy = 100 / (maxY - minY + 1.8);
  for (const el of panels) { const cells = (el.dataset.cells || '').split(' ').filter(Boolean); if (cells.length !== 1 || !rooms[cells[0]]) continue;
    const parent = el.parentElement; if (!parent || !parent.clientWidth) continue;
    const key = cells[0], [kx, ky] = key.split(',').map(Number), cw = parent.clientWidth * sx / 100, ch = parent.clientHeight * sy / 100; if (!cw || !ch) continue;
    const tw = Math.max(...[...el.querySelectorAll(':scope > b, :scope > small')].map(e => e.offsetWidth), 0) + 8 /* the name and state: badges and the lock note hang outside the text */;
    // (the label scales with the map, so it covers the same part of a room at every zoom: offsetWidth is its size at 100%)
    const z = (typeof mapZoom === 'number' && mapZoom > 0) ? mapZoom : 1; el.style.transform = 'translate(-50%,-50%) scale(' + z + ')';
    const w = (tw > 8 ? tw : el.offsetWidth) * z / cw * 800, h = el.offsetHeight * z / ch * 500, at = mapLabelSpot(key, w + 6, h + 4); if (!at) continue;
    el.style.left = (sx * 0.4 + sx * (kx - minX + at[0] / 800)) + '%'; el.style.top = (sy * 0.4 + sy * (ky - minY + at[1] / 500)) + '%'; el.dataset.labelSpot = Math.round(at[0]) + ',' + Math.round(at[1]); }
}
{ const showMapBeforeLabels = showMap; showMap = function () { const out = showMapBeforeLabels.apply(this, arguments); try { placeMapLabels(); } catch (e) { /* labels stay at the room's centre */ } return out; }; }
if (typeof applyMapZoom === 'function') { const applyMapZoomBeforeLabels = applyMapZoom; applyMapZoom = function () { const out = applyMapZoomBeforeLabels.apply(this, arguments); try { placeMapLabels(); } catch (e) { /* as above */ } return out; }; }

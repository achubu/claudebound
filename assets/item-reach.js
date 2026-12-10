'use strict';
// =====================================================================
// Round 275 (owner: "I keep hitting invisible boundaries"): every chest, relic, point of interest, Nexus
// Waypoint, the merchant and the Cardsmith get a small walkable pad around them, so walking straight at
// one carries you onto it instead of stopping at the edge of the traced street.
//
// Items stand just beside the walk mask (Round 93: 12-28px off the street, or Round 212: on the ground near
// its edge). The mask is traced from the painting and has notches and kerbs, so straight approaches often
// stopped short, outside the item's reach (Round 275 measured over half of them in Elaris and Vespera).
//
// The pads count for player movement only (collides(), the step-back and snap checks in neon-world.js).
// walkable() and NeonCity.blocked stay as they were, because items are placed from them: the pads must not
// feed back into where items stand, the pockets, or patrols.
// =====================================================================
const ITEM_PAD_EXTRA = 24; // the pad reaches this far past the item's trigger radius
const itemPadCache = {};
function itemPadsFor(key) {
  if (!state || !rooms[key] || typeof organicDef !== 'function' || !organicDef(key)) return [];
  const ck = activeRegion + ':' + key + ':' + state.seed;
  if (itemPadCache[ck]) return itemPadCache[ck];
  const pads = [], add = (p, reach) => { if (p && typeof p.x === 'number' && typeof p.y === 'number') pads.push({ x: p.x, y: p.y, r: reach + ITEM_PAD_EXTRA }); };
  add(poiAt(key), 40);
  if (typeof chestFor === 'function') { const c = chestFor(key), n = pads.length; add(c, 38); if (c && c.id && pads.length > n) pads[n].chest = c.id; } // (Round 535: an opened chest's pad is skipped, itemPadAt)
  const relic = rooms[key].relic; if (relic) add({ x: relic[3], y: relic[4] }, 48);
  const shop = typeof merchantRoom === 'function' && merchantRoom(); if (shop && shop.key === key) add(shop, 40);
  const smith = typeof cardsmithFor === 'function' && cardsmithFor(); if (smith && smith.key === key) add(smith, 40);
  return itemPadCache[ck] = pads;
}
// Round 535: no pads in the generated worlds (the city and Solaris, genLive()): their objects already stand on open walkable
// ground, and a pad there reached onto buildings and the sea, where a closed menu then sent the hero back to the hub. Nor
// round a chest already opened: nothing is left to walk to.
function itemPadAt(key, x, y) {
  if (x < 12 || x > 788 || y < 12 || y > 488) return false;
  if (typeof genLive === 'function' && genLive()) return false;
  const opened = state && Array.isArray(state.chests) ? state.chests : [];
  return itemPadsFor(key).some(p => !(p.chest && opened.includes(p.chest)) && Math.hypot(x - p.x, y - p.y) < p.r);
}
const collidesBeforeItemPads = collides;
collides = function (x, y) { return collidesBeforeItemPads(x, y) && !itemPadAt(state.room, x, y); };
// Round 640 (owner: "make the area consistent as to where you can interact with each object"): every object opens when the
// hero comes within INTERACT_GAP px of the object's picture (its box, cityItemBox: big pictures reach further, small ones
// less), measured from the hero's body (about 24px wide and 54px tall round its position). Before, each kind had its own
// radius round its centre (chests 38px, relics 48px, the rest 40px), so a large merchant opened only once you stood inside
// its picture and a small chest from well away.
// Round 666 (owner: "make it so that you interact with an object when you touch it's edge"): the gap is 0, so an object opens the
// moment the hero's body touches its picture's edge (before, 10px short of it). Every object in every world can be touched
// (tests/interact-reach.test.cjs checks each one).
const INTERACT_GAP = 0;
function interactBox(o, kind) {
  const k = kind || (o && o.type) || 'chest';
  if (typeof cityItemBox === 'function' && typeof genLive === 'function' && genLive()) return cityItemBox(o, k); // the generated worlds' sizes (CITY_ITEM_PX)
  const w = k === 'merchant' || k === 'cardsmith' ? 76 : 56, mid = k === 'chest' || k === 'relic';
  return mid ? { x0: o.x - w / 2, y0: o.y - w / 2, x1: o.x + w / 2, y1: o.y + w / 2 } : { x0: o.x - w / 2, y0: o.y - w * 0.8, x1: o.x + w / 2, y1: o.y + w * 0.22 };
}
function interactGap(o, kind, pos = state && state.pos) {
  if (!o || !pos || typeof o.x !== 'number') return Infinity;
  const b = interactBox(o, kind), h = { x0: pos.x - 12, y0: pos.y - 28, x1: pos.x + 12, y1: pos.y + 26 };
  return Math.hypot(Math.max(0, b.x0 - h.x1, h.x0 - b.x1), Math.max(0, b.y0 - h.y1, h.y0 - b.y1));
}
function nearObject(o, kind, pos) { return interactGap(o, kind, pos) <= INTERACT_GAP; }
// Round 700 (owner: "make sure the player can't walk through NPC or interactable objects"): every object and NPC in the room
// (roomObjects: chests, relics, points of interest, waypoints, the merchant, the Cardsmith, quest NPCs, Patch, switches, quest
// pieces) is solid at its base: the lower part of its picture (OBJECT_SOLID_H of its height, OBJECT_SOLID_INSET in from each
// side) blocks the hero's feet. The picture's edge, where it opens, is always reached first, from every side. Portals stay open
// (you step into one). A hero already standing in a base (an old save, a door landing) may walk out of it, never further in.
const OBJECT_SOLID_H = 0.4, OBJECT_SOLID_INSET = 0.18, OBJECT_OPEN = ['portal'];
function objectSolidBox(o) {
  const b = interactBox(o, o.type), w = b.x1 - b.x0, h = b.y1 - b.y0;
  return { x0: b.x0 + w * OBJECT_SOLID_INSET, x1: b.x1 - w * OBJECT_SOLID_INSET, y0: b.y1 - h * OBJECT_SOLID_H, y1: b.y1 };
}
function heroFeetBox(x, y) { return { x0: x - 9, x1: x + 9, y0: y + 12, y1: y + 26 }; }
const solidObjectCache = { key: '', at: 0, list: [] };
function solidObjects(key) {
  const now = Date.now(), ck = (typeof activeRegion === 'string' ? activeRegion : '') + ':' + key;
  if (solidObjectCache.key !== ck || now - solidObjectCache.at > 400) {
    const list = typeof roomObjects === 'function' ? roomObjects(key).filter(o => !OBJECT_OPEN.includes(o.type)) : [];
    Object.assign(solidObjectCache, { key: ck, at: now, list: list.map(objectSolidBox) });
  }
  return solidObjectCache.list;
}
function objectBlocks(key, x, y, from = state && state.pos) {
  if (!state || !key) return false;
  const hit = (b, p) => p && p.x0 < b.x1 && p.x1 > b.x0 && p.y0 < b.y1 && p.y1 > b.y0, f = heroFeetBox(x, y), now = from && heroFeetBox(from.x, from.y);
  return solidObjects(key).some(b => hit(b, f) && !hit(b, now));
}
const collidesBeforeObjects = collides;
collides = function (x, y) { return collidesBeforeObjects(x, y) || objectBlocks(state.room, x, y); };
// Round 700: tap routes go round solid bases too. findTouchPath (touch-controls.js) reads its grid through solidGridMask, which
// closes every grid point where the hero's feet (with SOLID_ROUTE_PAD of room to turn) would touch a base; a tap on an object
// then ends at the open point nearest it, beside the picture, where nearObject opens it.
const SOLID_ROUTE_PAD = 4, solidGridCache = { key: '', at: 0, valid: null };
function solidGridMask(area, grid) {
  if (!state || !area || !grid) return grid && grid.valid;
  const now = Date.now(), ck = (typeof activeRegion === 'string' ? activeRegion : '') + ':' + area.cells.join('|') + ':' + grid.step;
  if (solidGridCache.key === ck && solidGridCache.grid === grid && now - solidGridCache.at < 400) return solidGridCache.valid;
  const { step, cols, valid } = grid, out = valid.slice(), P = SOLID_ROUTE_PAD;
  for (const key of area.cells) {
    const o = typeof cellOffset === 'function' ? cellOffset(key, area) : { x: 0, y: 0 };
    for (const b of solidObjects(key)) {
      // grid points p whose feet box (x±9, y+12..y+26), padded by P, overlaps b
      const x0 = b.x0 + o.x - 9 - P, x1 = b.x1 + o.x + 9 + P, y0 = b.y0 + o.y - 26 - P, y1 = b.y1 + o.y - 12 + P;
      for (let iy = Math.max(0, Math.floor(y0 / step)); iy * step + step / 2 < y1 && iy < grid.rows; iy++)
        for (let ix = Math.max(0, Math.floor(x0 / step)); ix * step + step / 2 < x1 && ix < cols; ix++) {
          const px = ix * step + step / 2, py = iy * step + step / 2;
          if (px > x0 && px < x1 && py > y0 && py < y1) out[iy * cols + ix] = 0;
        }
    }
  }
  Object.assign(solidGridCache, { key: ck, grid, at: now, valid: out });
  return out;
}

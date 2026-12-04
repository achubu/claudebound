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

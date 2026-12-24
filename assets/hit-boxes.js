// Round 858 (owner: "Interacting with enemies and objects can be difficult sometimes, the hit boxes are very inconsistent can we
// fix that"): one rule for touching things, the one objects follow since Round 666: the hero's body box touching a picture.
// - Enemies: a fight starts when the hero's body (heroBodyBox, the box nearObject measures from) touches the creature as drawn
//   (enemyDrawnBox: ENEMY_BOX from tools/enemy-boxes.cjs, the painted part of its sprite for the way it faces; a pair covers
//   both creatures). Before, a fixed circle round the patrol point (43px, bosses 58px): you walked about 25px into a creature
//   from above or below before the fight began, and barely touched it from the side.
// - Taps: a tap on an object's picture (or within TAP_PAD px of it) is aimed at that object (tapAimAt): walking there opens it
//   wherever the path ends, and nothing else opens on the way. Before, the path's end had to lie within 50px of the object's
//   centre, which the bigger pictures (merchant, Cardsmith, quest givers) often missed, so reaching them opened nothing.
// - A tap on an enemy follows it while it walks (the route is re-planned to where it is now, chaseUpdate).
const TAP_PAD = 8, ENEMY_TOUCH_GAP = 0, CHASE_REPLAN = 0.25, TAP_NEAR = 16;
const ENEMY_BOX_FALLBACK = { r: [-36, -20, 36, 44], l: [-36, -20, 36, 44], g: [-131, -20, -49, 49] },
  ENEMY_BOX_FALLBACK_BOSS = { r: [-53, -25, 53, 67], l: [-53, -25, 53, 67], g: [-131, -20, -49, 49] };
function heroBodyBox(pos = state && state.pos) { return { x0: pos.x - 12, y0: pos.y - 28, x1: pos.x + 12, y1: pos.y + 26 }; }
function boxGap(a, b) { return Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1)); }
function enemyBoxOf(type) { return (typeof ENEMY_BOX !== 'undefined' && ENEMY_BOX[type]) || (enemies[type] && enemies[type].boss ? ENEMY_BOX_FALLBACK_BOSS : ENEMY_BOX_FALLBACK); }
// Where a patrol is drawn, in its room's coordinates.
function enemyDrawnBox(key, spawn, p = patrolFor(spawn)) {
  const b = enemyBoxOf(spawn.type)[Math.cos(p.angle || 0) < 0 ? 'l' : 'r'];
  const box = { x0: p.x + b[0], y0: p.y + b[1], x1: p.x + b[2], y1: p.y + b[3] };
  const mate = key === (state && state.room) && typeof pairMateFor === 'function' && pairMateFor(key, spawn); // the partner is drawn beside it
  if (mate) { const g = enemyBoxOf(mate).g || ENEMY_BOX_FALLBACK.g; box.x0 = Math.min(box.x0, p.x + g[0]); box.y0 = Math.min(box.y0, p.y + g[1]); box.x1 = Math.max(box.x1, p.x + g[2]); box.y1 = Math.max(box.y1, p.y + g[3]); }
  return box;
}
function enemyTouches(key, spawn, p, pos = state && state.pos) { return !!pos && boxGap(heroBodyBox(pos), enemyDrawnBox(key, spawn, p)) <= ENEMY_TOUCH_GAP; }

// --- Taps aimed at objects ---
function tapAimAt(area, tap) {
  if (typeof roomObjects !== 'function' || typeof interactBox !== 'function') return null;
  let best = null, bestD = Infinity;
  for (const key of area.cells) {
    const o = cellOffset(key, area);
    for (const obj of roomObjects(key)) {
      const b = interactBox(obj, obj.type), x = tap.x - o.x, y = tap.y - o.y;
      if (x < b.x0 - TAP_PAD || x > b.x1 + TAP_PAD || y < b.y0 - TAP_PAD || y > b.y1 + TAP_PAD) continue;
      const d = Math.hypot(x - (b.x0 + b.x1) / 2, y - (b.y0 + b.y1) / 2);
      if (d < bestD) { bestD = d; best = { key, x: obj.x, y: obj.y, type: obj.type, at: { x: o.x + obj.x, y: o.y + obj.y } }; }
    }
  }
  return best;
}
function aimIs(aim, p) { return !!(aim && p && aim.key === state.room && Math.abs(aim.x - p.x) < 1 && Math.abs(aim.y - p.y) < 1); }
// On a route, only what the tap was aimed at opens; a route with no aim opens what its end stands beside.
if (typeof touchPassingBy === 'function') touchPassingBy = function (p) {
  const r = touchRoute; if (!r || !r.target || !state) return false;
  if (r.aim) return !aimIs(r.aim, p);
  if (r.chase) return true;
  const o = cellOffset(state.room, joinedArea());
  return interactGap(p, p.type, { x: r.target.x - o.x, y: r.target.y - o.y }) > TAP_NEAR;
};
if (typeof touchTapped === 'function') touchTapped = function (p) {
  if (!lastTouchTap || !state || lastTouchTap.room !== state.room) return false;
  if (lastTouchTap.aim) return aimIs(lastTouchTap.aim, p);
  return interactGap(p, p.type, { x: lastTouchTap.x, y: lastTouchTap.y }) <= TAP_NEAR;
};
// Called by the tap handler (assets/touch-controls.js) after it sets a route.
function tapAimRoute(aim) { if (aim && touchRoute) touchRoute.aim = aim; if (lastTouchTap) lastTouchTap.aim = aim || null; }
function tapChaseRoute(key, spawn) { if (touchRoute) touchRoute.chase = { key, uid: spawn.uid, t: 0 }; }

// --- Following a tapped enemy ---
function chaseUpdate(dt) {
  const r = touchRoute; if (!r || !r.chase || !state || state.battle) return;
  r.chase.t -= dt; if (r.chase.t > 0) return; r.chase.t = CHASE_REPLAN;
  const area = joinedArea(), spawn = roomSpawns(r.chase.key).find(s => s.uid === r.chase.uid);
  if (!spawn || !spawnAvailable(spawn)) { cancelTouchRoute(); return; }
  const p = patrolFor(spawn), o = cellOffset(r.chase.key, area), at = { x: o.x + p.x, y: o.y + p.y };
  if (r.target && Math.hypot(at.x - r.target.x, at.y - r.target.y) < 10) return;
  const points = findTouchPath(area, touchWorldPoint(), at); if (!points) return;
  r.points = points; r.target = points.at(-1); if (typeof drawMoveMarker === 'function') drawMoveMarker();
}
if (typeof move === 'function' && typeof findTouchPath === 'function') { const moveBeforeHitBoxes = move; move = function (dt) { chaseUpdate(dt); return moveBeforeHitBoxes.apply(this, arguments); }; }

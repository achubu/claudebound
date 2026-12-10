'use strict';
// Round 700 (owner: "make sure the player can't walk through NPC or interactable objects"): in every world, walking straight at
// each object from each side that has open ground stops at its base, after the hero has touched its picture (where it opens).
process.env.HARNESS_ONLY = '1';
const assert = require('assert');
const { run } = require('./expansion.test.cjs');
const r = JSON.parse(run(`(() => { const out = { checked: 0, through: [], untouched: [], worlds: {} };
  newGame();
  for (const w of WORLD_ORDER) { configureRegion(w); state.region = w; let n = 0;
    for (const key of Object.keys(rooms)) { state.room = key;
      for (const o of roomObjects(key)) { if (OBJECT_OPEN.includes(o.type)) continue; const s = objectSolidBox(o), cx = (s.x0 + s.x1) / 2, feetY = (s.y0 + s.y1) / 2 - 19;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          // start 90px out on the approach line, on open ground clear of the object
          const p = { x: cx - dx * 90, y: feetY - dy * 90 }; if (p.x < 14 || p.x > 786 || p.y < 14 || p.y > 486) continue;
          state.pos = { ...p }; if (collides(p.x, p.y)) continue;
          let touched = false, steps = 0;
          while (steps++ < 60) { const nx = state.pos.x + dx * 2, ny = state.pos.y + dy * 2; if (collides(nx, ny)) break; state.pos = { x: nx, y: ny }; if (nearObject(o, o.type)) touched = true;
            if ((dx > 0 && state.pos.x >= cx) || (dx < 0 && state.pos.x <= cx) || (dy > 0 && state.pos.y >= feetY) || (dy < 0 && state.pos.y <= feetY)) break; }
          const f = heroFeetBox(state.pos.x, state.pos.y), inside = f.x0 < s.x1 && f.x1 > s.x0 && f.y0 < s.y1 && f.y1 > s.y0;
          // a walk that stopped on a wall before reaching it says nothing; one that reached it must have touched it and stopped outside
          if (inside) out.through.push(w + ' ' + key + ' ' + o.type + ' ' + dx + ',' + dy);
          else if (nearObject(o, o.type) || touched) n++;
          else if (!collidesBeforeObjects(state.pos.x + dx * 2, state.pos.y + dy * 2)) out.untouched.push(w + ' ' + key + ' ' + o.type + ' ' + dx + ',' + dy);
        } }
    }
    out.worlds[w] = n; out.checked += n; }
  // an object's own spot is blocked to a hero walking up, but a hero already standing there can walk out
  configureRegion('city'); state.region = 'city'; const k = Object.keys(rooms).find(k => roomObjects(k).some(o => o.type !== 'portal')), o = roomObjects(k).find(o => o.type !== 'portal'), s = objectSolidBox(o);
  state.room = k; state.pos = { x: (s.x0 + s.x1) / 2, y: s.y0 - 19 + 4 }; out.escape = !collides(state.pos.x, state.pos.y + 0) && !collides(state.pos.x - 20, state.pos.y) ;
  state.pos = { x: (s.x0 + s.x1) / 2, y: s.y0 - 200 }; out.blocked = collides((s.x0 + s.x1) / 2, s.y0 - 19 + 4);
  return JSON.stringify(out); })()`));
assert(r.checked > 200, 'objects approached in every world: ' + JSON.stringify(r.worlds));
assert.deepStrictEqual(r.through, [], 'nobody walks into an object or NPC');
assert(r.untouched.length <= Math.ceil(r.checked * 0.01), 'an object is touched (opens) before it blocks: ' + JSON.stringify(r.untouched.slice(0, 10)));
assert(r.blocked && r.escape, 'its base blocks a hero walking up; one already inside walks out: ' + JSON.stringify(r));
console.log('object-solid ok', JSON.stringify(r.worlds), 'untouched', r.untouched.length);
